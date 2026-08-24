/**
 * Zorbi public waitlist with email OTP verification.
 *
 * requestWaitlistOtp and resendWaitlistOtp are actions (fetch requires action runtime).
 * verifyWaitlistOtp is a mutation (no fetch needed).
 *
 * Email sending is inlined to avoid importing from auth/emailOtp.ts
 * which exports Convex Auth providers that fail in action runtime.
 *
 * SECURITY:
 * - from address uses verified domain mail.zorbi.site
 * - Max 5 OTP attempts per email (locked after)
 * - 60s cooldown between OTP sends
 * - OTP expires in 15 minutes
 * - Generic success message prevents email enumeration
 * - Never logs OTP codes or API keys
 */

import { v } from "convex/values";
import { query, action, mutation } from "./_generated/server";
import { api } from "./_generated/api";
import { isAdminUser } from "../lib/admin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Server-side constants */
const OTP_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds between sends
const GENERIC_SUCCESS = "If this email is valid, a verification code has been sent.";

function looksLikeSchool(email: string, source?: string | null): boolean {
  if (source && /school/i.test(source)) return true;
  const domain = email.toLowerCase().split("@")[1] ?? "";
  return (
    /(^|\.)edu(\.[a-z]{2})?$/i.test(domain) ||
    /(^|\.)ac(\.[a-z]{2})$/i.test(domain) ||
    /(^|\.)school(\.[a-z]{2})?$/i.test(domain)
  );
}

/* ------------------------------------------------------------------ */
/* Inlined email sending (Resend) — avoids cross-module import issues  */
/* ------------------------------------------------------------------ */

function otpHtml(code: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/></head><body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:480px;margin:40px auto;padding:32px;background:#fff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
  <h2 style="margin:0 0 8px;font-size:20px;color:#1e293b;">Zorbi AI</h2>
  <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Your verification code</p>
  <div style="text-align:center;padding:20px 0;">
    <span style="display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#4f46e5;font-family:monospace;">${code}</span>
  </div>
  <p style="margin:16px 0 0;font-size:13px;color:#94a3b8;text-align:center;">This code expires in 15 minutes. Do not share it with anyone.</p>
</div>
</body></html>`;
}

async function sendOtpEmail(email: string, code: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("Email service not configured");
  }

  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Zorbi <login@mail.zorbi.site>",
      to: [email],
      subject: `Your Zorbi verification code`,
      html: otpHtml(code),
      text: `Your Zorbi verification code expires in 15 minutes.`,
    }),
  });

  if (!resp.ok) {
    const body = await resp.text().catch(() => "");
    console.error(`[waitlist] Resend HTTP ${resp.status}: ${body.slice(0, 200)}`);
    throw new Error("Email delivery failed");
  }
}

/* ------------------------------------------------------------------ */
/* DB helper mutations — called from actions via ctx.runMutation       */
/* ------------------------------------------------------------------ */

export const _findWaitlistByEmail = mutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    return await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
  },
});

export const _patchWaitlistOtp = mutation({
  args: { recordId: v.id("waitlist"), otpCode: v.string() },
  handler: async (ctx, { recordId, otpCode }) => {
    await ctx.db.patch(recordId, {
      otpCode,
      otpExpiry: Date.now() + OTP_EXPIRY_MS,
      otpSentAt: Date.now(),
      otpAttempts: 0, // reset attempts on new code
    });
  },
});

export const _insertWaitlistPending = mutation({
  args: { email: v.string(), source: v.optional(v.string()), otpCode: v.string() },
  handler: async (ctx, { email, source, otpCode }) => {
    await ctx.db.insert("waitlist", {
      email,
      source,
      verified: false,
      otpCode,
      otpExpiry: Date.now() + OTP_EXPIRY_MS,
      otpSentAt: Date.now(),
      otpAttempts: 0,
      createdAt: Date.now(),
    });
  },
});

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * Step 1: Request OTP — ACTION (uses fetch for Resend).
 * Returns a generic success message to prevent email enumeration.
 */
export const requestWaitlistOtp = action({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) {
      // Still return generic success to prevent enumeration
      return { status: "otp_sent" as const };
    }

    console.log(`[waitlist] requestWaitlistOtp called for: ${normalized}`);

    const existing = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: normalized });
    if (existing && existing.verified) {
      return { status: "otp_sent" as const };
    }

    // Rate limit: check resend cooldown
    if (existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) {
      // Still return generic success
      return { status: "otp_sent" as const };
    }

    // Lock out after max attempts
    if ((existing?.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
      // Still return generic success
      return { status: "otp_sent" as const };
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();

    if (existing && !existing.verified) {
      await ctx.runMutation(api.waitlist._patchWaitlistOtp, { recordId: existing._id, otpCode: code });
    } else {
      await ctx.runMutation(api.waitlist._insertWaitlistPending, { email: normalized, source, otpCode: code });
    }

    console.log(`[waitlist] OTP stored for ${normalized}, attempting email send...`);

    // Always return the same response regardless of email send success/failure.
    // This prevents email enumeration and keeps the UX consistent.
    try {
      await sendOtpEmail(normalized, code);
      console.log(`[waitlist] OTP email sent to ${normalized}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[waitlist] Email send failed for ${normalized}: ${msg}`);
    }
    return { status: "otp_sent" as const };
  },
});

/**
 * Step 2: Verify OTP — MUTATION.
 * Enforces max attempts server-side.
 */
export const verifyWaitlistOtp = mutation({
  args: { email: v.string(), code: v.string() },
  handler: async (ctx, { email, code }) => {
    const normalized = email.trim().toLowerCase();
    const pending = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();

    if (!pending) throw new Error("No verification request found. Please try again.");
    if (pending.verified) return { status: "already_registered" as const, createdAt: pending.createdAt };
    if (!pending.otpCode || !pending.otpExpiry) throw new Error("No code found. Request a new one.");
    if (Date.now() > pending.otpExpiry) throw new Error("Code expired. Request a new one.");

    // Enforce max attempts
    const attempts = (pending.otpAttempts ?? 0) + 1;
    if (attempts > MAX_OTP_ATTEMPTS) {
      throw new Error("Too many failed attempts. Request a new code.");
    }

    // Update attempt counter
    await ctx.db.patch(pending._id, { otpAttempts: attempts });

    if (pending.otpCode !== code.trim()) {
      throw new Error("Incorrect code. Please try again.");
    }

    await ctx.db.patch(pending._id, { verified: true, otpCode: undefined, otpExpiry: undefined, otpAttempts: undefined });

    const all = await ctx.db.query("waitlist").collect();
    return { status: "registered" as const, position: all.length, createdAt: pending.createdAt };
  },
});

/**
 * Resend OTP — ACTION.
 */
export const resendWaitlistOtp = action({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normalized = email.trim().toLowerCase();
    const pending = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: normalized });

    // Always return generic success — never reveal whether email exists
    if (!pending || pending.verified) {
      return { status: "otp_sent" as const };
    }

    // Rate limit: cooldown
    if (pending.otpSentAt && Date.now() - pending.otpSentAt < RESEND_COOLDOWN_MS) {
      return { status: "otp_sent" as const };
    }

    // Lock out after max attempts
    if ((pending.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
      return { status: "otp_sent" as const };
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    await ctx.runMutation(api.waitlist._patchWaitlistOtp, { recordId: pending._id, otpCode: code });

    try {
      await sendOtpEmail(normalized, code);
    } catch (err) {
      console.warn(`[waitlist] Resend failed for ${normalized}:`, err instanceof Error ? err.message : err);
    }
    return { status: "otp_sent" as const };
  },
});

/** Backward-compatible join (deprecated). */
export const join = mutation({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) throw new Error("Please enter a valid email.");

    const existing = await ctx.db.query("waitlist").withIndex("by_email", (q) => q.eq("email", normalized)).first();
    if (existing && existing.verified) {
      const all = await ctx.db.query("waitlist").collect();
      return { position: all.length };
    }
    if (existing && !existing.verified) {
      await ctx.db.patch(existing._id, { verified: true, otpCode: undefined, otpExpiry: undefined });
    } else {
      await ctx.db.insert("waitlist", { email: normalized, source, verified: true, createdAt: Date.now() });
    }
    const all = await ctx.db.query("waitlist").collect();
    return { position: all.length };
  },
});

export const waitlistCount = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("waitlist").collect();
    return all.filter((r) => r.verified).length;
  },
});

export const adminStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await import("@convex-dev/auth/server").then((m) => m.getAuthUserId(ctx));
    if (userId === null) throw new Error("Please sign in first.");
    const user = await ctx.db.get(userId);
    if (!user || !isAdminUser(user)) throw new Error("Only Zorbi team admins can view waitlist data.");

    const all = await ctx.db.query("waitlist").collect();
    const verified = all.filter((r) => r.verified);
    const weekAgo = Date.now() - 7 * 86_400_000;
    const schools = await ctx.db.query("schoolProfiles").collect();
    const recent = verified.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 30)
      .map((row) => ({ email: row.email, source: row.source ?? null, createdAt: row.createdAt }));

    return {
      total: verified.length,
      pending: all.filter((r) => !r.verified).length,
      thisWeek: verified.filter((r) => r.createdAt >= weekAgo).length,
      schoolSignups: verified.filter((r) => looksLikeSchool(r.email, r.source)).length,
      registeredSchools: schools.length,
      recent,
    };
  },
});
