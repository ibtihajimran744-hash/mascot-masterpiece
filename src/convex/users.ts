import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { query, mutation, QueryCtx } from "./_generated/server";
import { requirePlatformAdmin } from "./lib/auth";

/**
 * Get the current signed in user. Returns null if the user is not signed in.
 * Usage: const signedInUser = await ctx.runQuery(api.authHelpers.currentUser);
 * THIS FUNCTION IS READ-ONLY. DO NOT MODIFY.
 */
export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);

    if (user === null) {
      return null;
    }

    return user;
  },
});

/**
 * Use this function internally to get the current user data. Remember to handle the null user case.
 * @param ctx
 * @returns
 */
export const getCurrentUser = async (ctx: QueryCtx) => {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    return null;
  }
  return await ctx.db.get(userId);
};

/**
 * Platform-admin view of registered accounts.
 *
 * Only non-sensitive profile fields are returned. Auth accounts, sessions,
 * OTPs and other credentials are never exposed to the browser.
 */
export const adminListUsers = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);

    const search = args.search?.trim().toLowerCase().slice(0, 100) ?? "";
    const users = await ctx.db.query("users").collect();

    return users
      // Anonymous guest rows are useful internally but are not signups.
      .filter((user) => user.isAnonymous !== true)
      .filter((user) => {
        if (!search) return true;
        return [
          user.name,
          user.email,
          user.role,
          user.onboardingRole,
          user.schoolName,
          user.institutionName,
          user.city,
          user.country,
          user.className,
          user.educationLevel,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 250)
      .map((user) => ({
        _id: user._id,
        name: user.name ?? null,
        email: user.email ?? null,
        role: user.role ?? null,
        onboardingRole: user.onboardingRole ?? null,
        school: user.schoolName || user.institutionName || user.pendingSchoolName || null,
        country: user.country ?? null,
        city: user.city ?? null,
        location: [user.city, user.country].filter(Boolean).join(", ") || null,
        classOrLevel: user.className || user.classOrYear || user.educationLevel || null,
        educationLevel: user.educationLevel ?? null,
        onboardingCompleted: user.onboardingCompleted === true,
        verificationStatus:
          user.verificationStatus ?? (user.onboardingCompleted ? "verified" : "pending"),
        createdAt: user._creationTime,
        // Safe profile answers for admin details review
        subjects: user.subjects || user.subjectsTaught || [],
        primaryGoal: user.primaryGoal ?? null,
        learningGoals: user.learningGoals ?? [],
        biggestChallenge:
          user.biggestChallenge || user.institutionalChallenge || user.biggestConcern || null,
        childName: user.childName ?? null,
        childSchool: user.childSchool ?? null,
        institutionType: user.institutionType ?? null,
        teachingRole: user.teachingRole || user.institutionRole || null,
        studentCount:
          user.studentCount || user.studentsTaughtCount || user.studentsSupportedCount || null,
        counsellingArea: user.counsellingArea ?? null,
        referralCode: user.referralCode || user.referredBy || null,
      }));
  },
});

/** Platform admin mutation to update a user's verification status */
export const adminVerifyUser = mutation({
  args: {
    userId: v.id("users"),
    status: v.union(v.literal("verified"), v.literal("rejected"), v.literal("pending")),
  },
  handler: async (ctx, args) => {
    const admin = await requirePlatformAdmin(ctx);
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");

    await ctx.db.patch(args.userId, {
      verificationStatus: args.status,
      verifiedAt: args.status === "verified" ? Date.now() : undefined,
      verifiedBy: args.status === "verified" ? admin.userId : undefined,
    });

    return { success: true };
  },
});

/**
 * Platform Admin — Complete system overview stats for Admin portal dashboard.
 */
export const adminOverview = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);

    const users = (await ctx.db.query("users").collect()).filter(
      (u) => u.isAnonymous !== true,
    );
    const waitlist = await ctx.db.query("waitlist").collect();
    const applications = await ctx.db.query("foundingApplications").collect();
    const payments = await ctx.db.query("foundingPayments").collect();
    const schools = await ctx.db.query("schoolProfiles").collect();
    const referralEvents = await ctx.db.query("referralEvents").collect();

    const pendingVerifications =
      users.filter(
        (u) =>
          u.verificationStatus === "pending" ||
          (!u.verificationStatus && u.onboardingCompleted),
      ).length + waitlist.filter((w) => !w.verified).length;

    const verifiedUsers =
      users.filter((u) => u.verificationStatus === "verified").length +
      waitlist.filter((w) => w.verified).length;

    const pendingPayments = payments.filter(
      (p) => p.status === "submitted" || p.status === "pending",
    ).length;

    const approvedSchools = schools.length;

    const affiliateConversions = referralEvents.filter(
      (e) => e.kind === "conversion" || e.kind === "signup",
    ).length;

    // Recent activity
    const recentActivity = [
      ...users.map((u) => ({
        id: u._id,
        type: "user_registered" as const,
        title: `Registered: ${u.name || u.email || "New account"}`,
        subtitle: `${(u.onboardingRole || u.role || "User").replace(/_/g, " ")} · ${[u.city, u.country].filter(Boolean).join(", ") || "Location not set"}`,
        timestamp: u._creationTime,
      })),
      ...waitlist.map((w) => ({
        id: w._id,
        type: "waitlist_entry" as const,
        title: `Waitlist: ${w.firstName || w.email}`,
        subtitle: `${(w.role || "Applicant").replace(/_/g, " ")} · ${w.city || w.institutionName || "Waitlist"}`,
        timestamp: w.createdAt,
      })),
      ...applications.map((a) => ({
        id: a._id,
        type: "school_application" as const,
        title: `School: ${a.schoolName}`,
        subtitle: `${a.adminFullName} (${a.institutionType}) · ${a.status}`,
        timestamp: a.createdAt,
      })),
      ...payments.map((p) => ({
        id: p._id,
        type: "payment_submitted" as const,
        title: `Payment: ${p.currency || "PKR"} ${p.amount.toLocaleString()}`,
        subtitle: `${p.paymentMethod.toUpperCase()} · Tx: ${p.transactionId}`,
        timestamp: p.createdAt,
      })),
    ]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 15);

    return {
      registeredUsers: users.length,
      waitlistEntries: waitlist.length,
      pendingVerifications,
      verifiedUsers,
      schoolApplications: applications.length,
      pendingPayments,
      approvedSchools,
      affiliateConversions,
      recentActivity,
    };
  },
});
