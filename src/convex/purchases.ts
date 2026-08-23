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
    provider: v.string(),
  },
  handler: async (ctx, args) => {
    // SECURITY: Only Zorbi platform admins may record purchases.
    // Until a real payment gateway webhook is connected, all purchases
    // are manual admin activations. Clients cannot create purchases.
    const callerId = await getAuthUserId(ctx);
    if (callerId === null) {
      throw new Error("Authentication required.");
    }
    const caller = await ctx.db.get(callerId);
    if (!caller) {
      throw new Error("Authentication required.");
    }
    if (!isAdminUser(caller)) {
      throw new Error("Only administrators can activate purchases.");
    }

    // Validate target user exists.
    const targetUser = await ctx.db.get(args.userId as Id<"users">);
    if (!targetUser) {
      throw new Error("User not found.");
    }

    // Prevent duplicate purchases for the same user+product.
    const existing = await ctx.db
      .query("purchases")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    const duplicate = existing.find(
      (p) =>
        p.productSlug === args.productSlug &&
        (p.status === "paid" || p.status === "demo"),
    );
    if (duplicate) {
      throw new Error("This user already has this product.");
    }

    // Clamp amounts.
    if (args.amount < 0 || args.amount > 1_000_000_00) {
      throw new Error("Invalid purchase amount.");
    }

    // Always record as "paid" (admin-activated) with the activating admin's id.
    await ctx.db.insert("purchases", {
      userId: args.userId,
      productSlug: args.productSlug,
      productName: args.productName,
      amount: args.amount,
      currency: args.currency,
      status: "paid",
      provider: args.provider,
    });

    // Affiliate commission — computed server-side from real purchase data.
    const buyer = await ctx.db.get(args.userId as Id<"users">);
    if (buyer?.referredBy && buyer.referredBy !== args.userId) {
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
          status: "pending",
          customerKind: args.productSlug.toLowerCase().includes("school")
            ? "school"
            : "student",
        });
      }
    }
  },
});
