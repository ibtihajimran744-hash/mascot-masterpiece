/**
 * Zorbi public waitlist with email OTP verification.
 *
 * requestWaitlistOtp and resendWaitlistOtp are actions (fetch requires action runtime).
 * verifyWaitlistOtp is a mutation (no fetch needed).
 *
 * The scheduler approach was unreliable — actions called via ctx.scheduler.runAfter
 * may silently fail without error propagation. Using a direct action is more reliable.
 */

import { v } from "convex/values";
import { query, action, mutation } from "./_generated/server";
import { api } from "./_generated/api";
import { isAdminUser } from "../lib/admin";
import { sendZorbiVerificationEmail } from "./auth/emailOtp";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
      otpExpiry: Date.now() + 15 * 60 * 1000,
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
      otpExpiry: Date.now() + 15 * 60 * 1000,
      createdAt: Date.now(),
    });
  },
});

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * Step 1: Request OTP — ACTION (uses fetch for Resend).
 * Stores OTP via runMutation, sends email directly.
 */
export const requestWaitlistOtp = action({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) {
      throw new Error("Please enter a valid email address.");
    }

    const existing = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: normalized });
    if (existing && existing.verified) {
      return { status: "already_registered" as const };
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();

    if (existing && !existing.verified) {
      await ctx.runMutation(api.waitlist._patchWaitlistOtp, { recordId: existing._id, otpCode: code });
    } else {
      await ctx.runMutation(api.waitlist._insertWaitlistPending, { email: normalized, source, otpCode: code });
    }

    // Try to send email — but don't fail the whole flow if it can't be delivered.
    // Resend free tier only allows sending to the account owner's email.
    let emailSent = false;
    try {
      await sendZorbiVerificationEmail(normalized, code);
      emailSent = true;
      console.log(`[waitlist] OTP sent to ${normalized}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[waitlist] Email send failed for ${normalized}: ${msg}`);
      // Still return success — the OTP is stored and the user can try the code
      // even if the email didn't arrive (useful during development).
    }
    return emailSent ? { status: "otp_sent" as const } : { status: "otp_sent" as const, emailFailed: true as const };
  },
});

/**
 * Step 2: Verify OTP — MUTATION.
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
    if (pending.otpCode !== code.trim()) throw new Error("Incorrect code. Please try again.");

    await ctx.db.patch(pending._id, { verified: true, otpCode: undefined, otpExpiry: undefined });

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

    if (!pending) throw new Error("No verification request found. Start over.");
    if (pending.verified) return { status: "already_registered" as const };

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    await ctx.runMutation(api.waitlist._patchWaitlistOtp, { recordId: pending._id, otpCode: code });

    let emailSent = false;
    try {
      await sendZorbiVerificationEmail(normalized, code);
      emailSent = true;
    } catch (err) {
      console.warn(`[waitlist] Resend failed for ${normalized}:`, err instanceof Error ? err.message : err);
    }
    return emailSent ? { status: "otp_sent" as const } : { status: "otp_sent" as const, emailFailed: true as const };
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
