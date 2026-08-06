import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Orders placed by the signed-in user, newest first.
 * Returns null when the user is signed out.
 */
export const listMyPurchases = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    return await ctx.db
      .query("purchases")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

/**
 * Record an order. The payment gateway webhook (once connected) should call
 * this with status "paid" so the order shows up in "My learning".
 */
export const recordPurchase = mutation({
  args: {
    userId: v.string(),
    productSlug: v.string(),
    productName: v.string(),
    amount: v.number(),
    currency: v.string(),
    status: v.union(
      v.literal("demo"),
      v.literal("pending"),
      v.literal("paid"),
    ),
    provider: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("purchases", args);
  },
});
