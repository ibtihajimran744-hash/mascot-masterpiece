import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  requireUser,
  requirePlatformAdmin,
  requireSchoolAdminMembership,
  sanitizeString,
  validateSlug,
  validateEmail,
} from "./lib/auth";

/* ======================================================================
   Founding School Application
   ====================================================================== */

/** Authenticated user: submit a founding school application. */
export const submitApplication = mutation({
  args: {
    schoolName: v.string(),
    institutionType: v.string(),
    country: v.string(),
    city: v.string(),
    website: v.optional(v.string()),
    adminFullName: v.string(),
    adminPosition: v.string(),
    officialEmail: v.string(),
    phone: v.optional(v.string()),
    studentCount: v.optional(v.number()),
    teacherCount: v.optional(v.number()),
    totalStaffCount: v.optional(v.number()),
    staffRoleCategories: v.optional(v.array(v.string())),
    educationLevels: v.optional(v.array(v.string())),
    institutionAddress: v.optional(v.string()),
    curriculum: v.optional(v.string()),
    schoolContactEmail: v.optional(v.string()),
    schoolGoals: v.optional(v.string()),
    institutionalChallenge: v.optional(v.string()),
    foundingPartnerInterest: v.optional(v.boolean()),
    referralCode: v.optional(v.string()),
    reasonForJoining: v.optional(v.string()),
    description: v.optional(v.string()),
    logoUrl: v.optional(v.string()),
    preferredSlug: v.optional(v.string()),
    agreedToTerms: v.boolean(),
    consentToContact: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireUser(ctx);

    if (!args.agreedToTerms) {
      throw new Error("You must agree to the terms to apply.");
    }
    if (!args.consentToContact) {
      throw new Error("Consent to be contacted is required.");
    }
    if (!validateEmail(args.officialEmail)) {
      throw new Error("Please enter a valid email address.");
    }
    const requiredText = (value: unknown, label: string) => {
      if (typeof value !== "string" || value.trim().length === 0) {
        throw new Error(`${label} is required.`);
      }
    };
    requiredText(args.institutionAddress, "Institution address");
    requiredText(args.curriculum, "Curriculum or education board");
    requiredText(args.schoolContactEmail, "Official school contact email");
    if (!args.schoolContactEmail || !validateEmail(args.schoolContactEmail)) throw new Error("Please enter a valid school contact email.");
    requiredText(args.schoolGoals, "School goals");
    requiredText(args.institutionalChallenge, "Institutional challenge");
    requiredText(args.description, "School description");
    if (!args.studentCount || args.studentCount < 1) throw new Error("Student count must be at least 1.");
    if (!args.teacherCount || args.teacherCount < 1) throw new Error("Teaching staff count must be at least 1.");
    if (!args.totalStaffCount || args.totalStaffCount < 1) throw new Error("Total staff count must be at least 1.");
    if (!args.staffRoleCategories?.length) throw new Error("Select at least one staff department.");
    if (!args.educationLevels?.length) throw new Error("Select at least one education level.");

    // Check for existing application by this user
    const existing = await ctx.db
      .query("foundingApplications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (existing && existing.status !== "draft" && existing.status !== "rejected") {
      throw new Error("You already have an active application.");
    }

    const now = Date.now();
    const applicationId = existing
      ? await ctx.db.patch(existing._id, {
          schoolName: sanitizeString(args.schoolName, 200),
          institutionType: sanitizeString(args.institutionType, 100),
          country: sanitizeString(args.country, 100),
          city: sanitizeString(args.city, 100),
          website: args.website ? sanitizeString(args.website, 200) : undefined,
          adminFullName: sanitizeString(args.adminFullName, 100),
          adminPosition: sanitizeString(args.adminPosition, 100),
          officialEmail: args.officialEmail.trim().toLowerCase(),
          phone: args.phone ? sanitizeString(args.phone, 30) : undefined,
          studentCount: args.studentCount,
          teacherCount: args.teacherCount,
          totalStaffCount: args.totalStaffCount,
          staffRoleCategories: args.staffRoleCategories,
          educationLevels: args.educationLevels,
          institutionAddress: args.institutionAddress ? sanitizeString(args.institutionAddress, 300) : undefined,
          curriculum: args.curriculum ? sanitizeString(args.curriculum, 150) : undefined,
          schoolContactEmail: args.schoolContactEmail ? args.schoolContactEmail.trim().toLowerCase() : undefined,
          schoolGoals: args.schoolGoals ? sanitizeString(args.schoolGoals, 1000) : undefined,
          institutionalChallenge: args.institutionalChallenge ? sanitizeString(args.institutionalChallenge, 1000) : undefined,
          foundingPartnerInterest: args.foundingPartnerInterest,
          referralCode: args.referralCode ? sanitizeString(args.referralCode, 80) : undefined,
          reasonForJoining: args.reasonForJoining ? sanitizeString(args.reasonForJoining, 500) : undefined,
          description: args.description ? sanitizeString(args.description, 1000) : undefined,
          logoUrl: args.logoUrl,
          preferredSlug: args.preferredSlug ? sanitizeString(args.preferredSlug, 100) : undefined,
          agreedToTerms: true,
          consentToContact: true,
          status: "submitted",
          updatedAt: now,
        })
      : await ctx.db.insert("foundingApplications", {
          userId,
          schoolName: sanitizeString(args.schoolName, 200),
          institutionType: sanitizeString(args.institutionType, 100),
          country: sanitizeString(args.country, 100),
          city: sanitizeString(args.city, 100),
          website: args.website ? sanitizeString(args.website, 200) : undefined,
          adminFullName: sanitizeString(args.adminFullName, 100),
          adminPosition: sanitizeString(args.adminPosition, 100),
          officialEmail: args.officialEmail.trim().toLowerCase(),
          phone: args.phone ? sanitizeString(args.phone, 30) : undefined,
          studentCount: args.studentCount,
          teacherCount: args.teacherCount,
          totalStaffCount: args.totalStaffCount,
          staffRoleCategories: args.staffRoleCategories,
          educationLevels: args.educationLevels,
          institutionAddress: args.institutionAddress ? sanitizeString(args.institutionAddress, 300) : undefined,
          curriculum: args.curriculum ? sanitizeString(args.curriculum, 150) : undefined,
          schoolContactEmail: args.schoolContactEmail ? args.schoolContactEmail.trim().toLowerCase() : undefined,
          schoolGoals: args.schoolGoals ? sanitizeString(args.schoolGoals, 1000) : undefined,
          institutionalChallenge: args.institutionalChallenge ? sanitizeString(args.institutionalChallenge, 1000) : undefined,
          foundingPartnerInterest: args.foundingPartnerInterest,
          referralCode: args.referralCode ? sanitizeString(args.referralCode, 80) : undefined,
          reasonForJoining: args.reasonForJoining ? sanitizeString(args.reasonForJoining, 500) : undefined,
          description: args.description ? sanitizeString(args.description, 1000) : undefined,
          logoUrl: args.logoUrl,
          preferredSlug: args.preferredSlug ? sanitizeString(args.preferredSlug, 100) : undefined,
          agreedToTerms: true,
          consentToContact: true,
          status: "submitted",
          createdAt: now,
          updatedAt: now,
        });

    return { ok: true, applicationId: existing ? existing._id : applicationId };
  },
});

/** Authenticated user: check their own application status. */
export const myApplication = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const app = await ctx.db
      .query("foundingApplications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!app) return null;

    const payment = await ctx.db
      .query("foundingPayments")
      .withIndex("by_application", (q) => q.eq("applicationId", app._id))
      .first();

    return {
      _id: app._id,
      schoolName: app.schoolName,
      institutionType: app.institutionType,
      country: app.country,
      city: app.city,
      website: app.website,
      adminFullName: app.adminFullName,
      adminPosition: app.adminPosition,
      officialEmail: app.officialEmail,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
      paymentStatus: payment?.status ?? null,
      paymentMethod: payment?.paymentMethod ?? null,
      paymentAmount: payment?.amount ?? null,
      schoolProfileId: app.schoolProfileId,
    };
  },
});

/* ======================================================================
   Founding School Payment
   ====================================================================== */

/** Create a short-lived upload URL for the applicant's receipt image. */
export const generateReceiptUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Authenticated user: submit payment receipt for their application. */
export const submitPayment = mutation({
  args: {
    applicationId: v.id("foundingApplications"),
    paymentMethod: v.union(
      v.literal("jazzcash"),
      v.literal("easypaisa"),
      v.literal("bank_transfer"),
      v.literal("raast"),
    ),
    senderName: v.string(),
    senderAccount: v.optional(v.string()),
    senderPhone: v.optional(v.string()),
    amount: v.number(),
    transactionId: v.string(),
    paymentDate: v.number(),
    receiptStorageId: v.optional(v.id("_storage")),
    receiptUrl: v.optional(v.string()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireUser(ctx);

    const app = await ctx.db.get(args.applicationId);
    if (!app) throw new Error("Application not found.");

    if (app.userId !== userId) throw new Error("This is not your application.");
    if (app.status === "approved" || app.status === "rejected" || app.status === "suspended") {
      throw new Error("This application cannot receive payments.");
    }

    // Check for duplicate transaction ID
    const existingTx = await ctx.db
      .query("foundingPayments")
      .withIndex("by_transaction", (q) => q.eq("transactionId", args.transactionId.trim()))
      .first();
    if (existingTx) {
      throw new Error("This transaction ID has already been submitted.");
    }

    if (args.amount < 5000) {
      throw new Error("Minimum reservation payment is PKR 5,000.");
    }

    await ctx.db.insert("foundingPayments", {
      applicationId: args.applicationId,
      userId,
      paymentMethod: args.paymentMethod,
      senderName: sanitizeString(args.senderName, 100),
      senderAccount: args.senderAccount ? sanitizeString(args.senderAccount, 50) : undefined,
      senderPhone: args.senderPhone ? sanitizeString(args.senderPhone, 30) : undefined,
      amount: args.amount,
      currency: "PKR",
      transactionId: args.transactionId.trim(),
      paymentDate: args.paymentDate,
      receiptStorageId: args.receiptStorageId,
      receiptUrl: args.receiptUrl,
      note: args.note ? sanitizeString(args.note, 500) : undefined,
      status: "submitted",
      createdAt: Date.now(),
    });

    // Update application status
    await ctx.db.patch(args.applicationId, {
      status: "payment_pending",
      updatedAt: Date.now(),
    });

    return { ok: true };
  },
});

/* ======================================================================
   Platform Admin — Application & Payment Review
   ====================================================================== */

/** Platform admin: list all payments submitted for review. */
export const adminListPayments = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);
    const payments = await ctx.db.query("foundingPayments").collect();
    payments.sort((a, b) => b.createdAt - a.createdAt);

    return Promise.all(
      payments.map(async (p) => {
        const app = await ctx.db.get(p.applicationId);
        const user = await ctx.db.get(p.userId);
        const receiptUrl = p.receiptStorageId
          ? (await ctx.storage.getUrl(p.receiptStorageId)) || p.receiptUrl
          : p.receiptUrl;
        return {
          _id: p._id,
          applicationId: p.applicationId,
          schoolName: app?.schoolName || "Unknown School",
          applicantName: app?.adminFullName || user?.name || "Unknown Applicant",
          applicantEmail: app?.officialEmail || user?.email || "",
          amount: p.amount,
          currency: p.currency || "PKR",
          paymentMethod: p.paymentMethod,
          transactionId: p.transactionId,
          payerName: p.senderName || app?.adminFullName || "Unknown Payer",
          senderPhone: p.senderPhone || p.senderAccount,
          receiptUrl,
          receiptStorageId: p.receiptStorageId,
          status: p.status,
          reviewNotes: p.reviewNotes,
          submissionTime: p.createdAt,
          reviewedAt: p.reviewedAt,
        };
      }),
    );
  },
});

/** Platform admin: list all founding applications. */
export const adminListApplications = query({
  args: {
    status: v.optional(v.string()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);

    let apps = await ctx.db.query("foundingApplications").collect();

    if (args.status && args.status !== "all") {
      apps = apps.filter((a) => a.status === args.status);
    }

    if (args.search?.trim()) {
      const q = args.search.trim().toLowerCase();
      apps = apps.filter(
        (a) =>
          a.schoolName.toLowerCase().includes(q) ||
          a.officialEmail.toLowerCase().includes(q) ||
          a.country.toLowerCase().includes(q) ||
          a.city.toLowerCase().includes(q),
      );
    }

    apps.sort((a, b) => b.createdAt - a.createdAt);

    const enriched = await Promise.all(
      apps.map(async (app) => {
        const payment = await ctx.db
          .query("foundingPayments")
          .withIndex("by_application", (q) => q.eq("applicationId", app._id))
          .first();
        const user = await ctx.db.get(app.userId);
        return {
          _id: app._id,
          schoolName: app.schoolName,
          institutionType: app.institutionType,
          country: app.country,
          city: app.city,
          website: app.website,
          adminFullName: app.adminFullName,
          adminPosition: app.adminPosition,
          officialEmail: app.officialEmail,
          phone: app.phone,
          institutionAddress: app.institutionAddress,
          curriculum: app.curriculum,
          studentCount: app.studentCount,
          teacherCount: app.teacherCount,
          totalStaffCount: app.totalStaffCount,
          staffRoleCategories: app.staffRoleCategories,
          schoolContactEmail: app.schoolContactEmail,
          schoolGoals: app.schoolGoals,
          institutionalChallenge: app.institutionalChallenge,
          foundingPartnerInterest: app.foundingPartnerInterest,
          referralCode: app.referralCode,
          educationLevels: app.educationLevels,
          reasonForJoining: app.reasonForJoining,
          description: app.description,
          status: app.status,
          createdAt: app.createdAt,
          updatedAt: app.updatedAt,
          reviewNotes: app.reviewNotes,
          userName: user?.name,
          userEmail: user?.email,
          paymentStatus: payment?.status ?? null,
          paymentMethod: payment?.paymentMethod ?? null,
          paymentAmount: payment?.amount ?? null,
          paymentTransactionId: payment?.transactionId ?? null,
          paymentSubmittedAt: payment?.createdAt ?? null,
        };
      }),
    );

    return enriched;
  },
});

/** Platform admin: update application status. */
export const adminUpdateApplication = mutation({
  args: {
    applicationId: v.id("foundingApplications"),
    status: v.union(
      v.literal("under_review"),
      v.literal("additional_info_required"),
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("suspended"),
    ),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);

    const app = await ctx.db.get(args.applicationId);
    if (!app) throw new Error("Application not found.");

    if (args.status === "approved") {
      const approvedPayment = await ctx.db
        .query("foundingPayments")
        .withIndex("by_application", (q) => q.eq("applicationId", app._id))
        .filter((q) => q.eq(q.field("status"), "approved"))
        .first();
      if (!approvedPayment) {
        throw new Error("Approve a verified PKR 5,000 payment before approving this school.");
      }
    }

    const now = Date.now();

    // If approved, create the school profile
    let schoolProfileId = app.schoolProfileId;
    if (args.status === "approved" && !schoolProfileId) {
      // Generate slug
      const baseSlug = app.preferredSlug
        || app.schoolName.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      let slug = baseSlug || "school";
      let suffix = 0;
      while (true) {
        const existing = await ctx.db
          .query("schoolProfiles")
          .withIndex("by_slug", (q) => q.eq("slug", slug))
          .first();
        if (!existing) break;
        suffix += 1;
        slug = `${baseSlug}-${suffix}`;
      }

      schoolProfileId = await ctx.db.insert("schoolProfiles", {
        name: app.schoolName,
        slug,
        country: app.country,
        city: app.city,
        type: app.institutionType,
        adminUserId: app.userId,
        publicProfile: true,
        profileApprovalStatus: "approved",
        createdAt: now,
      });

      // Create network profile
      const referralCode = `FP-${slug.slice(0, 8).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      await ctx.db.insert("schoolNetworkProfile", {
        schoolId: schoolProfileId,
        description: app.description || "",
        website: app.website,
        memberSince: now,
        challengesCompleted: 0,
        challengesWon: 0,
        totalChallengePoints: 0,
        participatingStudents: 0,
        showActiveChallenges: false,
        referralCode,
        createdAt: now,
        updatedAt: now,
      });

      // Create admin membership
      await ctx.db.insert("schoolMemberships", {
        schoolId: schoolProfileId,
        userId: app.userId,
        role: "admin",
        status: "active",
        joinedAt: now,
      });

      // Update user
      await ctx.db.patch(app.userId, {
        schoolSlug: slug,
        schoolName: app.schoolName,
        onboardingRole: "school_admin",
      });
    }

    await ctx.db.patch(args.applicationId, {
      status: args.status,
      schoolProfileId,
      reviewNotes: args.notes ? sanitizeString(args.notes, 500) : app.reviewNotes,
      updatedAt: now,
    });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: `founding_application_${args.status}`,
      targetSchoolId: schoolProfileId,
      details: `Application for "${app.schoolName}": ${args.status}`,
      createdAt: now,
    });

    return { ok: true, schoolProfileId };
  },
});

/** Platform admin: approve or reject a payment. */
export const adminReviewPayment = mutation({
  args: {
    paymentId: v.id("foundingPayments"),
    status: v.union(
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("resubmission_required"),
    ),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);

    const payment = await ctx.db.get(args.paymentId);
    if (!payment) throw new Error("Payment not found.");

    const now = Date.now();
    await ctx.db.patch(args.paymentId, {
      status: args.status === "resubmission_required" ? "rejected" : args.status,
      reviewedBy: userId,
      reviewedAt: now,
      reviewNotes: args.notes ? sanitizeString(args.notes, 500) : undefined,
    });

    // Update application status
    const app = await ctx.db.get(payment.applicationId);
    if (app) {
      const appStatus =
        args.status === "approved"
          ? "under_review"
          : args.status === "resubmission_required"
            ? "additional_info_required"
            : "payment_pending";
      await ctx.db.patch(payment.applicationId, {
        status: appStatus,
        updatedAt: now,
      });
    }

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: `payment_${args.status}`,
      targetSchoolId: app?.schoolProfileId,
      details: `Payment ${payment.transactionId}: ${args.status}`,
      createdAt: now,
    });

    // If payment approved, create Campus Partner commission entry
    if (args.status === "approved" && app) {
      ctx.scheduler.runAfter(0, internal.campusPartners.createCommissionEntry, {
        schoolApplicationId: payment.applicationId,
        schoolPaymentId: payment._id,
        schoolName: app.schoolName,
        paymentAmount: payment.amount,
      });
    }

    return { ok: true };
  },
});

/* ======================================================================
   Partner Portal — Authenticated school admin access
   ====================================================================== */

/** Partner portal: overview stats for the authenticated school admin. */
export const partnerOverview = query({
  args: { schoolId: v.id("schoolProfiles") },
  handler: async (ctx, args) => {
    try {
      await requireSchoolAdminMembership(ctx, args.schoolId);
    } catch {
      return null;
    }

    const school = await ctx.db.get(args.schoolId);
    if (!school) throw new Error("School not found.");

    const profile = await ctx.db
      .query("schoolNetworkProfile")
      .withIndex("by_school", (q) => q.eq("schoolId", args.schoolId))
      .first();

    const app = await ctx.db
      .query("foundingApplications")
      .withIndex("by_user", (q) => q.eq("userId", school.adminUserId!))
      .first();

    const payment = app
      ? await ctx.db
          .query("foundingPayments")
          .withIndex("by_application", (q) => q.eq("applicationId", app._id))
          .first()
      : null;

    // Challenge stats
    const asChallenger = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_challenger", (q) => q.eq("challengerSchoolId", args.schoolId))
      .collect();
    const asOpponent = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_opponent", (q) => q.eq("opponentSchoolId", args.schoolId))
      .collect();
    const all = [...asChallenger, ...asOpponent];

    const now = Date.now();
    const active = all.filter((c) => c.status === "active");
    const invitations = all.filter((c) => c.status === "sent" && c.opponentSchoolId === args.schoolId);
    const completed = all.filter((c) => c.status === "completed");

    // Referral stats
    const referralEvents = profile
      ? await ctx.db
          .query("schoolReferralEvents")
          .withIndex("by_referral", (q) => q.eq("referralCode", profile.referralCode))
          .collect()
      : [];

    // Members
    const members = await ctx.db
      .query("schoolMemberships")
      .withIndex("by_school", (q) => q.eq("schoolId", args.schoolId))
      .collect();
    const activeMembers = members.filter((m) => m.status === "active");

    // Countdown to November 2026
    const launchDate = new Date("2026-11-01").getTime();
    const daysUntilLaunch = Math.max(0, Math.ceil((launchDate - now) / (24 * 60 * 60 * 1000)));

    return {
      schoolName: school.name,
      slug: school.slug,
      publicProfile: school.publicProfile,
      profileApprovalStatus: school.profileApprovalStatus,
      applicationStatus: app?.status ?? null,
      paymentStatus: payment?.status ?? null,
      paymentMethod: payment?.paymentMethod ?? null,
      paymentAmount: payment?.amount ?? null,
      paymentTransactionId: payment?.transactionId ? `****${payment.transactionId.slice(-4)}` : null,
      paymentDate: payment?.paymentDate ?? null,
      daysUntilLaunch,
      activeChallenges: active.length,
      pendingInvitations: invitations.length,
      challengesCompleted: completed.length,
      totalChallengePoints: profile?.totalChallengePoints ?? 0,
      referralCode: profile?.referralCode ?? null,
      referralVisits: referralEvents.filter((e) => e.kind === "visit").length,
      referralApplications: referralEvents.filter((e) => e.kind === "application").length,
      referralQualified: referralEvents.filter((e) => e.kind === "qualified").length,
      members: activeMembers.length,
      description: profile?.description ?? null,
      website: profile?.website ?? null,
    };
  },
});

/** Partner portal: list challenges for the school. */
export const partnerChallenges = query({
  args: { schoolId: v.id("schoolProfiles") },
  handler: async (ctx, args) => {
    try {
      await requireSchoolAdminMembership(ctx, args.schoolId);
    } catch {
      return null;
    }

    const asChallenger = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_challenger", (q) => q.eq("challengerSchoolId", args.schoolId))
      .collect();
    const asOpponent = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_opponent", (q) => q.eq("opponentSchoolId", args.schoolId))
      .collect();
    const all = [...asChallenger, ...asOpponent];

    const enriched = await Promise.all(
      all.map(async (c) => {
        const challenger = await ctx.db.get(c.challengerSchoolId);
        const opponent = await ctx.db.get(c.opponentSchoolId);
        return {
          _id: c._id,
          title: c.title,
          status: c.status,
          result: c.result,
          startAt: c.startAt,
          endAt: c.endAt,
          challengerSchoolName: challenger?.name ?? "Unknown",
          opponentSchoolName: opponent?.name ?? "Unknown",
          challengerScore: c.challengerScore,
          opponentScore: c.opponentScore,
          isChallenger: c.challengerSchoolId === args.schoolId,
        };
      }),
    );

    enriched.sort((a, b) => b.startAt - a.startAt);
    return enriched;
  },
});

/** Partner portal: referral stats. */
export const partnerReferrals = query({
  args: { schoolId: v.id("schoolProfiles") },
  handler: async (ctx, args) => {
    try {
      await requireSchoolAdminMembership(ctx, args.schoolId);
    } catch {
      return null;
    }

    const profile = await ctx.db
      .query("schoolNetworkProfile")
      .withIndex("by_school", (q) => q.eq("schoolId", args.schoolId))
      .first();
    if (!profile) return { code: null, visits: 0, applications: 0, qualified: 0 };

    const events = await ctx.db
      .query("schoolReferralEvents")
      .withIndex("by_referral", (q) => q.eq("referralCode", profile.referralCode))
      .collect();

    return {
      code: profile.referralCode,
      referralUrl: `https://zorbi.site/founding-schools?ref=${profile.referralCode}`,
      visits: events.filter((e) => e.kind === "visit").length,
      applications: events.filter((e) => e.kind === "application").length,
      qualified: events.filter((e) => e.kind === "qualified").length,
    };
  },
});

/* ======================================================================
   Public — Browse founding schools
   ====================================================================== */

/** Public: list approved founding schools with public profiles. */
export const listFoundingSchools = query({
  args: {
    search: v.optional(v.string()),
    country: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Get all schools with a network profile
    const profiles = await ctx.db.query("schoolNetworkProfile").collect();
    const results = await Promise.all(
      profiles.map(async (p) => {
        const school = await ctx.db.get(p.schoolId);
        if (!school || !school.publicProfile) return null;
        if (school.profileApprovalStatus !== "approved") return null;
        return {
          _id: school._id,
          slug: school.slug,
          name: school.name,
          country: school.country,
          city: school.city,
          description: school.publicBlurb || p.description,
          challengesCompleted: p.challengesCompleted,
          challengesWon: p.challengesWon,
          totalChallengePoints: p.totalChallengePoints,
          participatingStudents: p.participatingStudents,
          memberSince: p.memberSince,
          logoUrl: p.logoUrl,
          website: p.website,
        };
      }),
    );

    let filtered = results.filter(Boolean) as NonNullable<(typeof results)[number]>[];

    if (args.search?.trim()) {
      const q = args.search.trim().toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.country.toLowerCase().includes(q) ||
          s.city?.toLowerCase().includes(q),
      );
    }

    if (args.country && args.country !== "all") {
      filtered = filtered.filter((s) => s.country === args.country);
    }

    filtered.sort((a, b) => b.totalChallengePoints - a.totalChallengePoints);
    return filtered;
  },
});
