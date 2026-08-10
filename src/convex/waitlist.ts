/**
 * Zorbi public waitlist.
 *
 * Zorbi is pre-launch: nobody can create an account yet — visitors join the
 * waitlist with an email and nothing else. The join mutation is public (no
 * auth), validates the email, dedupes by normalized address, and records an
 * optional source (e.g. which page or referral flow they came from).
 */

import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Register an email for launch notifications. Idempotent, no account needed. */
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
    const total = await ctx.db.query("waitlist").collect();
    if (existing) {
      return {
        status: "already_registered" as const,
        position: total.length,
        createdAt: existing.createdAt,
      };
    }
    const createdAt = Date.now();
    await ctx.db.insert("waitlist", { email: normalized, source, createdAt });
    return { status: "registered" as const, position: total.length + 1, createdAt };
  },
});

/** Total number of people on the waitlist (drives social-proof counters). */
export const waitlistCount = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("waitlist").collect();
    return all.length;
  },
});
