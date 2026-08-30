import { v } from "convex/values";
import { query, mutation, internalMutation, action } from "./_generated/server";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  requireUser,
  requirePlatformAdmin,
  requireSchoolAdmin,
  requireSchoolAdminMembership,
  sanitizeString,
  validateSlug,
  awardXp,
} from "./lib/auth";


/* ======================================================================
   Notification Delivery — Idempotent server-side tracking
   ====================================================================== */

async function recordNotificationDelivery(
  ctx: any,
  eventType: string,
  recipientEmail: string,
  idempotencyKey: string,
): Promise<Id<"schoolNotificationDelivery"> | null> {
  // Check idempotency: skip if already recorded
  const existing = await ctx.db
    .query("schoolNotificationDelivery")
    .withIndex("by_idempotency", (q: any) => q.eq("idempotencyKey", idempotencyKey))
    .first();
  if (existing) return null;

  const recordId = await ctx.db.insert("schoolNotificationDelivery", {
    eventType,
    recipientEmail,
    idempotencyKey,
    status: "pending",
    attempts: 0,
    createdAt: Date.now(),
  });
  return recordId;
}

async function markNotificationSent(
  ctx: any,
  recordId: Id<"schoolNotificationDelivery">,
  providerMessageId: string,
) {
  await ctx.db.patch(recordId, {
    status: "sent",
    providerMessageId,
    attempts: 1,
    sentAt: Date.now(),
  });
}

async function markNotificationFailed(
  ctx: any,
  recordId: Id<"schoolNotificationDelivery">,
  error: string,
) {
  await ctx.db.patch(recordId, {
    status: "failed",
    lastError: error.slice(0, 500),
    attempts: 1,
  });
}

/* ======================================================================
   School Network Profile
   ====================================================================== */

/** Public: list verified schools with public profiles enabled. */
export const listPublicSchools = query({
  args: {
    search: v.optional(v.string()),
    country: v.optional(v.string()),
    city: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const schools = await ctx.db.query("schoolProfiles").collect();
    const publicSchools = schools.filter((s) => s.publicProfile);

    const profiles = await Promise.all(
      publicSchools.map(async (school) => {
        const profile = await ctx.db
          .query("schoolNetworkProfile")
          .withIndex("by_school", (q) => q.eq("schoolId", school._id))
          .first();
        return { school, profile };
      }),
    );

    let results = profiles.filter(Boolean) as Array<{
      school: (typeof profiles)[0]["school"];
      profile: NonNullable<(typeof profiles)[0]["profile"]>;
    }>;

    // Filter by search
    if (args.search?.trim()) {
      const q = args.search.trim().toLowerCase();
      results = results.filter(
        (r) =>
          r.school.name.toLowerCase().includes(q) ||
          r.school.city?.toLowerCase().includes(q) ||
          r.school.country.toLowerCase().includes(q),
      );
    }

    // Filter by country
    if (args.country && args.country !== "all") {
      results = results.filter((r) => r.school.country === args.country);
    }

    // Filter by city
    if (args.city && args.city !== "all") {
      results = results.filter((r) => r.school.city === args.city);
    }

    // Sort by challenge points descending
    results.sort((a, b) => b.profile.totalChallengePoints - a.profile.totalChallengePoints);

    return results.map((r) => ({
      _id: r.school._id,
      slug: r.school.slug,
      name: r.school.name,
      country: r.school.country,
      city: r.school.city,
      board: r.school.board,
      type: r.school.type,
      description: r.school.publicBlurb,
      logoUrl: r.profile.logoUrl,
      challengesCompleted: r.profile.challengesCompleted,
      challengesWon: r.profile.challengesWon,
      totalChallengePoints: r.profile.totalChallengePoints,
      participatingStudents: r.profile.participatingStudents,
      memberSince: r.profile.memberSince,
      showActiveChallenges: r.profile.showActiveChallenges,
    }));
  },
});

/** Public: get a single school profile by slug. */
export const getPublicSchoolProfile = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const school = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();

    if (!school || !school.publicProfile) return null;

    const profile = await ctx.db
      .query("schoolNetworkProfile")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .first();

    if (!profile) return null;

    // Get achievements
    const achievements = await ctx.db
      .query("schoolAchievements")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();

    // Get active/public challenges count
    const challenges = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_challenger", (q) => q.eq("challengerSchoolId", school._id))
      .collect();
    const challengesAsOpponent = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_opponent", (q) => q.eq("opponentSchoolId", school._id))
      .collect();
    const allChallenges = [...challenges, ...challengesAsOpponent];

    const activeChallenge = allChallenges.find(
      (c) => c.status === "active" && profile.showActiveChallenges,
    );

    return {
      _id: school._id,
      slug: school.slug,
      name: school.name,
      country: school.country,
      city: school.city,
      board: school.board,
      type: school.type,
      description: profile.description || school.publicBlurb,
      logoUrl: profile.logoUrl,
      website: profile.website,
      memberSince: profile.memberSince,
      challengesCompleted: profile.challengesCompleted,
      challengesWon: profile.challengesWon,
      totalChallengePoints: profile.totalChallengePoints,
      participatingStudents: profile.participatingStudents,
      achievements: achievements.map((a) => ({
        label: a.label,
        description: a.description,
        earnedAt: a.earnedAt,
      })),
      activeChallenge: activeChallenge
        ? {
            _id: activeChallenge._id,
            title: activeChallenge.title,
            challengerScore: activeChallenge.challengerScore,
            opponentScore: activeChallenge.opponentScore,
            startAt: activeChallenge.startAt,
            endAt: activeChallenge.endAt,
            status: activeChallenge.status,
          }
        : null,
      recentResults: allChallenges
        .filter((c) => c.status === "completed")
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
        .slice(0, 5)
        .map((c) => ({
          _id: c._id,
          title: c.title,
          result: c.result,
          challengerScore: c.challengerScore,
          opponentScore: c.opponentScore,
          completedAt: c.completedAt,
        })),
    };
  },
});

/** School admin: initialize or update their network profile. */
export const upsertSchoolProfile = mutation({
  args: {
    description: v.optional(v.string()),
    logoUrl: v.optional(v.string()),
    website: v.optional(v.string()),
    showActiveChallenges: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { userId, school } = await requireSchoolAdmin(ctx);

    const existing = await ctx.db
      .query("schoolNetworkProfile")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .first();

    const now = Date.now();

    if (existing) {
      await ctx.db.patch(existing._id, {
        ...(args.description !== undefined && { description: sanitizeString(args.description, 500) }),
        ...(args.logoUrl !== undefined && { logoUrl: args.logoUrl }),
        ...(args.website !== undefined && { website: sanitizeString(args.website, 200) }),
        ...(args.showActiveChallenges !== undefined && { showActiveChallenges: args.showActiveChallenges }),
        updatedAt: now,
      });
    } else {
      // Generate a unique referral code
      const referralCode = `ZS-${school.slug.slice(0, 8).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      await ctx.db.insert("schoolNetworkProfile", {
        schoolId: school._id,
        description: args.description ? sanitizeString(args.description, 500) : undefined,
        logoUrl: args.logoUrl,
        website: args.website ? sanitizeString(args.website, 200) : undefined,
        memberSince: now,
        challengesCompleted: 0,
        challengesWon: 0,
        totalChallengePoints: 0,
        participatingStudents: 0,
        showActiveChallenges: args.showActiveChallenges ?? true,
        referralCode,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Audit log
    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: "profile_updated",
      targetSchoolId: school._id,
      createdAt: now,
    });

    return { ok: true };
  },
});

/** School admin: update slug for their school's public profile. */
export const updateSchoolSlug = mutation({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const { userId, school } = await requireSchoolAdmin(ctx);
    const slug = args.slug.trim().toLowerCase();

    if (!validateSlug(slug)) {
      throw new Error("Invalid slug. Use lowercase letters, numbers, and hyphens only.");
    }

    // Check reserved routes
    const reserved = ["admin", "login", "auth", "app", "dashboard", "schools", "blog", "pricing", "about", "contact", "features", "tutors", "leaderboards", "competitions"];
    if (reserved.includes(slug)) {
      throw new Error("This slug is reserved.");
    }

    // Check uniqueness
    const existing = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (existing && existing._id !== school._id) {
      throw new Error("This slug is already taken.");
    }

    await ctx.db.patch(school._id, { slug });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: "slug_changed",
      targetSchoolId: school._id,
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

/** School admin: enable or disable public profile. */
export const setPublicProfile = mutation({
  args: { enabled: v.boolean() },
  handler: async (ctx, args) => {
    const { userId, school } = await requireSchoolAdmin(ctx);

    await ctx.db.patch(school._id, { publicProfile: args.enabled });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: args.enabled ? "public_profile_enabled" : "public_profile_disabled",
      targetSchoolId: school._id,
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

/* ======================================================================
   School Challenges
   ====================================================================== */

/** School admin: create and send a challenge to another school. */
export const createChallenge = mutation({
  args: {
    opponentSchoolId: v.id("schoolProfiles"),
    title: v.string(),
    description: v.optional(v.string()),
    startAt: v.number(),
    endAt: v.number(),
    eligibleSubjects: v.optional(v.array(v.string())),
    eligibleGrades: v.optional(v.array(v.string())),
    visibility: v.union(v.literal("public"), v.literal("private")),
  },
  handler: async (ctx, args) => {
    const { userId, school } = await requireSchoolAdmin(ctx);

    // Validate opponent
    if (args.opponentSchoolId === school._id) {
      throw new Error("You cannot challenge your own school.");
    }
    const opponent = await ctx.db.get(args.opponentSchoolId);
    if (!opponent) throw new Error("Opponent school not found.");
    if (!opponent.publicProfile) {
      throw new Error("Only schools with public profiles can be challenged.");
    }

    // Validate dates
    const now = Date.now();
    if (args.startAt <= now) throw new Error("Start time must be in the future.");
    if (args.endAt <= args.startAt) throw new Error("End time must be after start time.");
    if (args.endAt - args.startAt < 3600000) throw new Error("Challenge must be at least 1 hour long.");
    if (args.endAt - args.startAt > 30 * 24 * 60 * 60 * 1000) {
      throw new Error("Challenge cannot exceed 30 days.");
    }

    // Prevent duplicate active invitations
    const existing = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_challenger", (q) => q.eq("challengerSchoolId", school._id))
      .filter((q) =>
        q.and(
          q.eq(q.field("opponentSchoolId"), args.opponentSchoolId),
          q.or(q.eq(q.field("status"), "sent"), q.eq(q.field("status"), "draft")),
        ),
      )
      .first();
    if (existing) {
      throw new Error("You already have a pending challenge to this school.");
    }

    const title = sanitizeString(args.title, 120);

    const challengeId = await ctx.db.insert("schoolChallenges", {
      challengerSchoolId: school._id,
      opponentSchoolId: args.opponentSchoolId,
      title,
      description: args.description ? sanitizeString(args.description, 500) : undefined,
      startAt: args.startAt,
      endAt: args.endAt,
      eligibleSubjects: args.eligibleSubjects,
      eligibleGrades: args.eligibleGrades,
      visibility: args.visibility,
      scoringMode: "verified_xp",
      status: "sent",
      challengerScore: 0,
      opponentScore: 0,
      challengerParticipantCount: 0,
      opponentParticipantCount: 0,
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: "challenge_sent",
      targetSchoolId: school._id,
      details: JSON.stringify({ challengeId, opponentId: args.opponentSchoolId }),
      createdAt: now,
    });

    // Schedule notification email (best-effort)
    try {
      const adminUser = await ctx.db.get(opponent.adminUserId!);
      if (adminUser?.email) {
        await ctx.scheduler.runAfter(0, api.schoolNetwork._sendChallengeNotification, {
          toEmail: adminUser.email,
          toSchoolName: opponent.name,
          fromSchoolName: school.name,
          challengeTitle: title,
          challengeId,
        });
      }
    } catch {
      // Email failure must not block challenge creation
    }

    return { challengeId };
  },
});

/** Internal action: send challenge notification email. */
export const _sendChallengeNotification = action({
  args: {
    toEmail: v.string(),
    toSchoolName: v.string(),
    fromSchoolName: v.string(),
    challengeTitle: v.string(),
    challengeId: v.string(),
  },
  handler: async (_ctx, args) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return;

    const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8f8f8;font-family:system-ui,-apple-system,sans-serif;">
<div style="max-width:560px;margin:40px auto;background:#fff;border-radius:12px;border:1px solid #e5e5e5;overflow:hidden;">
<div style="padding:32px 32px 24px;text-align:center;">
<img src="https://zorbi.site/icon-512.png" alt="Zorbi" width="48" height="48" style="border-radius:10px;">
<h1 style="margin:16px 0 8px;font-size:20px;font-weight:700;color:#1a1a1a;">School Challenge Invitation</h1>
<p style="margin:0;font-size:14px;color:#666;line-height:1.6;">
<strong>${args.fromSchoolName}</strong> has challenged <strong>${args.toSchoolName}</strong> to an academic challenge.
</p>
<p style="margin:16px 0 0;font-size:14px;color:#1a1a1a;font-weight:600;">${args.challengeTitle}</p>
<p style="margin:24px 0;font-size:14px;color:#666;">Log in to your school dashboard to accept or decline this challenge.</p>
<div style="text-align:center;margin:24px 0;">
<a href="https://zorbi.site/school/admin" style="display:inline-block;padding:12px 28px;background:#6c3aef;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">View Challenge</a>
</div></div>
<div style="padding:16px 32px;background:#fafafa;border-top:1px solid #eee;font-size:12px;color:#999;text-align:center;">
You received this because your school is on Zorbi. <a href="https://zorbi.site" style="color:#666;">Visit Zorbi</a>
</div></div></body></html>`;

    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Zorbi <notifications@mail.zorbi.site>",
        to: [args.toEmail],
        subject: `New challenge from ${args.fromSchoolName}`,
        html,
        reply_to: "support@zorbi.site",
      }),
    });
  },
});

/** Opponent school admin: accept a challenge. */
export const acceptChallenge = mutation({
  args: { challengeId: v.id("schoolChallenges") },
  handler: async (ctx, args) => {
    const { userId, school } = await requireSchoolAdmin(ctx);
    const challenge = await ctx.db.get(args.challengeId);
    if (!challenge) throw new Error("Challenge not found.");
    if (challenge.opponentSchoolId !== school._id) {
      throw new Error("This challenge was not sent to your school.");
    }
    if (challenge.status !== "sent") {
      throw new Error("This challenge cannot be accepted.");
    }

    const now = Date.now();
    const newStatus = challenge.startAt <= now ? "active" : "scheduled";

    await ctx.db.patch(args.challengeId, {
      status: newStatus,
      acceptedBy: userId,
      updatedAt: now,
    });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: "challenge_accepted",
      targetSchoolId: school._id,
      details: JSON.stringify({ challengeId: args.challengeId }),
      createdAt: now,
    });

    // Notify challenger
    try {
      const challengerSchool = await ctx.db.get(challenge.challengerSchoolId);
      const challengerAdmin = challengerSchool?.adminUserId
        ? await ctx.db.get(challengerSchool.adminUserId)
        : null;
      if (challengerAdmin?.email) {
        await ctx.scheduler.runAfter(0, api.schoolNetwork._sendChallengeNotification, {
          toEmail: challengerAdmin.email,
          toSchoolName: challengerSchool!.name,
          fromSchoolName: school.name,
          challengeTitle: `${school.name} accepted: ${challenge.title}`,
          challengeId: args.challengeId,
        });
      }
    } catch {
      // Best-effort
    }

    return { ok: true, status: newStatus };
  },
});

/** Opponent school admin: decline a challenge. */
export const declineChallenge = mutation({
  args: { challengeId: v.id("schoolChallenges") },
  handler: async (ctx, args) => {
    const { userId, school } = await requireSchoolAdmin(ctx);
    const challenge = await ctx.db.get(args.challengeId);
    if (!challenge) throw new Error("Challenge not found.");
    if (challenge.opponentSchoolId !== school._id) {
      throw new Error("This challenge was not sent to your school.");
    }
    if (challenge.status !== "sent") {
      throw new Error("This challenge cannot be declined.");
    }

    await ctx.db.patch(args.challengeId, {
      status: "declined",
      updatedAt: Date.now(),
    });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: "challenge_declined",
      targetSchoolId: school._id,
      details: JSON.stringify({ challengeId: args.challengeId }),
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

/** School admin: cancel a scheduled (not yet active) challenge they created. */
export const cancelChallenge = mutation({
  args: { challengeId: v.id("schoolChallenges") },
  handler: async (ctx, args) => {
    const { userId, school } = await requireSchoolAdmin(ctx);
    const challenge = await ctx.db.get(args.challengeId);
    if (!challenge) throw new Error("Challenge not found.");
    if (challenge.challengerSchoolId !== school._id) {
      throw new Error("Only the challenger can cancel.");
    }
    if (!["draft", "sent", "scheduled"].includes(challenge.status)) {
      throw new Error("This challenge cannot be cancelled.");
    }

    await ctx.db.patch(args.challengeId, {
      status: "cancelled",
      updatedAt: Date.now(),
    });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: "challenge_cancelled",
      targetSchoolId: school._id,
      details: JSON.stringify({ challengeId: args.challengeId }),
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

/** Query: list challenges for a school (authenticated school admin). */
export const listSchoolChallenges = query({
  args: {
    schoolId: v.id("schoolProfiles"),
    tab: v.union(
      v.literal("active"),
      v.literal("invitations"),
      v.literal("upcoming"),
      v.literal("completed"),
      v.literal("drafts"),
    ),
  },
  handler: async (ctx, args) => {
    const { userId, membership } = await requireSchoolAdminMembership(ctx, args.schoolId);

    // Fetch all challenges involving this school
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

    const filtered = all.filter((c) => {
      switch (args.tab) {
        case "active":
          return c.status === "active" || (c.status === "scheduled" && c.startAt <= now);
        case "invitations":
          return c.status === "sent" && c.opponentSchoolId === args.schoolId;
        case "upcoming":
          return c.status === "scheduled" && c.startAt > now;
        case "completed":
          return c.status === "completed";
        case "drafts":
          return c.status === "draft" && c.createdBy === userId;
        default:
          return false;
      }
    });

    // Resolve school names
    const enriched = await Promise.all(
      filtered.map(async (c) => {
        const challenger = await ctx.db.get(c.challengerSchoolId);
        const opponent = await ctx.db.get(c.opponentSchoolId);
        const timeRemaining = c.status === "active" ? Math.max(0, c.endAt - now) : null;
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
          challengerParticipantCount: c.challengerParticipantCount,
          opponentParticipantCount: c.opponentParticipantCount,
          visibility: c.visibility,
          timeRemaining,
        };
      }),
    );

    // Sort by most recent activity
    enriched.sort((a, b) => b.startAt - a.startAt);

    return enriched;
  },
});

/** Query: get challenge detail. */
export const getChallengeDetail = query({
  args: { challengeId: v.id("schoolChallenges") },
  handler: async (ctx, args) => {
    const { userId } = await requireUser(ctx);
    const challenge = await ctx.db.get(args.challengeId);
    if (!challenge) throw new Error("Challenge not found.");

    // Authorization: must be admin of either school
    const challengerAdmin = challenge.challengerSchoolId
      ? await ctx.db
          .query("schoolMemberships")
          .withIndex("by_school_user", (q) =>
            q.eq("schoolId", challenge.challengerSchoolId).eq("userId", userId),
          )
          .first()
      : null;
    const opponentAdmin = challenge.opponentSchoolId
      ? await ctx.db
          .query("schoolMemberships")
          .withIndex("by_school_user", (q) =>
            q.eq("schoolId", challenge.opponentSchoolId).eq("userId", userId),
          )
          .first()
      : null;

    const isChallengerAdmin = challengerAdmin?.role === "admin" && challengerAdmin.status === "active";
    const isOpponentAdmin = opponentAdmin?.role === "admin" && opponentAdmin.status === "active";

    // Platform admins can also view
    const user = await ctx.db.get(userId);
    const isPlatformAdmin = user?.role === "platform_admin" || user?.role === "admin";

    if (!isChallengerAdmin && !isOpponentAdmin && !isPlatformAdmin) {
      throw new Error("Authorization denied.");
    }

    const challengerSchool = await ctx.db.get(challenge.challengerSchoolId);
    const opponentSchool = await ctx.db.get(challenge.opponentSchoolId);

    // Get score entries for breakdown
    const challengerScores = await ctx.db
      .query("challengeScores")
      .withIndex("by_challenge_school", (q) =>
        q.eq("challengeId", args.challengeId).eq("schoolId", challenge.challengerSchoolId),
      )
      .collect();
    const opponentScores = await ctx.db
      .query("challengeScores")
      .withIndex("by_challenge_school", (q) =>
        q.eq("challengeId", args.challengeId).eq("schoolId", challenge.opponentSchoolId),
      )
      .collect();

    return {
      ...challenge,
      challengerSchoolName: challengerSchool?.name ?? "Unknown",
      opponentSchoolName: opponentSchool?.name ?? "Unknown",
      challengerScores: challengerScores.length,
      opponentScores: opponentScores.length,
      challengerBreakdown: {
        quiz: challengerScores.filter((s) => s.sourceType === "quiz").reduce((sum, s) => sum + s.points, 0),
        competition: challengerScores.filter((s) => s.sourceType === "competition").reduce((sum, s) => sum + s.points, 0),
        teacherQuiz: challengerScores.filter((s) => s.sourceType === "teacher_quiz").reduce((sum, s) => sum + s.points, 0),
      },
      opponentBreakdown: {
        quiz: opponentScores.filter((s) => s.sourceType === "quiz").reduce((sum, s) => sum + s.points, 0),
        competition: opponentScores.filter((s) => s.sourceType === "competition").reduce((sum, s) => sum + s.points, 0),
        teacherQuiz: opponentScores.filter((s) => s.sourceType === "teacher_quiz").reduce((sum, s) => sum + s.points, 0),
      },
    };
  },
});

/** Query: school overview stats for the dashboard. */
export const schoolOverview = query({
  args: { schoolId: v.id("schoolProfiles") },
  handler: async (ctx, args) => {
    const { userId } = await (await import("./lib/auth")).requireSchoolAdminMembership(ctx, args.schoolId);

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
    const upcoming = all.filter((c) => c.status === "scheduled");
    const invitations = all.filter((c) => c.status === "sent" && c.opponentSchoolId === args.schoolId);
    const completed = all.filter((c) => c.status === "completed");

    const wins = completed.filter(
      (c) =>
        (c.challengerSchoolId === args.schoolId && c.result === "challenger_won") ||
        (c.opponentSchoolId === args.schoolId && c.result === "opponent_won"),
    ).length;
    const losses = completed.filter(
      (c) =>
        (c.challengerSchoolId === args.schoolId && c.result === "opponent_won") ||
        (c.opponentSchoolId === args.schoolId && c.result === "challenger_won"),
    ).length;
    const ties = completed.filter((c) => c.result === "draw").length;

    // Count participating students
    const scoreEntries = await Promise.all(
      all.filter((c) => c.status === "active" || c.status === "completed").map(async (c) => {
        return ctx.db
          .query("challengeScores")
          .withIndex("by_challenge_school", (q) =>
            q.eq("challengeId", c._id).eq("schoolId", args.schoolId),
          )
          .collect();
      }),
    );
    const uniqueStudents = new Set(
      scoreEntries.flat().map((s) => s.studentUserId),
    );

    const profile = await ctx.db
      .query("schoolNetworkProfile")
      .withIndex("by_school", (q) => q.eq("schoolId", args.schoolId))
      .first();

    return {
      activeChallenge: active[0] ?? null,
      upcomingChallenge: upcoming[0] ?? null,
      pendingInvitations: invitations.length,
      challengesCompleted: completed.length,
      wins,
      losses,
      ties,
      totalChallengePoints: profile?.totalChallengePoints ?? 0,
      participatingStudents: uniqueStudents.size,
      publicProfileEnabled: (await ctx.db.get(args.schoolId))?.publicProfile ?? false,
      referralCode: profile?.referralCode ?? null,
    };
  },
});

/* ======================================================================
   Challenge Scoring — Server-only, idempotent
   ====================================================================== */

/**
 * INTERNAL mutation: record a verified academic activity toward active school challenges.
 * This function is server-only (underscore prefix). The browser cannot call it directly.
 * It must only be called from other verified server mutations (quiz submission, competition, etc.).
 *
 * SECURITY:
 *  - The caller must have already verified the activity is legitimate
 *    (e.g., quiz submission completed, competition result verified)
 *  - points are derived from the VERIFIED XP transaction, never from client input
 *  - schoolId is resolved from the student's school membership, not from client
 *  - Idempotent: same sourceType+sourceId cannot count twice
 */
export const _recordChallengeScore = internalMutation({
  args: {
    schoolId: v.id("schoolProfiles"),
    studentUserId: v.id("users"),
    sourceType: v.string(), // "quiz" | "competition" | "teacher_quiz"
    sourceId: v.string(), // quiz attempt id, competition participant id, etc.
    verifiedPoints: v.number(), // must be derived from XP ledger, not client input
  },
  handler: async (ctx, args) => {
    // Validate the student belongs to this school via membership
    const membership = await ctx.db
      .query("schoolMemberships")
      .withIndex("by_school_user", (q) =>
        q.eq("schoolId", args.schoolId).eq("userId", args.studentUserId),
      )
      .first();
    if (!membership || membership.status !== "active" || membership.role !== "student") {
      return { totalAwarded: 0 }; // Student not in this school
    }

    // Validate the points come from a real XP transaction (source of truth)
    const xpTx = await ctx.db
      .query("xpTransactions")
      .withIndex("by_source", (q) =>
        q.eq("sourceType", args.sourceType).eq("sourceId", args.sourceId),
      )
      .first();
    if (!xpTx || xpTx.userId !== args.studentUserId || xpTx.amount <= 0) {
      return { totalAwarded: 0 }; // No verified XP for this source
    }
    // Use the verified amount, not the client-supplied value
    const points = xpTx.amount;

    // Find active challenges involving this school
    const asChallenger = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_challenger", (q) => q.eq("challengerSchoolId", args.schoolId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();
    const asOpponent = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_opponent", (q) => q.eq("opponentSchoolId", args.schoolId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    const activeChallenges = [...asChallenger, ...asOpponent];
    const now = Date.now();

    let totalAwarded = 0;

    for (const challenge of activeChallenges) {
      // Must be within challenge window (server time)
      if (now < challenge.startAt || now > challenge.endAt) continue;

      // Check eligibility: subjects/grades
      if (challenge.eligibleSubjects && challenge.eligibleSubjects.length > 0 && membership.classId) {
        const klass = await ctx.db.get(membership.classId);
        // For now, all verified academic activities from eligible students count
      }

      // Idempotency: check for existing entry with same source
      const existing = await ctx.db
        .query("challengeScores")
        .withIndex("by_source", (q) =>
          q.eq("sourceType", args.sourceType).eq("sourceId", args.sourceId),
        )
        .first();
      if (existing) continue; // Already counted

      // Record score entry with verified points
      await ctx.db.insert("challengeScores", {
        challengeId: challenge._id,
        schoolId: args.schoolId,
        studentUserId: args.studentUserId,
        sourceType: args.sourceType,
        sourceId: args.sourceId,
        points,
        createdAt: now,
      });

      // Update challenge aggregate score
      const isChallenger = challenge.challengerSchoolId === args.schoolId;
      if (isChallenger) {
        await ctx.db.patch(challenge._id, {
          challengerScore: challenge.challengerScore + points,
          updatedAt: now,
        });
      } else {
        await ctx.db.patch(challenge._id, {
          opponentScore: challenge.opponentScore + points,
          updatedAt: now,
        });
      }

      totalAwarded += points;
    }

    return { totalAwarded };
  },
});

/* ======================================================================
   School Achievements — Server-awarded, idempotent
   ====================================================================== */

/** Internal: check and award school achievements after state changes. */
export const _checkAndAwardAchievements = mutation({
  args: { schoolId: v.id("schoolProfiles") },
  handler: async (ctx, args) => {
    const now = Date.now();
    const profile = await ctx.db
      .query("schoolNetworkProfile")
      .withIndex("by_school", (q) => q.eq("schoolId", args.schoolId))
      .first();
    if (!profile) return;

    const existingAchievements = await ctx.db
      .query("schoolAchievements")
      .withIndex("by_school", (q) => q.eq("schoolId", args.schoolId))
      .collect();
    const existingKeys = new Set(existingAchievements.map((a) => a.key));

    const toAward: Array<{ key: string; label: string; description: string }> = [];

    // Founding School — every verified school with a network profile
    if (!existingKeys.has("founding_school")) {
      toAward.push({
        key: "founding_school",
        label: "Founding School",
        description: "One of the first schools to join the Zorbi School Network",
      });
    }

    // First Challenge Completed
    if (profile.challengesCompleted >= 1 && !existingKeys.has("first_challenge_completed")) {
      toAward.push({
        key: "first_challenge_completed",
        label: "First Challenge Completed",
        description: "Completed a school challenge",
      });
    }

    // Five Challenges Completed
    if (profile.challengesCompleted >= 5 && !existingKeys.has("five_challenges_completed")) {
      toAward.push({
        key: "five_challenges_completed",
        label: "Five Challenges Completed",
        description: "Completed five school challenges",
      });
    }

    // First Challenge Win
    if (profile.challengesWon >= 1 && !existingKeys.has("first_challenge_win")) {
      toAward.push({
        key: "first_challenge_win",
        label: "First Challenge Win",
        description: "Won a school challenge",
      });
    }

    // High Participation (10+ students)
    if (profile.participatingStudents >= 10 && !existingKeys.has("high_participation")) {
      toAward.push({
        key: "high_participation",
        label: "High Participation",
        description: "10 or more students contributed to school challenges",
      });
    }

    // Cross-Border Challenge — check if they've challenged a school in a different country
    const allChallenges = [
      ...(await ctx.db.query("schoolChallenges").withIndex("by_challenger", (q) => q.eq("challengerSchoolId", args.schoolId)).collect()),
      ...(await ctx.db.query("schoolChallenges").withIndex("by_opponent", (q) => q.eq("opponentSchoolId", args.schoolId)).collect()),
    ];
    const school = await ctx.db.get(args.schoolId);
    if (school && !existingKeys.has("cross_border_challenge")) {
      for (const c of allChallenges) {
        const otherId = c.challengerSchoolId === args.schoolId ? c.opponentSchoolId : c.challengerSchoolId;
        const other = await ctx.db.get(otherId);
        if (other && other.country !== school.country) {
          toAward.push({
            key: "cross_border_challenge",
            label: "Cross-Border Challenge",
            description: "Completed a challenge with a school in another country",
          });
          break;
        }
      }
    }

    for (const achievement of toAward) {
      await ctx.db.insert("schoolAchievements", {
        schoolId: args.schoolId,
        key: achievement.key,
        label: achievement.label,
        description: achievement.description,
        earnedAt: now,
      });
    }

    return { awarded: toAward.length };
  },
});

/* ======================================================================
   School Referrals
   ====================================================================== */

/** Public: record a referral visit. */
export const recordReferralVisit = mutation({
  args: { referralCode: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.insert("schoolReferralEvents", {
      referralCode: args.referralCode,
      kind: "visit",
      createdAt: Date.now(),
    });
    return { ok: true };
  },
});

/** Query: school admin referral stats. */
export const getReferralStats = query({
  args: { schoolId: v.id("schoolProfiles") },
  handler: async (ctx, args) => {
    const { userId } = await (await import("./lib/auth")).requireSchoolAdminMembership(ctx, args.schoolId);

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
      visits: events.filter((e) => e.kind === "visit").length,
      applications: events.filter((e) => e.kind === "application").length,
      qualified: events.filter((e) => e.kind === "qualified").length,
    };
  },
});

/* ======================================================================
   Bring Zorbi Leads
   ====================================================================== */

/** Public: submit a Bring Zorbi lead. Rate-limited. */
export const submitLead = mutation({
  args: {
    name: v.string(),
    role: v.string(),
    schoolName: v.string(),
    city: v.string(),
    country: v.string(),
    email: v.string(),
    message: v.optional(v.string()),
    consentToContact: v.boolean(),
  },
  handler: async (ctx, args) => {
    if (!args.consentToContact) {
      throw new Error("Consent to be contacted is required.");
    }

    const email = args.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please enter a valid email address.");
    }

    // Rate limit: max 3 leads per email per hour
    const oneHourAgo = Date.now() - 3600000;
    const recentLeads = await ctx.db
      .query("zorbiLeads")
      .withIndex("by_email", (q) => q.eq("email", email))
      .collect();
    const recentCount = recentLeads.filter((l) => l.createdAt > oneHourAgo).length;
    if (recentCount >= 3) {
      throw new Error("Too many submissions. Please try again later.");
    }

    await ctx.db.insert("zorbiLeads", {
      name: sanitizeString(args.name, 100),
      role: sanitizeString(args.role, 50),
      schoolName: sanitizeString(args.schoolName, 200),
      city: sanitizeString(args.city, 100),
      country: sanitizeString(args.country, 100),
      email,
      message: args.message ? sanitizeString(args.message, 500) : undefined,
      consentToContact: true,
      status: "new",
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

/* ======================================================================
   Platform Admin — School Network Management
   ====================================================================== */

/** Platform admin: list all school network profiles with stats. */
export const adminListSchools = query({
  args: {
    status: v.optional(v.string()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);

    const schools = await ctx.db.query("schoolProfiles").collect();

    const enriched = await Promise.all(
      schools.map(async (school) => {
        const profile = await ctx.db
          .query("schoolNetworkProfile")
          .withIndex("by_school", (q) => q.eq("schoolId", school._id))
          .first();
        return { school, profile };
      }),
    );

    let results = enriched;

    if (args.search?.trim()) {
      const q = args.search.trim().toLowerCase();
      results = results.filter(
        (r) =>
          r.school.name.toLowerCase().includes(q) ||
          r.school.country.toLowerCase().includes(q),
      );
    }

    return results.map((r) => ({
      _id: r.school._id,
      slug: r.school.slug,
      name: r.school.name,
      country: r.school.country,
      city: r.school.city,
      publicProfile: r.school.publicProfile,
      hasNetworkProfile: !!r.profile,
      challengesCompleted: r.profile?.challengesCompleted ?? 0,
      challengesWon: r.profile?.challengesWon ?? 0,
      totalChallengePoints: r.profile?.totalChallengePoints ?? 0,
      referralCode: r.profile?.referralCode,
    }));
  },
});

/** Platform admin: list Bring Zorbi leads. */
export const adminListLeads = query({
  args: { status: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);

    let leads = await ctx.db.query("zorbiLeads").collect();

    if (args.status && args.status !== "all") {
      leads = leads.filter((l) => l.status === args.status);
    }

    leads.sort((a, b) => b.createdAt - a.createdAt);

    return leads.slice(0, 200).map((l) => ({
      _id: l._id,
      name: l.name,
      role: l.role,
      schoolName: l.schoolName,
      city: l.city,
      country: l.country,
      email: l.email,
      message: l.message,
      status: l.status,
      createdAt: l.createdAt,
    }));
  },
});

/** Platform admin: update lead status. */
export const adminUpdateLeadStatus = mutation({
  args: {
    leadId: v.id("zorbiLeads"),
    status: v.union(
      v.literal("new"),
      v.literal("reviewed"),
      v.literal("contacted"),
      v.literal("converted"),
    ),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);
    await ctx.db.patch(args.leadId, { status: args.status });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: "lead_status_changed",
      details: JSON.stringify({ leadId: args.leadId, status: args.status }),
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

/** Platform admin: list all challenges for review. */
export const adminListChallenges = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);

    const challenges = await ctx.db.query("schoolChallenges").collect();

    const enriched = await Promise.all(
      challenges.map(async (c) => {
        const challenger = await ctx.db.get(c.challengerSchoolId);
        const opponent = await ctx.db.get(c.opponentSchoolId);
        return {
          _id: c._id,
          title: c.title,
          status: c.status,
          result: c.result,
          challengerSchoolName: challenger?.name ?? "Unknown",
          opponentSchoolName: opponent?.name ?? "Unknown",
          challengerScore: c.challengerScore,
          opponentScore: c.opponentScore,
          startAt: c.startAt,
          endAt: c.endAt,
          createdAt: c.createdAt,
        };
      }),
    );

    enriched.sort((a, b) => b.createdAt - a.createdAt);
    return enriched;
  },
});

/** Platform admin: list audit trail. */
export const adminAuditLog = query({
  args: { targetSchoolId: v.optional(v.id("schoolProfiles")) },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);

    let logs;
    if (args.targetSchoolId) {
      logs = await ctx.db
        .query("schoolAuditLog")
        .withIndex("by_target", (q) => q.eq("targetSchoolId", args.targetSchoolId))
        .collect();
    } else {
      logs = await ctx.db.query("schoolAuditLog").collect();
    }

    logs.sort((a, b) => b.createdAt - a.createdAt);
    return logs.slice(0, 200);
  },
});


/* ======================================================================
   Notification Retry & Platform Admin View
   ====================================================================== */

/** Platform admin: list notification delivery records. */
export const listNotificationDeliveries = query({
  args: {
    status: v.optional(v.union(v.literal("pending"), v.literal("sent"), v.literal("failed"))),
  },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);
    let records = await ctx.db.query("schoolNotificationDelivery").collect();
    if (args.status) {
      records = records.filter((r) => r.status === args.status);
    }
    records.sort((a, b) => b.createdAt - a.createdAt);
    return records.slice(0, 100);
  },
});

/** Platform admin: retry a failed notification delivery. */
export const retryNotificationDelivery = mutation({
  args: { recordId: v.id("schoolNotificationDelivery") },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);
    const record = await ctx.db.get(args.recordId);
    if (!record) throw new Error("Record not found.");
    if (record.status === "sent") throw new Error("Already sent.");
    if (record.attempts >= 3) throw new Error("Max retries reached.");

    await ctx.db.patch(args.recordId, {
      status: "pending",
      attempts: record.attempts + 1,
    });

    return { ok: true, eventType: record.eventType, recipient: record.recipientEmail };
  },
});

/** Platform admin: add internal note to a lead. */
export const updateLeadNotes = mutation({
  args: {
    leadId: v.id("zorbiLeads"),
    notes: v.string(),
  },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);
    // Notes are stored in message field as internal notes for now
    await ctx.db.patch(args.leadId, {
      message: sanitizeString(args.notes, 1000),
    });
    return { ok: true };
  },
});

/* ======================================================================
   Utility: migrate school profile (initialize from existing school data)
   ====================================================================== */

/** Platform admin or school admin: initialize network profile for existing schools. */
export const initializeNetworkProfile = mutation({
  args: { schoolId: v.id("schoolProfiles") },
  handler: async (ctx, args) => {
    const { userId, user } = await requireUser(ctx);

    // Platform admins or the school's own admin can initialize
    const isAdmin = user.role === "platform_admin" || user.role === "admin";
    if (!isAdmin) {
      const school = await ctx.db.get(args.schoolId);
      if (!school || school.adminUserId !== userId) {
        throw new Error("Authorization denied.");
      }
    }

    const existing = await ctx.db
      .query("schoolNetworkProfile")
      .withIndex("by_school", (q) => q.eq("schoolId", args.schoolId))
      .first();
    if (existing) return { ok: true, alreadyInitialized: true };

    const school = await ctx.db.get(args.schoolId);
    if (!school) throw new Error("School not found.");

    const referralCode = `ZS-${school.slug.slice(0, 8).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    await ctx.db.insert("schoolNetworkProfile", {
      schoolId: args.schoolId,
      memberSince: school.createdAt,
      challengesCompleted: 0,
      challengesWon: 0,
      totalChallengePoints: 0,
      participatingStudents: 0,
      showActiveChallenges: true,
      referralCode,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { ok: true };
  },
});

/* ======================================================================
   Challenge Lifecycle — Automatic server-side transitions (cron)
   ====================================================================== */

/**
 * INTERNAL: Process challenge lifecycle transitions. Called by cron every 5 minutes.
 * Activates scheduled challenges and completes expired active challenges.
 * Fully idempotent — repeated runs do not duplicate state changes or notifications.
 */
export const _processChallengeLifecycle = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    let activated = 0;
    let completed = 0;

    // 1. Activate scheduled challenges whose startAt has passed
    const scheduled = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_status", (q) => q.eq("status", "scheduled"))
      .collect();

    for (const challenge of scheduled) {
      if (now >= challenge.startAt) {
        await ctx.db.patch(challenge._id, { status: "active", updatedAt: now });
        activated++;
      }
    }

    // 2. Complete active challenges whose endAt has passed
    const active = await ctx.db
      .query("schoolChallenges")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();

    for (const challenge of active) {
      if (now >= challenge.endAt) {
        let result: "challenger_won" | "opponent_won" | "draw" = "draw";
        if (challenge.challengerScore > challenge.opponentScore) {
          result = "challenger_won";
        } else if (challenge.opponentScore > challenge.challengerScore) {
          result = "opponent_won";
        }

        const challengerScores = await ctx.db
          .query("challengeScores")
          .withIndex("by_challenge_school", (q) =>
            q.eq("challengeId", challenge._id).eq("schoolId", challenge.challengerSchoolId),
          )
          .collect();
        const opponentScores = await ctx.db
          .query("challengeScores")
          .withIndex("by_challenge_school", (q) =>
            q.eq("challengeId", challenge._id).eq("schoolId", challenge.opponentSchoolId),
          )
          .collect();

        const challengerStudents = new Set(challengerScores.map((s) => s.studentUserId)).size;
        const opponentStudents = new Set(opponentScores.map((s) => s.studentUserId)).size;

        await ctx.db.patch(challenge._id, {
          status: "completed",
          result,
          challengerParticipantCount: challengerStudents,
          opponentParticipantCount: opponentStudents,
          completedAt: now,
          updatedAt: now,
        });

        // Update school network profiles
        for (const schoolId of [challenge.challengerSchoolId, challenge.opponentSchoolId]) {
          const profile = await ctx.db
            .query("schoolNetworkProfile")
            .withIndex("by_school", (q) => q.eq("schoolId", schoolId))
            .first();
          if (profile) {
            const isChallenger = schoolId === challenge.challengerSchoolId;
            const won = (isChallenger && result === "challenger_won") || (!isChallenger && result === "opponent_won");
            await ctx.db.patch(profile._id, {
              challengesCompleted: profile.challengesCompleted + 1,
              challengesWon: profile.challengesWon + (won ? 1 : 0),
              totalChallengePoints: profile.totalChallengePoints + (isChallenger ? challenge.challengerScore : challenge.opponentScore),
              participatingStudents: Math.max(profile.participatingStudents, isChallenger ? challengerStudents : opponentStudents),
              updatedAt: now,
            });
          }
        }

        // Check achievements for both schools
        try {
          await ctx.runMutation(api.schoolNetwork._checkAndAwardAchievements, { schoolId: challenge.challengerSchoolId });
          await ctx.runMutation(api.schoolNetwork._checkAndAwardAchievements, { schoolId: challenge.opponentSchoolId });
        } catch { /* must not block completion */ }

        completed++;
      }
    }

    return { activated, completed };
  },
});

/* ======================================================================
   Pending School Submission & Verification
   ====================================================================== */

/**
 * School admin: submit their school name and website for platform admin verification.
 * This stores the data on the user record and optionally on a pending schools list.
 */
export const submitPendingSchool = mutation({
  args: {
    schoolName: v.string(),
    schoolWebsite: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, user } = await requireUser(ctx);
    const name = sanitizeString(args.schoolName, 200);
    if (name.length < 2) throw new Error("Please enter your school name.");
    const website = args.schoolWebsite ? sanitizeString(args.schoolWebsite, 200) : undefined;

    // Check if user already has a school profile
    const existingMembership = await ctx.db
      .query("schoolMemberships")
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    if (existingMembership) {
      // Already has a school — just update the pending fields
      await ctx.db.patch(userId, {
        pendingSchoolName: name,
        pendingSchoolWebsite: website,
      });
      return { ok: true, alreadyHasSchool: true };
    }

    // Generate a unique slug
    const baseSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    let slug = baseSlug;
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

    // Create school profile (pending approval)
    const schoolId = await ctx.db.insert("schoolProfiles", {
      name,
      slug,
      country: "", // will be filled during admin verification
      adminUserId: userId,
      publicProfile: false, // not public until approved
      profileApprovalStatus: "pending",
      createdAt: Date.now(),
    });

    // Create network profile
    const referralCode = `ZS-${slug.slice(0, 8).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    await ctx.db.insert("schoolNetworkProfile", {
      schoolId,
      description: "",
      website: website || undefined,
      memberSince: Date.now(),
      challengesCompleted: 0,
      challengesWon: 0,
      totalChallengePoints: 0,
      participatingStudents: 0,
      showActiveChallenges: true,
      referralCode,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Create admin membership
    await ctx.db.insert("schoolMemberships", {
      schoolId,
      userId,
      role: "admin",
      status: "active",
      joinedAt: Date.now(),
    });

    // Update user record
    await ctx.db.patch(userId, {
      schoolSlug: slug,
      schoolName: name,
      pendingSchoolName: name,
      pendingSchoolWebsite: website,
    });

    return { ok: true, schoolId, slug };
  },
});

/**
 * Platform admin: list all users who have submitted a pending school.
 */
export const listPendingSchools = query({
  args: {},
  handler: async (ctx) => {
    await requirePlatformAdmin(ctx);
    const pending = await ctx.db
      .query("schoolProfiles")
      .filter((q) => q.eq(q.field("profileApprovalStatus"), "pending"))
      .collect();
    return Promise.all(
      pending.map(async (school) => {
        const networkProfile = await ctx.db
          .query("schoolNetworkProfile")
          .withIndex("by_school", (q) => q.eq("schoolId", school._id))
          .first();
        const adminUser = school.adminUserId ? await ctx.db.get(school.adminUserId) : null;
        return {
          _id: school._id,
          schoolName: school.name,
          slug: school.slug,
          website: networkProfile?.website,
          submittedBy: adminUser ? { name: adminUser.name, email: adminUser.email } : null,
          createdAt: school.createdAt,
        };
      }),
    );
  },
});

/**
 * Platform admin: verify a pending school — approves the existing schoolProfiles
 * record, makes it public, and clears the pending fields on the admin user.
 */
export const verifySchool = mutation({
  args: {
    schoolId: v.id("schoolProfiles"),
  },
  handler: async (ctx, args) => {
    const { userId: adminId } = await requirePlatformAdmin(ctx);
    const school = await ctx.db.get(args.schoolId);
    if (!school) throw new Error("School not found.");

    // Approve the school profile
    await ctx.db.patch(args.schoolId, {
      publicProfile: true,
      profileApprovalStatus: "approved",
      profileApprovedAt: Date.now(),
    });

    // Clear pending fields on the admin user
    if (school.adminUserId) {
      await ctx.db.patch(school.adminUserId, {
        pendingSchoolName: undefined,
        pendingSchoolWebsite: undefined,
      });
    }

    // Audit log
    await ctx.db.insert("schoolAuditLog", {
      actorUserId: adminId,
      action: "school_verified",
      targetSchoolId: args.schoolId,
      details: `Verified school "${school.name}"`,
      createdAt: Date.now(),
    });

    return { ok: true, slug: school.slug };
  },
});

/* ======================================================================
   Platform Admin — Profile Approval Workflow
   ====================================================================== */

export const approveSchoolProfile = mutation({
  args: { schoolId: v.id("schoolProfiles"), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);
    await ctx.db.patch(args.schoolId, {
      publicProfile: true,
      profileApprovalStatus: "approved",
      profileApprovalReason: args.reason ? sanitizeString(args.reason, 500) : undefined,
      profileApprovedAt: Date.now(),
    });
    await ctx.db.insert("schoolAuditLog", { actorUserId: userId, action: "profile_approved", targetSchoolId: args.schoolId, details: args.reason || undefined, createdAt: Date.now() });
    return { ok: true };
  },
});

export const rejectSchoolProfile = mutation({
  args: { schoolId: v.id("schoolProfiles"), reason: v.string() },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);
    await ctx.db.patch(args.schoolId, { publicProfile: false, profileApprovalStatus: "rejected", profileApprovalReason: sanitizeString(args.reason, 500) });
    await ctx.db.insert("schoolAuditLog", { actorUserId: userId, action: "profile_rejected", targetSchoolId: args.schoolId, details: sanitizeString(args.reason, 500), createdAt: Date.now() });
    return { ok: true };
  },
});

export const suspendSchoolProfile = mutation({
  args: { schoolId: v.id("schoolProfiles"), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);
    await ctx.db.patch(args.schoolId, { publicProfile: false, profileApprovalStatus: "suspended", profileApprovalReason: args.reason ? sanitizeString(args.reason, 500) : undefined });
    await ctx.db.insert("schoolAuditLog", { actorUserId: userId, action: "profile_suspended", targetSchoolId: args.schoolId, createdAt: Date.now() });
    return { ok: true };
  },
});

export const restoreSchoolProfile = mutation({
  args: { schoolId: v.id("schoolProfiles") },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);
    await ctx.db.patch(args.schoolId, { publicProfile: true, profileApprovalStatus: "approved", profileApprovedAt: Date.now() });
    await ctx.db.insert("schoolAuditLog", { actorUserId: userId, action: "profile_restored", targetSchoolId: args.schoolId, createdAt: Date.now() });
    return { ok: true };
  },
});

export const requestProfileApproval = mutation({
  args: {},
  handler: async (ctx) => {
    const { userId, school } = await requireSchoolAdmin(ctx);
    await ctx.db.patch(school._id, { publicProfile: true, profileApprovalStatus: "pending", profileApprovalReason: undefined });
    await ctx.db.insert("schoolAuditLog", { actorUserId: userId, action: "profile_approval_requested", targetSchoolId: school._id, createdAt: Date.now() });
    return { ok: true };
  },
});

/* ======================================================================
   Membership-based school resolution
   ====================================================================== */

export const myAuthorizedSchools = query({
  args: {},
  handler: async (ctx) => {
    const { userId, user } = await requireUser(ctx);
    if (user.role === "platform_admin" || user.role === "admin") {
      const schools = await ctx.db.query("schoolProfiles").collect();
      return schools.map((s) => ({ _id: s._id, slug: s.slug, name: s.name, country: s.country, city: s.city, publicProfile: s.publicProfile, profileApprovalStatus: s.profileApprovalStatus }));
    }
    const memberships = await ctx.db.query("schoolMemberships").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    const adminMemberships = memberships.filter((m) => m.status === "active" && m.role === "admin");
    const schools = await Promise.all(adminMemberships.map((m) => ctx.db.get(m.schoolId)));
    return schools.filter(Boolean).map((s) => ({ _id: s!._id, slug: s!.slug, name: s!.name, country: s!.country, city: s!.city, publicProfile: s!.publicProfile, profileApprovalStatus: s!.profileApprovalStatus }));
  },
});

export const schoolAdminStats = query({
  args: { schoolId: v.id("schoolProfiles") },
  handler: async (ctx, args) => {
    await requireSchoolAdminMembership(ctx, args.schoolId);
    const school = await ctx.db.get(args.schoolId);
    if (!school) throw new Error("School not found.");
    const profile = await ctx.db.query("schoolNetworkProfile").withIndex("by_school", (q) => q.eq("schoolId", args.schoolId)).first();
    const members = await ctx.db.query("schoolMemberships").withIndex("by_school", (q) => q.eq("schoolId", args.schoolId)).collect();
    const active = members.filter((m) => m.status === "active");
    const classes = await ctx.db.query("classes").withIndex("by_school", (q) => q.eq("schoolId", args.schoolId)).collect();
    return {
      name: school.name, slug: school.slug, publicProfile: school.publicProfile,
      profileApprovalStatus: school.profileApprovalStatus ?? "pending",
      profileApprovalReason: school.profileApprovalReason,
      students: active.filter((m) => m.role === "student").length,
      teachers: active.filter((m) => m.role === "teacher").length,
      classes: classes.length,
      challengesCompleted: profile?.challengesCompleted ?? 0,
      challengesWon: profile?.challengesWon ?? 0,
      totalChallengePoints: profile?.totalChallengePoints ?? 0,
      referralCode: profile?.referralCode ?? null,
    };
  },
});

/**
 * Platform-admin-only: directly create and approve a school profile.
 */
export const createSchoolDirect = mutation({
  args: {
    name: v.string(),
    slug: v.string(),
    country: v.string(),
    city: v.optional(v.string()),
    website: v.optional(v.string()),
    description: v.optional(v.string()),
    assignAdminUserId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);

    const cleanSlug = args.slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!cleanSlug) throw new Error("Slug must contain at least one alphanumeric character.");
    if (cleanSlug.length > 80) throw new Error("Slug too long.");

    const existing = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_slug", (q) => q.eq("slug", cleanSlug))
      .first();
    if (existing) throw new Error(`Slug "${cleanSlug}" is already taken.`);

    const schoolId = await ctx.db.insert("schoolProfiles", {
      name: args.name.trim(),
      slug: cleanSlug,
      country: args.country.trim(),
      city: args.city?.trim() || undefined,
      adminUserId: args.assignAdminUserId,
      publicProfile: true,
      profileApprovalStatus: "approved",
      profileApprovedAt: Date.now(),
      createdAt: Date.now(),
    });

    const referralCode = `ZS-${cleanSlug.slice(0, 8).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    await ctx.db.insert("schoolNetworkProfile", {
      schoolId,
      description: args.description?.trim() || "",
      website: args.website?.trim() || undefined,
      memberSince: Date.now(),
      challengesCompleted: 0,
      challengesWon: 0,
      totalChallengePoints: 0,
      participatingStudents: 0,
      showActiveChallenges: true,
      referralCode,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    if (args.assignAdminUserId) {
      const targetUser = await ctx.db.get(args.assignAdminUserId);
      if (targetUser) {
        const existingMembership = await ctx.db
          .query("schoolMemberships")
          .filter((q) =>
            q.and(
              q.eq(q.field("userId"), args.assignAdminUserId!),
              q.eq(q.field("schoolId"), schoolId),
            ),
          )
          .first();

        if (!existingMembership) {
          await ctx.db.insert("schoolMemberships", {
            schoolId,
            userId: args.assignAdminUserId!,
            role: "admin",
            status: "active",
            joinedAt: Date.now(),
          });
        }

        await ctx.db.patch(args.assignAdminUserId!, {
          schoolSlug: cleanSlug,
          schoolName: args.name.trim(),
          pendingSchoolName: undefined,
          pendingSchoolWebsite: undefined,
        });
      }
    }

    return { ok: true, schoolId, slug: cleanSlug };
  },
});
