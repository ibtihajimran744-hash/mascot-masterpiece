import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requirePlatformAdmin } from "./lib/auth";

/**
 * Zorbi Affiliate Program.
 *
 * Every affiliate gets a unique referral code used in /join?ref=CODE links.
 * Attribution and commission are computed entirely on the server:
 *  - claimReferral  — links a signed-in account to the referrer (once only)
 *  - recordPurchase — (see src/convex/purchases.ts) awards 30% commission
 *                     on qualifying purchases, from server-side purchase data
 *
 * Abuse prevention: self-referrals are rejected, each account is attributed
 * once (no re-attribution), and codes can only be issued by real affiliates.
 */

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous characters

function generateCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

/** Join the affiliate program and get a unique referral code. Idempotent. */
export const joinAffiliate = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in to join the affiliate program.");
    }

    const existing = await ctx.db
      .query("affiliates")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (existing) {
      return existing;
    }

    for (let attempt = 0; attempt < 20; attempt++) {
      const code = generateCode();
      const clash = await ctx.db
        .query("affiliates")
        .withIndex("by_code", (q) => q.eq("code", code))
        .first();
      if (!clash) {
        const id = await ctx.db.insert("affiliates", {
          userId,
          code,
          status: "active",
        });
        const doc = await ctx.db.get(id);
        return doc;
      }
    }
    throw new Error("Could not generate a unique referral code. Please try again.");
  },
});

/**
 * Attach the signed-in account to a referral code. Only the first call has
 * an effect — attribution can never be re-assigned. Rejects self-referrals.
 */
export const claimReferral = mutation({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return { status: "signed_out" as const };
    }

    const user = await ctx.db.get(userId);
    if (user?.referredBy) {
      return { status: "already_attributed" as const };
    }

    const code = args.code.trim().toUpperCase();
    if (!code) {
      return { status: "invalid" as const };
    }

    const affiliate = await ctx.db
      .query("affiliates")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (!affiliate) {
      return { status: "invalid" as const };
    }

    // Self-referral prevention.
    if (affiliate.userId === userId) {
      return { status: "self_referral" as const };
    }

    await ctx.db.patch(userId, { referredBy: affiliate.userId });
    await ctx.db.insert("referralEvents", {
      affiliateUserId: affiliate.userId,
      kind: "signup",
      refCode: code,
    });
    return { status: "attributed" as const };
  },
});

/** Public referral-link validation, for the /join page. No private data. */
export const getAffiliateByCode = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const code = args.code.trim().toUpperCase();
    if (!code) {
      return null;
    }
    const affiliate = await ctx.db
      .query("affiliates")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (!affiliate) {
      return null;
    }
    const user = await ctx.db.get(affiliate.userId as Id<"users">);
    return {
      code: affiliate.code,
      affiliateName: user?.name?.trim() || "A Zorbi learner",
    };
  },
});

/** Record a referral-link click. Public and safe to call from the /join page. */
export const recordReferralClick = mutation({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const code = args.code.trim().toUpperCase();
    const affiliate = code
      ? await ctx.db
          .query("affiliates")
          .withIndex("by_code", (q) => q.eq("code", code))
          .first()
      : undefined;
    if (!affiliate) {
      return { status: "invalid" as const };
    }
    await ctx.db.insert("referralEvents", {
      affiliateUserId: affiliate.userId,
      kind: "click",
      refCode: code,
    });
    return { status: "recorded" as const };
  },
});

/**
 * The affiliate's dashboard data. All totals are derived from server-recorded
 * referral events — never from client input.
 */
export const myAffiliate = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }

    const affiliate = await ctx.db
      .query("affiliates")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!affiliate) {
      return null;
    }

    const events = await ctx.db
      .query("referralEvents")
      .withIndex("by_affiliate", (q) => q.eq("affiliateUserId", userId))
      .order("desc")
      .collect();

    const conversions = events.filter((event) => event.kind === "conversion");
    const revenueCents = conversions.reduce(
      (sum, event) => sum + (event.revenueCents ?? 0),
      0,
    );
    const commissionCents = conversions.reduce(
      (sum, event) => sum + (event.commissionCents ?? 0),
      0,
    );

    return {
      affiliate,
      link: `/join?ref=${affiliate.code}`,
      stats: {
        clicks: events.filter((event) => event.kind === "click").length,
        signups: events.filter((event) => event.kind === "signup").length,
        convertedStudents: conversions.filter(
          (event) => event.customerKind === "student",
        ).length,
        convertedSchools: conversions.filter(
          (event) => event.customerKind === "school",
        ).length,
        revenueCents,
        commissionCents,
        pendingCents: conversions
          .filter((event) => event.status === "pending")
          .reduce((sum, event) => sum + (event.commissionCents ?? 0), 0),
        paidCents: conversions
          .filter((event) => event.status === "paid")
          .reduce((sum, event) => sum + (event.commissionCents ?? 0), 0),
      },
      events,
    };
  },
});

/**
 * Platform Admin — List all affiliate conversions and events.
 */
export const adminListAffiliateConversions = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);

    const events = await ctx.db.query("referralEvents").order("desc").take(100);

    return Promise.all(
      events.map(async (event) => {
        const affiliate = await ctx.db.get(   event.affiliateUserId as Id<"users"> );
        return {
          _id: event._id,
          affiliateUserId: event.affiliateUserId,
          affiliateName: affiliate?.name || "Unknown Affiliate",
          affiliateEmail: affiliate?.email || "",
          kind: event.kind,
          refCode: event.refCode,
          customerKind: event.customerKind,
          revenueCents: event.revenueCents,
          commissionCents: event.commissionCents,
          status: event.status || "pending",
          createdAt: event._creationTime,
        };
      }),
    );
  },
});

/**
 * Platform Admin — Review an affiliate commission (approve, mark paid, reject).
 */
export const adminReviewCommission = mutation({
  args: {
    eventId: v.id("referralEvents"),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("paid"), v.literal("rejected")),
  },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);

    const event = await ctx.db.get(args.eventId);
    if (!event) throw new Error("Referral event not found.");

    await ctx.db.patch(args.eventId, {
      status: args.status,
    });

    return { ok: true };
  },
});
