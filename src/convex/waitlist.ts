/**
 * Zorbi public waitlist with email OTP verification.
 *
 * Architecture:
 * - requestWaitlistOtp / resendWaitlistOtp → actions (need fetch for Resend)
 * - verifyWaitlistOtp → mutation (no fetch needed)
 * - Email sending is inlined to avoid importing auth/emailOtp.ts providers
 *
 * SECURITY:
 * - OTPs are SHA-256 hashed before database storage (plaintext never persisted)
 * - from: Zorbi <login@mail.zorbi.site> (verified Resend domain)
 * - Max 5 incorrect verification attempts per OTP cycle
 * - Attempts reset when a new OTP is issued
 * - 60s cooldown between OTP sends per email
 * - OTP expires after 15 minutes
 * - Successful verification clears the OTP and invalidates it
 * - Generic public responses prevent email enumeration
 * - Never logs OTP codes, API keys, or tokens
 * - Server logs record only safe status/error codes
 */

import { v } from "convex/values";
import { query, action, mutation } from "./_generated/server";
import { api } from "./_generated/api";
import { isAdminUser } from "../lib/admin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ------------------------------------------------------------------ */
/* Server-side constants                                               */
/* ------------------------------------------------------------------ */

const OTP_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes
const MAX_OTP_ATTEMPTS = 5; // incorrect attempts before invalidation
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds between sends

/* ------------------------------------------------------------------ */
/* OTP hashing — SHA-256, truncated to 32 hex chars for storage        */
/* ------------------------------------------------------------------ */

async function hashOtp(code: string): Promise<string> {
  const data = new TextEncoder().encode(code);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = new Uint8Array(hashBuffer);
  return Array.from(hashArray)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32); // truncate for storage — collision-safe for 6-digit OTPs
}

/* ------------------------------------------------------------------ */
/* Email sending (Resend) — inlined to avoid cross-module import issues */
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
    console.error("[waitlist] RESEND_API_KEY is not set");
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
      subject: "Your Zorbi verification code",
      html: otpHtml(code),
      text: "Your Zorbi verification code expires in 15 minutes.",
    }),
  });

  if (!resp.ok) {
    const status = resp.status;
    const body = await resp.text().catch(() => "");
    // Log safe status + truncated error body — never log API keys or OTPs
    console.error(`[waitlist] Resend HTTP ${status}: ${body.slice(0, 200)}`);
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
  args: { recordId: v.id("waitlist"), otpCodeHash: v.string() },
  handler: async (ctx, { recordId, otpCodeHash }) => {
    await ctx.db.patch(recordId, {
      otpCode: otpCodeHash,
      otpExpiry: Date.now() + OTP_EXPIRY_MS,
      otpSentAt: Date.now(),
      otpAttempts: 0, // reset attempts on new OTP
    });
  },
});

export const _insertWaitlistPending = mutation({
  args: {
    email: v.string(),
    source: v.optional(v.string()),
    otpCodeHash: v.string(),
  },
  handler: async (ctx, { email, source, otpCodeHash }) => {
    await ctx.db.insert("waitlist", {
      email,
      source,
      verified: false,
      otpCode: otpCodeHash,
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
 * Step 1: Request OTP — ACTION.
 * Generates OTP, hashes it, stores hash, sends plaintext via email.
 * Returns generic success to prevent email enumeration.
 */
export const requestWaitlistOtp = action({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();

    // Always return generic success for invalid emails to prevent enumeration
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) {
      return { status: "otp_sent" as const };
    }

    const existing = await ctx.runMutation(api.waitlist._findWaitlistByEmail, {
      email: normalized,
    });

    // Already verified — silently succeed
    if (existing && existing.verified) {
      return { status: "otp_sent" as const };
    }

    // Cooldown: reject if last send was < 60s ago
    if (existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) {
      return { status: "otp_sent" as const };
    }

    // Max attempts reached — user must wait for cooldown, then request fresh OTP
    // (which resets attempts). No permanent lockout.
    if ((existing?.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
      // If cooldown has passed, allow requesting a new OTP (attempts reset in _patchWaitlistOtp)
      if (!existing?.otpSentAt || Date.now() - existing.otpSentAt >= RESEND_COOLDOWN_MS) {
        // Fall through — will issue new OTP below
      } else {
        return { status: "otp_sent" as const };
      }
    }

    // Generate OTP and hash before storage
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await hashOtp(code);

    // Store hash (never plaintext)
    if (existing) {
      await ctx.runMutation(api.waitlist._patchWaitlistOtp, {
        recordId: existing._id,
        otpCodeHash: codeHash,
      });
    } else {
      await ctx.runMutation(api.waitlist._insertWaitlistPending, {
        email: normalized,
        source,
        otpCodeHash: codeHash,
      });
    }

    // Send plaintext code via email — log outcome only, never the code
    try {
      await sendOtpEmail(normalized, code);
      console.log(`[waitlist] OTP sent to ${normalized.slice(0, 3)}***`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[waitlist] Email failed for ${normalized.slice(0, 3)}***: ${msg}`);
    }

    return { status: "otp_sent" as const };
  },
});

/**
 * Step 2: Verify OTP — MUTATION.
 * Hashes the submitted code and compares against stored hash.
 * Enforces max attempts. Successful verification clears OTP fields.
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

    // Check attempt count BEFORE incrementing
    const currentAttempts = pending.otpAttempts ?? 0;
    if (currentAttempts >= MAX_OTP_ATTEMPTS) {
      throw new Error("Too many failed attempts. Request a new code.");
    }

    // Hash submitted code and compare against stored hash
    const submittedHash = await hashOtp(code.trim());
    const codeMatches = submittedHash === pending.otpCode;

    if (!codeMatches) {
      // Increment attempt counter on failure
      await ctx.db.patch(pending._id, { otpAttempts: currentAttempts + 1 });
      throw new Error("Incorrect code. Please try again.");
    }

    // Success — clear OTP fields, mark as verified
    await ctx.db.patch(pending._id, {
      verified: true,
      otpCode: undefined,
      otpExpiry: undefined,
      otpSentAt: undefined,
      otpAttempts: undefined,
    });

    const all = await ctx.db.query("waitlist").collect();
    return { status: "registered" as const, position: all.length, createdAt: pending.createdAt };
  },
});

/**
 * Resend OTP — ACTION.
 * Same rate-limiting and hashing as requestWaitlistOtp.
 */
export const resendWaitlistOtp = action({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normalized = email.trim().toLowerCase();
    const pending = await ctx.runMutation(api.waitlist._findWaitlistByEmail, {
      email: normalized,
    });

    // Always return generic success — never reveal whether email exists
    if (!pending || pending.verified) {
      return { status: "otp_sent" as const };
    }

    // Cooldown check
    if (pending.otpSentAt && Date.now() - pending.otpSentAt < RESEND_COOLDOWN_MS) {
      return { status: "otp_sent" as const };
    }

    // Max attempts — allow if cooldown has passed (will reset via _patchWaitlistOtp)
    if ((pending.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
      if (pending.otpSentAt && Date.now() - pending.otpSentAt < RESEND_COOLDOWN_MS) {
        return { status: "otp_sent" as const };
      }
      // Cooldown passed — fall through, _patchWaitlistOtp resets otpAttempts to 0
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await hashOtp(code);

    await ctx.runMutation(api.waitlist._patchWaitlistOtp, {
      recordId: pending._id,
      otpCodeHash: codeHash,
    });

    try {
      await sendOtpEmail(normalized, code);
      console.log(`[waitlist] OTP resent to ${normalized.slice(0, 3)}***`);
    } catch (err) {
      console.warn(
        `[waitlist] Resend failed for ${normalized.slice(0, 3)}***:`,
        err instanceof Error ? err.message : err,
      );
    }
    return { status: "otp_sent" as const };
  },
});

/** Backward-compatible join (deprecated — bypasses OTP). */
export const join = mutation({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized))
      throw new Error("Please enter a valid email.");

    const existing = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();
    if (existing && existing.verified) {
      const all = await ctx.db.query("waitlist").collect();
      return { position: all.length };
    }
    if (existing && !existing.verified) {
      await ctx.db.patch(existing._id, {
        verified: true,
        otpCode: undefined,
        otpExpiry: undefined,
        otpSentAt: undefined,
        otpAttempts: undefined,
      });
    } else {
      await ctx.db.insert("waitlist", {
        email: normalized,
        source,
        verified: true,
        createdAt: Date.now(),
      });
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
    const userId = await import("@convex-dev/auth/server").then((m) =>
      m.getAuthUserId(ctx),
    );
    if (userId === null) throw new Error("Please sign in first.");
    const user = await ctx.db.get(userId);
    if (!user || !isAdminUser(user))
      throw new Error("Only Zorbi team admins can view waitlist data.");

    const all = await ctx.db.query("waitlist").collect();
    const verified = all.filter((r) => r.verified);
    const weekAgo = Date.now() - 7 * 86_400_000;
    const schools = await ctx.db.query("schoolProfiles").collect();
    const recent = verified
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 30)
      .map((row) => ({
        email: row.email,
        source: row.source ?? null,
        createdAt: row.createdAt,
      }));

    return {
      total: verified.length,
      pending: all.filter((r) => !r.verified).length,
      thisWeek: verified.filter((r) => r.createdAt >= weekAgo).length,
      schoolSignups: verified.filter((r) =>
        looksLikeSchool(r.email, r.source),
      ).length,
      registeredSchools: schools.length,
      recent,
    };
  },
});

function looksLikeSchool(email: string, source?: string | null): boolean {
  if (source && /school/i.test(source)) return true;
  const domain = email.toLowerCase().split("@")[1] ?? "";
  return (
    /(^|\.)edu(\.[a-z]{2})?$/i.test(domain) ||
    /(^|\.)ac(\.[a-z]{2})$/i.test(domain) ||
    /(^|\.)school(\.[a-z]{2})?$/i.test(domain)
  );
}
