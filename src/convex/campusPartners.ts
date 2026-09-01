/**
 * Zorbi Campus Partner Program — Backend
 *
 * Commission model:
 *   - 30% of net subscription revenue from referred schools
 *   - First 12 successfully paid months per school
 *   - 30-day clearance period before commission becomes payable
 *   - Minimum payout: PKR 3,000
 *   - Monthly manual review payout schedule
 *
 * SECURITY: Commission is created only by internal server functions after
 * real school payment approval. The client cannot create, modify, or
 * submit commission entries.
 */

import { v } from "convex/values";
import { query, mutation, internalMutation, internalQuery } from "./_generated/server";
import { requireUser, requirePlatformAdmin, sanitizeString } from "./lib/auth";
import type { Id } from "./_generated/dataModel";

const COMMISSION_RATE = 0.30;
const CLEARANCE_DAYS = 30;
const MIN_PAYOUT_PKR = 3000;
const MAX_COMMISSION_MONTHS = 12;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generatePartnerCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "ZCP-";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ---------------------------------------------------------------------------
// Public Landing Page Queries
// ---------------------------------------------------------------------------

/** Get partner application status for the current user. */
export const myPartnerApplication = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const app = await ctx.db
      .query("campusPartnerApplications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .first();
    return app ?? null;
  },
});

/** Get partner profile if approved. */
export const myPartnerProfile = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    return profile ?? null;
  },
});

// ---------------------------------------------------------------------------
// Application Mutations
// ---------------------------------------------------------------------------

/** Submit a new campus partner application. */
export const submitApplication = mutation({
  args: {
    fullName: v.string(),
    country: v.string(),
    city: v.optional(v.string()),
    phone: v.optional(v.string()),
    currentRole: v.union(
      v.literal("student"), v.literal("graduate"), v.literal("teacher"),
      v.literal("counsellor"), v.literal("professional"), v.literal("other"),
    ),
    affiliation: v.optional(v.string()),
    whyPartner: v.optional(v.string()),
    outreachPlan: v.optional(v.string()),
    outreachMethods: v.optional(v.array(v.string())),
    agreedToTerms: v.boolean(),
    agreedNoSpam: v.boolean(),
    ageConfirmation: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { userId, user } = await requireUser(ctx);

    if (!args.agreedToTerms || !args.agreedNoSpam || !args.ageConfirmation) {
      throw new Error("You must agree to all terms to apply.");
    }

    // Check for existing active application
    const existing = await ctx.db
      .query("campusPartnerApplications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .first();

    if (existing && existing.status !== "rejected" && existing.status !== "suspended") {
      throw new Error("You already have an active application.");
    }

    // Check if already an approved partner
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (profile && profile.status === "active") {
      throw new Error("You are already an approved Campus Partner.");
    }

    const now = Date.now();
    const appId = await ctx.db.insert("campusPartnerApplications", {
      userId,
      fullName: sanitizeString(args.fullName, 100),
      country: sanitizeString(args.country, 100),
      city: args.city ? sanitizeString(args.city, 100) : undefined,
      phone: args.phone ? sanitizeString(args.phone, 20) : undefined,
      currentRole: args.currentRole,
      affiliation: args.affiliation ? sanitizeString(args.affiliation, 200) : undefined,
      whyPartner: args.whyPartner ? sanitizeString(args.whyPartner, 1000) : undefined,
      outreachPlan: args.outreachPlan ? sanitizeString(args.outreachPlan, 1000) : undefined,
      outreachMethods: args.outreachMethods,
      agreedToTerms: true,
      agreedNoSpam: true,
      ageConfirmation: true,
      status: "submitted",
      createdAt: now,
      updatedAt: now,
    });

    // Audit
    await ctx.db.insert("campusAuditLog", {
      actorUserId: userId,
      action: "application_submitted",
      targetPartnerUserId: userId,
      details: `Application ${appId} submitted by ${user.name || user.email}`,
      createdAt: now,
    });

    return { ok: true, applicationId: appId };
  },
});

// ---------------------------------------------------------------------------
// Partner Dashboard Queries
// ---------------------------------------------------------------------------

/** Overview stats for the partner dashboard. */
export const partnerOverview = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);

    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!profile || profile.status !== "active") {
      return null;
    }

    // Count referral visits
    const visits = await ctx.db
      .query("campusReferralVisits")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .collect();

    // Count attributions
    const attributions = await ctx.db
      .query("campusReferralAttributions")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .collect();

    const activeAttributions = attributions.filter((a) => a.status === "active");

    // Count commissions
    const commissions = await ctx.db
      .query("campusCommissionLedger")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .collect();

    const pendingCommission = commissions
      .filter((c) => c.status === "pending")
      .reduce((sum, c) => sum + c.commissionAmount, 0);
    const clearedCommission = commissions
      .filter((c) => c.status === "cleared")
      .reduce((sum, c) => sum + c.commissionAmount, 0);
    const paidCommission = commissions
      .filter((c) => c.status === "paid")
      .reduce((sum, c) => sum + c.commissionAmount, 0);

    // Count payouts
    const payouts = await ctx.db
      .query("campusPayouts")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .collect();

    const pendingPayout = payouts.find(
      (p) => p.status === "requested" || p.status === "under_review" || p.status === "approved"
    );

    // Count introductions
    const intros = await ctx.db
      .query("campusSchoolIntroductions")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .collect();

    return {
      partnerCode: profile.partnerCode,
      referralLink: profile.referralLink,
      linkClicks: visits.length,
      totalAttributions: activeAttributions.length,
      underReview: activeAttributions.filter((a) => {
        // School application submitted but not yet approved
        return true; // simplified — we show all active attributions
      }).length,
      verifiedSchools: activeAttributions.length,
      pendingCommission,
      clearedCommission,
      paidCommission,
      nextPayout: pendingPayout ? {
        amount: pendingPayout.amount,
        status: pendingPayout.status,
      } : null,
      introductions: intros.length,
    };
  },
});

/** List the partner's referral attributions. */
export const partnerAttributions = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!profile || profile.status !== "active") return [];

    const attributions = await ctx.db
      .query("campusReferralAttributions")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .collect();

    return Promise.all(
      attributions.map(async (attr) => {
        const app = await ctx.db.get(attr.schoolApplicationId);
        return {
          ...attr,
          schoolName: app?.schoolName ?? attr.schoolName,
          applicationStatus: app?.status ?? "unknown",
        };
      }),
    );
  },
});

/** List the partner's commission entries. */
export const partnerCommissions = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!profile || profile.status !== "active") return [];

    return ctx.db
      .query("campusCommissionLedger")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .collect();
  },
});

/** List the partner's payout history. */
export const partnerPayouts = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!profile || profile.status !== "active") return [];

    return ctx.db
      .query("campusPayouts")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .order("desc")
      .collect();
  },
});

/** List the partner's school introductions. */
export const partnerIntroductions = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!profile || profile.status !== "active") return [];

    return ctx.db
      .query("campusSchoolIntroductions")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .order("desc")
      .collect();
  },
});

// ---------------------------------------------------------------------------
// Partner Mutations
// ---------------------------------------------------------------------------

/** Submit a school introduction. */
export const submitSchoolIntroduction = mutation({
  args: {
    schoolName: v.string(),
    city: v.optional(v.string()),
    country: v.optional(v.string()),
    website: v.optional(v.string()),
    contactName: v.optional(v.string()),
    contactRole: v.optional(v.string()),
    contactEmail: v.optional(v.string()),
    contactPhone: v.optional(v.string()),
    relationship: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireUser(ctx);
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!profile || profile.status !== "active") {
      throw new Error("You must be an approved Campus Partner to submit introductions.");
    }

    const now = Date.now();
    await ctx.db.insert("campusSchoolIntroductions", {
      partnerUserId: userId,
      partnerCode: profile.partnerCode,
      schoolName: sanitizeString(args.schoolName, 200),
      city: args.city ? sanitizeString(args.city, 100) : undefined,
      country: args.country ? sanitizeString(args.country, 100) : undefined,
      website: args.website ? sanitizeString(args.website, 200) : undefined,
      contactName: args.contactName ? sanitizeString(args.contactName, 100) : undefined,
      contactRole: args.contactRole ? sanitizeString(args.contactRole, 100) : undefined,
      contactEmail: args.contactEmail ? sanitizeString(args.contactEmail, 200) : undefined,
      contactPhone: args.contactPhone ? sanitizeString(args.contactPhone, 20) : undefined,
      relationship: args.relationship ? sanitizeString(args.relationship, 200) : undefined,
      notes: args.notes ? sanitizeString(args.notes, 2000) : undefined,
      status: "new",
      createdAt: now,
    });

    return { ok: true };
  },
});

/** Update payout account details. */
export const updatePayoutAccount = mutation({
  args: {
    method: v.union(v.literal("jazzcash"), v.literal("easypaisa"), v.literal("bank_transfer")),
    accountTitle: v.string(),
    accountNumber: v.string(),
    bankName: v.optional(v.string()),
    iban: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireUser(ctx);
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!profile || profile.status !== "active") {
      throw new Error("You must be an approved Campus Partner.");
    }

    const now = Date.now();

    // Upsert payout account
    const existing = await ctx.db
      .query("campusPayoutAccounts")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        method: args.method,
        accountTitle: sanitizeString(args.accountTitle, 100),
        accountNumber: sanitizeString(args.accountNumber, 50),
        bankName: args.bankName ? sanitizeString(args.bankName, 100) : undefined,
        iban: args.iban ? sanitizeString(args.iban, 50) : undefined,
        isDefault: true,
      });
    } else {
      await ctx.db.insert("campusPayoutAccounts", {
        partnerUserId: userId,
        method: args.method,
        accountTitle: sanitizeString(args.accountTitle, 100),
        accountNumber: sanitizeString(args.accountNumber, 50),
        bankName: args.bankName ? sanitizeString(args.bankName, 100) : undefined,
        iban: args.iban ? sanitizeString(args.iban, 50) : undefined,
        isDefault: true,
        createdAt: now,
      });
    }

    // Also update the profile snapshot
    await ctx.db.patch(profile._id, {
      payoutMethod: args.method,
      payoutAccountTitle: sanitizeString(args.accountTitle, 100),
      payoutAccountNumber: sanitizeString(args.accountNumber, 50),
      payoutBankName: args.bankName ? sanitizeString(args.bankName, 100) : undefined,
      payoutIban: args.iban ? sanitizeString(args.iban, 50) : undefined,
      updatedAt: now,
    });

    return { ok: true };
  },
});

/** Request a payout of cleared commissions. */
export const requestPayout = mutation({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!profile || profile.status !== "active") {
      throw new Error("You must be an approved Campus Partner.");
    }

    if (!profile.payoutMethod || !profile.payoutAccountTitle || !profile.payoutAccountNumber) {
      throw new Error("Please configure your payout account first.");
    }

    // Get cleared commissions not yet in a payout
    const commissions = await ctx.db
      .query("campusCommissionLedger")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .collect();

    const clearedCommissions = commissions.filter((c) => c.status === "cleared");
    const totalCleared = clearedCommissions.reduce((sum, c) => sum + c.commissionAmount, 0);

    if (totalCleared < MIN_PAYOUT_PKR) {
      throw new Error(`Minimum payout is PKR ${MIN_PAYOUT_PKR}. Your cleared balance is PKR ${totalCleared}.`);
    }

    // Check for existing pending payout
    const existingPayout = await ctx.db
      .query("campusPayouts")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", userId))
      .collect();

    const hasPending = existingPayout.some(
      (p) => p.status === "requested" || p.status === "under_review" || p.status === "approved",
    );

    if (hasPending) {
      throw new Error("You already have a pending payout request.");
    }

    const now = Date.now();
    const payoutId = await ctx.db.insert("campusPayouts", {
      partnerUserId: userId,
      commissionEntryIds: clearedCommissions.map((c) => c._id),
      amount: totalCleared,
      method: profile.payoutMethod,
      accountTitle: profile.payoutAccountTitle,
      accountNumber: profile.payoutAccountNumber,
      bankName: profile.payoutBankName,
      iban: profile.payoutIban,
      status: "requested",
      createdAt: now,
    });

    // Mark commissions as requested (reserved)
    for (const c of clearedCommissions) {
      await ctx.db.patch(c._id, { payoutId });
    }

    // Audit
    await ctx.db.insert("campusAuditLog", {
      actorUserId: userId,
      action: "payout_requested",
      targetPartnerUserId: userId,
      details: `Payout of PKR ${totalCleared} requested`,
      createdAt: now,
    });

    return { ok: true, payoutId, amount: totalCleared };
  },
});

// ---------------------------------------------------------------------------
// Referral Tracking
// ---------------------------------------------------------------------------

/** Record a referral link visit (rate-limited). */
export const recordReferralVisit = mutation({
  args: {
    code: v.string(),
  },
  handler: async (ctx, args) => {
    // Look up the partner by code
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_code", (q) => q.eq("partnerCode", args.code))
      .first();

    if (!profile || profile.status !== "active") return { ok: false };

    // Rate limit: max 1 visit per partner per 60 seconds
    const oneMinuteAgo = Date.now() - 60_000;
    const recentVisits = await ctx.db
      .query("campusReferralVisits")
      .withIndex("by_partner", (q) => q.eq("partnerUserId", profile.userId))
      .filter((q) => q.gt(q.field("createdAt"), oneMinuteAgo))
      .collect();

    if (recentVisits.length > 0) {
      return { ok: true, rateLimited: true };
    }

    await ctx.db.insert("campusReferralVisits", {
      partnerUserId: profile.userId,
      partnerCode: args.code,
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

/** Lock referral attribution when a founding school application is submitted. */
export const lockReferralAttribution = mutation({
  args: {
    schoolApplicationId: v.id("foundingApplications"),
    partnerCode: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireUser(ctx);

    // Validate the partner code
    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_code", (q) => q.eq("partnerCode", args.partnerCode))
      .first();

    if (!profile || profile.status !== "active") {
      throw new Error("Invalid referral code.");
    }

    // Get the school application
    const app = await ctx.db.get(args.schoolApplicationId);
    if (!app) {
      throw new Error("School application not found.");
    }

    // Self-referral check
    if (app.userId === profile.userId) {
      throw new Error("You cannot refer your own institution for commission.");
    }

    // Check if already attributed
    const existing = await ctx.db
      .query("campusReferralAttributions")
      .withIndex("by_application", (q) => q.eq("schoolApplicationId", args.schoolApplicationId))
      .first();

    if (existing && existing.status === "active") {
      throw new Error("This school application already has an active referral attribution.");
    }

    const now = Date.now();
    await ctx.db.insert("campusReferralAttributions", {
      partnerUserId: profile.userId,
      partnerCode: args.partnerCode,
      schoolApplicationId: args.schoolApplicationId,
      schoolName: app.schoolName,
      lockedAt: now,
      status: "active",
    });

    return { ok: true };
  },
});

// ---------------------------------------------------------------------------
// Internal: Commission Creation (server-only)
// ---------------------------------------------------------------------------

/**
 * Internal: Create a commission entry after a school payment is approved.
 * Called from foundingSchools.adminReviewPayment when status is "approved".
 *
 * This function MUST be called via internalMutation from another Convex function.
 * The client cannot call it directly.
 */
export const createCommissionEntry = internalMutation({
  args: {
    schoolApplicationId: v.id("foundingApplications"),
    schoolPaymentId: v.id("foundingPayments"),
    schoolName: v.string(),
    paymentAmount: v.number(), // amount in PKR
  },
  handler: async (ctx, args) => {
    // Find active attribution for this school application
    const attribution = await ctx.db
      .query("campusReferralAttributions")
      .withIndex("by_application", (q) => q.eq("schoolApplicationId", args.schoolApplicationId))
      .first();

    if (!attribution || attribution.status !== "active") {
      return { ok: false, reason: "No active referral attribution." };
    }

    // Determine subscription month (count existing commissions for this school)
    const existingCommissions = await ctx.db
      .query("campusCommissionLedger")
      .withIndex("by_application", (q) => q.eq("schoolApplicationId", args.schoolApplicationId))
      .collect();

    const validCommissions = existingCommissions.filter(
      (c) => c.status !== "reversed" && c.status !== "paid",
    );
    const nextMonth = validCommissions.length + 1;

    if (nextMonth > MAX_COMMISSION_MONTHS) {
      return { ok: false, reason: "Maximum commission months reached." };
    }

    // Idempotency check
    const idempotencyKey = `comm-${args.schoolPaymentId}-${nextMonth}`;
    const existing = await ctx.db
      .query("campusCommissionLedger")
      .withIndex("by_idempotency", (q) => q.eq("idempotencyKey", idempotencyKey))
      .first();

    if (existing) {
      return { ok: false, reason: "Commission already recorded for this payment." };
    }

    const netAmount = args.paymentAmount;
    const commissionAmount = Math.round(netAmount * COMMISSION_RATE);
    const now = Date.now();

    await ctx.db.insert("campusCommissionLedger", {
      partnerUserId: attribution.partnerUserId,
      partnerCode: attribution.partnerCode,
      schoolApplicationId: args.schoolApplicationId,
      schoolPaymentId: args.schoolPaymentId,
      schoolName: args.schoolName,
      grossAmount: args.paymentAmount,
      excludedAmount: 0,
      netAmount,
      commissionRate: COMMISSION_RATE,
      commissionAmount,
      subscriptionMonth: nextMonth,
      currency: "PKR",
      status: "pending",
      idempotencyKey,
      createdAt: now,
    });

    return { ok: true, commissionAmount, subscriptionMonth: nextMonth };
  },
});

// ---------------------------------------------------------------------------
// Internal: Commission Clearance (server-only)
// ---------------------------------------------------------------------------

/**
 * Internal: Clear pending commissions past the clearance period.
 * Should be called by a cron job periodically.
 */
export const clearCommissions = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clearanceThreshold = Date.now() - CLEARANCE_DAYS * 24 * 60 * 60 * 1000;

    const pending = await ctx.db
      .query("campusCommissionLedger")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();

    let cleared = 0;
    for (const entry of pending) {
      if (entry.createdAt <= clearanceThreshold) {
        await ctx.db.patch(entry._id, {
          status: "cleared",
          clearanceAt: Date.now(),
        });
        cleared++;
      }
    }

    return { cleared };
  },
});

// ---------------------------------------------------------------------------
// Admin Queries
// ---------------------------------------------------------------------------

/** List all partner applications for admin review. */
export const adminListPartnerApplications = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);

    const apps = await ctx.db.query("campusPartnerApplications").order("desc").collect();

    return Promise.all(
      apps.map(async (app) => {
        const user = await ctx.db.get(app.userId);
        return {
          ...app,
          userEmail: user?.email,
          userName: user?.name,
        };
      }),
    );
  },
});

/** List all active partners. */
export const adminListPartners = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);

    const profiles = await ctx.db.query("campusPartnerProfiles").collect();

    return Promise.all(
      profiles.map(async (p) => {
        const user = await ctx.db.get(p.userId);
        const commissions = await ctx.db
          .query("campusCommissionLedger")
          .withIndex("by_partner", (q) => q.eq("partnerUserId", p.userId))
          .collect();

        const totalEarned = commissions
          .filter((c) => c.status !== "reversed")
          .reduce((sum, c) => sum + c.commissionAmount, 0);

        return {
          ...p,
          userEmail: user?.email,
          userName: user?.name,
          totalEarned,
          commissionCount: commissions.length,
        };
      }),
    );
  },
});

/** List commission ledger entries for admin. */
export const adminListCommissions = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);
    return ctx.db.query("campusCommissionLedger").order("desc").collect();
  },
});

/** List payout requests for admin. */
export const adminListPayouts = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);
    return ctx.db.query("campusPayouts").order("desc").collect();
  },
});

// ---------------------------------------------------------------------------
// Admin Mutations
// ---------------------------------------------------------------------------

/** Approve a campus partner application. */
export const adminApprovePartner = mutation({
  args: {
    applicationId: v.id("campusPartnerApplications"),
  },
  handler: async (ctx, args) => {
    const { userId: adminId } = await requirePlatformAdmin(ctx);

    const app = await ctx.db.get(args.applicationId);
    if (!app) throw new Error("Application not found.");
    if (app.status !== "submitted" && app.status !== "under_review" && app.status !== "additional_info_required") {
      throw new Error("Application is not in a reviewable state.");
    }

    // Check if already approved
    const existingProfile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", app.userId))
      .first();

    if (existingProfile && existingProfile.status === "active") {
      throw new Error("User is already an approved partner.");
    }

    const now = Date.now();
    const partnerCode = generatePartnerCode();
    const referralLink = `https://zorbi.site/founding-schools?ref=${partnerCode}`;

    // Create partner profile
    const profileId = await ctx.db.insert("campusPartnerProfiles", {
      userId: app.userId,
      applicationId: app._id,
      partnerCode,
      referralLink,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    // Update application status
    await ctx.db.patch(args.applicationId, {
      status: "approved",
      updatedAt: now,
    });

    // Set user role if not already set
    const user = await ctx.db.get(app.userId);
    if (user && !user.role) {
      await ctx.db.patch(app.userId, { role: "user" });
    }

    // Audit
    await ctx.db.insert("campusAuditLog", {
      actorUserId: adminId,
      action: "partner_approved",
      targetPartnerUserId: app.userId,
      details: `Application approved. Partner code: ${partnerCode}`,
      createdAt: now,
    });

    return { ok: true, partnerCode, profileId };
  },
});

/** Reject a campus partner application. */
export const adminRejectPartner = mutation({
  args: {
    applicationId: v.id("campusPartnerApplications"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId: adminId } = await requirePlatformAdmin(ctx);

    const app = await ctx.db.get(args.applicationId);
    if (!app) throw new Error("Application not found.");

    const now = Date.now();
    await ctx.db.patch(args.applicationId, {
      status: "rejected",
      reviewNotes: sanitizeString(args.reason, 500),
      updatedAt: now,
    });

    await ctx.db.insert("campusAuditLog", {
      actorUserId: adminId,
      action: "partner_rejected",
      targetPartnerUserId: app.userId,
      details: sanitizeString(args.reason, 500),
      createdAt: now,
    });

    return { ok: true };
  },
});

/** Approve a payout request. */
export const adminApprovePayout = mutation({
  args: {
    payoutId: v.id("campusPayouts"),
  },
  handler: async (ctx, args) => {
    const { userId: adminId } = await requirePlatformAdmin(ctx);

    const payout = await ctx.db.get(args.payoutId);
    if (!payout) throw new Error("Payout not found.");
    if (payout.status !== "requested" && payout.status !== "under_review") {
      throw new Error("Payout is not in an approvable state.");
    }

    const now = Date.now();
    await ctx.db.patch(args.payoutId, {
      status: "approved",
      reviewedBy: adminId,
      reviewedAt: now,
    });

    await ctx.db.insert("campusAuditLog", {
      actorUserId: adminId,
      action: "payout_approved",
      targetPartnerUserId: payout.partnerUserId,
      details: `Payout of PKR ${payout.amount} approved`,
      createdAt: now,
    });

    return { ok: true };
  },
});

/** Mark a payout as paid. */
export const adminMarkPayoutPaid = mutation({
  args: {
    payoutId: v.id("campusPayouts"),
    paymentReference: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId: adminId } = await requirePlatformAdmin(ctx);

    const payout = await ctx.db.get(args.payoutId);
    if (!payout) throw new Error("Payout not found.");
    if (payout.status !== "approved") {
      throw new Error("Payout must be approved before marking as paid.");
    }

    const now = Date.now();
    await ctx.db.patch(args.payoutId, {
      status: "paid",
      paymentReference: sanitizeString(args.paymentReference, 200),
      paidAt: now,
    });

    // Mark commission entries as paid
    for (const entryId of payout.commissionEntryIds) {
      const entry = await ctx.db.get(entryId);
      if (entry) {
        await ctx.db.patch(entryId, {
          status: "paid",
          paidAt: now,
        });
      }
    }

    await ctx.db.insert("campusAuditLog", {
      actorUserId: adminId,
      action: "payout_marked_paid",
      targetPartnerUserId: payout.partnerUserId,
      details: `Payout marked paid. Ref: ${args.paymentReference}`,
      createdAt: now,
    });

    return { ok: true };
  },
});

/** Admin: reverse a commission entry. */
export const adminReverseCommission = mutation({
  args: {
    commissionId: v.id("campusCommissionLedger"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId: adminId } = await requirePlatformAdmin(ctx);

    const entry = await ctx.db.get(args.commissionId);
    if (!entry) throw new Error("Commission entry not found.");
    if (entry.status === "reversed") throw new Error("Already reversed.");

    const now = Date.now();
    await ctx.db.patch(args.commissionId, {
      status: "reversed",
      reversalReason: sanitizeString(args.reason, 500),
    });

    await ctx.db.insert("campusAuditLog", {
      actorUserId: adminId,
      action: "commission_reversed",
      targetPartnerUserId: entry.partnerUserId,
      details: `Commission of PKR ${entry.commissionAmount} reversed: ${sanitizeString(args.reason, 500)}`,
      createdAt: now,
    });

    return { ok: true };
  },
});

/** Admin: suspend a partner. */
export const adminSuspendPartner = mutation({
  args: {
    partnerUserId: v.id("users"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId: adminId } = await requirePlatformAdmin(ctx);

    const profile = await ctx.db
      .query("campusPartnerProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.partnerUserId))
      .first();

    if (!profile) throw new Error("Partner not found.");

    await ctx.db.patch(profile._id, {
      status: "suspended",
      updatedAt: Date.now(),
    });

    await ctx.db.insert("campusAuditLog", {
      actorUserId: adminId,
      action: "partner_suspended",
      targetPartnerUserId: args.partnerUserId,
      details: sanitizeString(args.reason, 500),
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

/** Admin: get audit log. */
export const adminAuditLog = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);
    return ctx.db.query("campusAuditLog").order("desc").collect();
  },
});
