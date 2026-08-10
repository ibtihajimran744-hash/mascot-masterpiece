/**
 * Zorbi AI Tutor waitlist.
 *
 * The AI Tutor is not ready yet. Instead of faking a notification, this
 * module stores a REAL waitlist registration per user (deduped) so the
 * "Notify Me" button genuinely works and Zorbi can reach out at launch.
 */

import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** Register the signed-in user for launch notifications. Idempotent. */
export const registerWaitlist = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Please sign in to join the waitlist.");
    const existing = await ctx.db
      .query("aiTutorWaitlist")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (existing) {
      return { registered: false, createdAt: existing.createdAt };
    }
    const createdAt = Date.now();
    await ctx.db.insert("aiTutorWaitlist", { userId, createdAt });
    return { registered: true, createdAt };
  },
});

/** Whether the signed-in user is on the waitlist (drives button state). */
export const waitlistStatus = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { registered: false };
    const entry = await ctx.db
      .query("aiTutorWaitlist")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    return { registered: entry !== null, createdAt: entry?.createdAt };
  },
});

export const waitlistCount = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("aiTutorWaitlist").collect();
    return all.length;
  },
});
