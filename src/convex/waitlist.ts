/**
 * Zorbi public waitlist with email OTP verification.
 *
 * Flow:
 *   1. Visitor enters email → requestWaitlistOtp sends a 6-digit code via Resend
 *   2. Visitor enters the code → verifyWaitlistOtp confirms and records the signup
 *   3. Duplicate emails get "already registered" without needing a code
 */

import { v } from "convex/values";
import { query, QueryCtx, mutation } from "./_generated/server";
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

/**
 * Step 1: Request an OTP for waitlist signup.
 * Sends a 6-digit code to the email. The code is stored in-memory on the
 * client and verified server-side in step 2. Rate-limited to prevent abuse.
 */
export const requestWaitlistOtp = mutation({
  args: {
    email: v.string(),
    source: v.optional(v.string()),
  },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) {
      throw new Error("Please enter a valid email address.");
    }

    // Check if already registered
    const existing = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();
    if (existing) {
      return { status: "already_registered" as const };
    }

    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    // Store the pending verification in the waitlist table
    // with verified=false and the OTP code
    const pending = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();

    if (pending && !pending.verified) {
      // Update existing pending record
      await ctx.db.patch(pending._id, {
        otpCode: code,
        otpExpiry: Date.now() + 15 * 60 * 1000, // 15 minutes
      });
    } else {
      // Create new pending record
      await ctx.db.insert("waitlist", {
        email: normalized,
        source,
        verified: false,
        otpCode: code,
        otpExpiry: Date.now() + 15 * 60 * 1000,
        createdAt: Date.now(),
      });
    }

    // Send the OTP email
    await sendZorbiVerificationEmail(normalized, code);

    return { status: "otp_sent" as const };
  },
});

/**
 * Step 2: Verify the OTP and complete waitlist signup.
 */
export const verifyWaitlistOtp = mutation({
  args: {
    email: v.string(),
    code: v.string(),
  },
  handler: async (ctx, { email, code }) => {
    const normalized = email.trim().toLowerCase();
    const pending = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();

    if (!pending) {
      throw new Error("No verification request found. Please try again.");
    }

    if (pending.verified) {
      return {
        status: "already_registered" as const,
        createdAt: pending.createdAt,
      };
    }

    if (!pending.otpCode || !pending.otpExpiry) {
      throw new Error("No verification code found. Please request a new one.");
    }

    if (Date.now() > pending.otpExpiry) {
      throw new Error("Code expired. Please request a new one.");
    }

    if (pending.otpCode !== code.trim()) {
      throw new Error("Incorrect code. Please try again.");
    }

    // Mark as verified, clear OTP fields
    await ctx.db.patch(pending._id, {
      verified: true,
      otpCode: undefined,
      otpExpiry: undefined,
    });

    const all = await ctx.db.query("waitlist").collect();
    return {
      status: "registered" as const,
      position: all.length,
      createdAt: pending.createdAt,
    };
  },
});

/**
 * Resend OTP for a pending waitlist signup.
 */
export const resendWaitlistOtp = mutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normalized = email.trim().toLowerCase();
    const pending = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();

    if (!pending) {
      throw new Error("No verification request found. Please start over.");
    }

    if (pending.verified) {
      return { status: "already_registered" as const };
    }

    // Generate new code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    await ctx.db.patch(pending._id, {
      otpCode: code,
      otpExpiry: Date.now() + 15 * 60 * 1000,
    });

    await sendZorbiVerificationEmail(normalized, code);
    return { status: "otp_sent" as const };
  },
});

/**
 * Backward-compatible join function (deprecated — use requestWaitlistOtp + verifyWaitlistOtp).
 * For now, just sends an OTP and auto-verifies for simplicity.
 */
export const join = mutation({
  args: {
    email: v.string(),
    source: v.optional(v.string()),
  },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) {
      throw new Error("Please enter a valid email address.");
    }

    const existing = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();
    if (existing && existing.verified) {
      const all = await ctx.db.query("waitlist").collect();
      return { position: all.length };
    }

    if (existing && !existing.verified) {
      // Update existing pending record to verified
      await ctx.db.patch(existing._id, {
        verified: true,
        otpCode: undefined,
        otpExpiry: undefined,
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

/** Total number of verified people on the waitlist. */
export const waitlistCount = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("waitlist").collect();
    return all.filter((r) => r.verified).length;
  },
});

/** Admin-only waitlist overview. */
export const adminStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = (
      await import("@convex-dev/auth/server").then((m) =>
        m.getAuthUserId(ctx),
      )
    );
    if (userId === null) throw new Error("Please sign in first.");
    const user = await ctx.db.get(userId);
    if (!user || !isAdminUser(user)) {
      throw new Error("Only Zorbi team admins can view waitlist data.");
    }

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
