import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { AFFILIATE_COMMISSION_RATE } from "../lib/plans";
import { isAdminUser } from "../lib/admin";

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
    // SECURITY: Only the authenticated buyer themselves or a Zorbi admin
    // may record a purchase. Prevents unauthenticated callers from creating
    // fake orders and triggering affiliate commissions.
    const callerId = await getAuthUserId(ctx);
    if (callerId === null) {
      throw new Error("Authentication required.");
    }
    const caller = await ctx.db.get(callerId);
    if (!caller) {
      throw new Error("Authentication required.");
    }
    const isAdmin = isAdminUser(caller);
    const isSelf = args.userId === callerId;
    if (!isAdmin && !isSelf) {
      throw new Error("Authorization denied.");
    }
    // Clamp amounts to prevent absurd values.
    if (args.amount < 0 || args.amount > 1_000_000_00) {
      throw new Error("Invalid purchase amount.");
    }
    if (args.productSlug.length > 200 || args.productName.length > 200) {
      throw new Error("Invalid product data.");
    }
    await ctx.db.insert("purchases", args);

    // Affiliate commission — computed server-side from real purchase data.
    // If the buyer was referred through the affiliate program, the referrer
    // earns 30% of the qualifying payment. Pending until payment confirms.
    const buyer = await ctx.db.get(args.userId as Id<"users">);
    if (buyer?.referredBy) {
      const referrer = await ctx.db
        .query("affiliates")
        .withIndex("by_user", (q) => q.eq("userId", buyer.referredBy!))
        .first();
      if (referrer && referrer.status === "active") {
        const commissionCents = Math.round(
          args.amount * AFFILIATE_COMMISSION_RATE,
        );
        await ctx.db.insert("referralEvents", {
          affiliateUserId: referrer.userId,
          kind: "conversion",
          refCode: referrer.code,
          revenueCents: args.amount,
          commissionCents,
          status: args.status === "paid" ? "paid" : "pending",
          customerKind: args.productSlug.toLowerCase().includes("school")
            ? "school"
            : "student",
        });
      }
    }
  },
});
