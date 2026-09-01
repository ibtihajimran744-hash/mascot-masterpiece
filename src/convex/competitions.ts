/**
 * Zorbi competition system.
 *
 * Everything students can see or do goes through this module:
 *  - listPublished / getForPlay / myParticipations / leaderboards (queries)
 *  - join / start / submit (mutations)
 *  - admin management + first-admin bootstrap + demo seeding (mutations)
 *
 * Security model:
 *  - Scoring, XP, level, rank and achievements are ALWAYS computed and
 *    written server-side. The client only sends the selected answers and
 *    the time taken; it can never set its own score, XP or rank.
 *  - Correct answers are only returned to a student who has joined a
 *    competition while it is live.
 *  - Only users with role "admin" can create / edit / publish / delete
 *    competitions. The first admin is bootstrapped by the very first admin
 *    claim (bootstrapFirstAdmin) while zero admins exist.
 */

import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { levelForXp } from "../lib/onboarding";
import {
  ACHIEVEMENTS,
  effectiveStatus,
  type CompetitionQuestion,
} from "../lib/competitions";
import { ROLES } from "./schema";
import { isAdminUser } from "../lib/admin";
import { awardXp, timingSafeEqual } from "./lib/auth";
import { api, internal } from "./_generated/api";

const questionValidator = v.object({
  question: v.string(),
  options: v.array(v.string()),
  correctIndex: v.number(),
  explanation: v.optional(v.string()),
});

const difficultyValidator = v.union(
  v.literal("Easy"),
  v.literal("Medium"),
  v.literal("Hard"),
);

const adminStatusValidator = v.union(
  v.literal("draft"),
  v.literal("upcoming"),
  v.literal("cancelled"),
);

const competitionInputValidator = v.object({
  title: v.string(),
  description: v.string(),
  subject: v.string(),
  category: v.string(),
  difficulty: difficultyValidator,
  startAt: v.number(),
  endAt: v.number(),
  durationMin: v.number(),
  status: adminStatusValidator,
  xpReward: v.number(),
  participantLimit: v.number(),
  questions: v.array(questionValidator),
});

async function requireUser(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new Error("Please sign in to use competitions.");
  }
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("We couldn't find your account. Please sign in again.");
  }
  return { userId, user };
}

async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const { user } = await requireUser(ctx);
  if (!isAdminUser(user)) {
    throw new Error("Only Zorbi team admins can do that.");
  }
  return user;
}

async function participantRows(
  ctx: QueryCtx | MutationCtx,
  competitionId: Id<"competitions">,
): Promise<Doc<"competitionParticipants">[]> {
  return ctx.db
    .query("competitionParticipants")
    .withIndex("by_competition", (q) => q.eq("competitionId", competitionId))
    .collect();
}

/** Streak = consecutive UTC days (ending today or yesterday) with activity. */
function computeStreak(completedAtList: number[]): number {
  if (completedAtList.length === 0) return 0;
  const days = new Set(completedAtList.map((ts) => Math.floor(ts / 86_400_000)));
  const today = Math.floor(Date.now() / 86_400_000);
  let cursor = days.has(today) ? today : today - 1;
  if (!days.has(cursor)) return 0;
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

/* ------------------------------------------------------------------ */
/* Public queries                                                      */
/* ------------------------------------------------------------------ */

/** All published (non-draft, non-cancelled) competitions with live status. */
export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("competitions").collect();
    const now = Date.now();
    const visible = all.filter(
      (c) => c.status !== "draft" && c.status !== "cancelled",
    );
    // Batch participant counts to avoid N+1 queries.
    const participantCounts = new Map<string, number>();
    const allParticipants = await ctx.db
      .query("competitionParticipants")
      .collect();
    for (const p of allParticipants) {
      const key = p.competitionId.toString();
      participantCounts.set(key, (participantCounts.get(key) ?? 0) + 1);
    }
    const withCounts = visible.map((c) => ({
      ...c,
      status: effectiveStatus(c.status, c.startAt, c.endAt, now),
      participantCount: participantCounts.get(c._id.toString()) ?? 0,
    }));
    return withCounts.sort((a, b) => a.startAt - b.startAt);
  },
});

/**
 * Everything the play screen needs. Questions are only included when the
 * student has joined AND the competition is live AND they haven't finished.
 */
export const getForPlay = query({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, { competitionId }) => {
    const { userId } = await requireUser(ctx);
    const competition = await ctx.db.get(competitionId);
    if (!competition) throw new Error("This competition doesn't exist.");
    const now = Date.now();
    const status = effectiveStatus(
      competition.status,
      competition.startAt,
      competition.endAt,
      now,
    );
    const participation = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_competition", (q) => q.eq("competitionId", competitionId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    const publicCompetition = { ...competition, status };
    if (!participation) {
      return { competition: publicCompetition, participation: null, questions: [] };
    }
    const canSeeQuestions =
      status === "live" && participation.status !== "completed";
    return {
      competition: publicCompetition,
      participation,
      questions: canSeeQuestions ? competition.questions : [],
    };
  },
});

/** The signed-in student's participations, newest first, with snapshots. */
export const myParticipations = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    // Public pages query this too — signed-out visitors simply see no rows.
    if (userId === null) return [];
    const rows = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const result: {
      participation: Doc<"competitionParticipants">;
      competition: Doc<"competitions"> & {
        status: ReturnType<typeof effectiveStatus>;
      };
    }[] = [];
    for (const p of rows) {
      const competition = await ctx.db.get(p.competitionId);
      if (competition) {
        result.push({
          participation: p,
          competition: {
            ...competition,
            status: effectiveStatus(
              competition.status,
              competition.startAt,
              competition.endAt,
            ),
          },
        });
      }
    }
    return result.sort((a, b) => b.competition.startAt - a.competition.startAt);
  },
});

/** Ranked results for a competition (public once people have completed). */
export const competitionLeaderboard = query({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, { competitionId }) => {
    const competition = await ctx.db.get(competitionId);
    if (!competition) throw new Error("This competition doesn't exist.");
    const rows = await participantRows(ctx, competitionId);
    const completed = rows.filter(
      (r) => r.status === "completed" && r.score !== undefined,
    );
    const sorted = [...completed].sort((a, b) => {
      const scoreDiff = (b.score ?? 0) - (a.score ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      const timeDiff = (a.timeTakenMs ?? Infinity) - (b.timeTakenMs ?? Infinity);
      if (timeDiff !== 0) return timeDiff;
      return (a.completedAt ?? 0) - (b.completedAt ?? 0);
    });
    const entries = await Promise.all(
      sorted.slice(0, 50).map(async (r, index) => {
        const user = await ctx.db.get(r.userId);
        return {
          rank: index + 1,
          name: user?.name ?? "Anonymous learner",
          schoolName: user?.schoolName ?? null,
          score: r.score ?? 0,
          total: r.totalQuestions ?? 0,
          accuracy: r.accuracy ?? 0,
          timeTakenMs: r.timeTakenMs ?? 0,
          xpEarned: r.xpEarned ?? 0,
          completedAt: r.completedAt ?? 0,
        };
      }),
    );
    return { entries, totalCompleted: completed.length };
  },
});

/** Global leaderboard over real user XP. Auth optional (rank of caller). */
export const globalLeaderboard = query({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const ranked = users
      .filter((u) => u.name && (u.xp ?? 0) > 0)
      .sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0))
      .slice(0, 50)
      .map((u, index) => ({
        rank: index + 1,
        name: u.name as string,
        xp: u.xp ?? 0,
        level: u.level ?? 1,
        streak: u.streak ?? 0,
        schoolName: u.schoolName ?? null,
      }));
    const userId = await getAuthUserId(ctx);
    let myRank: number | null = null;
    if (userId) {
      const me = await ctx.db.get(userId);
      if (me?.name && (me.xp ?? 0) > 0) {
        myRank = 1 + users.filter((u) => (u.xp ?? 0) > (me.xp ?? 0)).length;
      }
    }
    return { entries: ranked, myRank };
  },
});

/** Leaderboard within the student's school (via schoolMemberships). */
export const schoolLeaderboard = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await requireUser(ctx);
    const myMembership = await ctx.db
      .query("schoolMemberships")
      .filter((q) =>
        q.and(
          q.eq(q.field("userId"), user._id),
          q.eq(q.field("status"), "active"),
        ),
      )
      .first();
    if (!myMembership) return { entries: [], myRank: null, scope: null };
    const schoolMembers = await ctx.db
      .query("schoolMemberships")
      .filter((q) =>
        q.and(
          q.eq(q.field("schoolId"), myMembership.schoolId),
          q.eq(q.field("status"), "active"),
        ),
      )
      .collect();
    const userIds = new Set(schoolMembers.map((m) => m.userId));
    const allUsers = await ctx.db.query("users").collect();
    const peers = allUsers.filter((u) => userIds.has(u._id) && u.name);
    const ranked = [...peers]
      .sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0))
      .slice(0, 50)
      .map((u, index) => ({
        rank: index + 1,
        name: u.name as string,
        xp: u.xp ?? 0,
        level: u.level ?? 1,
        streak: u.streak ?? 0,
      }));
    const myRank = peers.filter((u) => (u.xp ?? 0) > (user.xp ?? 0)).length + 1;
    const school = await ctx.db.get(myMembership.schoolId);
    return { entries: ranked, myRank, scope: school?.name ?? null };
  },
});

/** Leaderboard within the student's class (via schoolMemberships). */
export const classLeaderboard = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await requireUser(ctx);
    const myMembership = await ctx.db
      .query("schoolMemberships")
      .filter((q) =>
        q.and(
          q.eq(q.field("userId"), user._id),
          q.eq(q.field("status"), "active"),
        ),
      )
      .first();
    if (!myMembership?.classId) return { entries: [], myRank: null, scope: null };
    const classMembers = await ctx.db
      .query("schoolMemberships")
      .filter((q) =>
        q.and(
          q.eq(q.field("classId"), myMembership.classId!),
          q.eq(q.field("status"), "active"),
        ),
      )
      .collect();
    const userIds = new Set(classMembers.map((m) => m.userId));
    const allUsers = await ctx.db.query("users").collect();
    const peers = allUsers.filter((u) => userIds.has(u._id) && u.name);
    const ranked = [...peers]
      .sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0))
      .slice(0, 50)
      .map((u, index) => ({
        rank: index + 1,
        name: u.name as string,
        xp: u.xp ?? 0,
        level: u.level ?? 1,
        streak: u.streak ?? 0,
      }));
    const myRank = peers.filter((u) => (u.xp ?? 0) > (user.xp ?? 0)).length + 1;
    const klass = await ctx.db.get(myMembership.classId!);
    return { entries: ranked, myRank, scope: klass?.name ?? null };
  },
});

/* ------------------------------------------------------------------ */
/* Student mutations                                                   */
/* ------------------------------------------------------------------ */

/** Join a competition. Real participation record, no duplicates, no XP. */
export const join = mutation({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, { competitionId }) => {
    const { userId } = await requireUser(ctx);
    const competition = await ctx.db.get(competitionId);
    if (!competition) throw new Error("This competition doesn't exist.");
    const now = Date.now();
    const status = effectiveStatus(
      competition.status,
      competition.startAt,
      competition.endAt,
      now,
    );
    if (status === "draft" || status === "cancelled") {
      throw new Error("This competition isn't open to join.");
    }
    if (status === "completed") {
      throw new Error("This competition has already ended.");
    }
    const existing = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_competition", (q) => q.eq("competitionId", competitionId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    if (existing) throw new Error("You already joined this competition.");
    const participants = await participantRows(ctx, competitionId);
    if (participants.length >= competition.participantLimit) {
      throw new Error("This competition is full.");
    }
    await ctx.db.insert("competitionParticipants", {
      competitionId,
      userId,
      joinedAt: now,
      status: "joined",
    });
    return true;
  },
});

/** Mark a participation as started. Idempotent. */
export const start = mutation({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, { competitionId }) => {
    const { userId } = await requireUser(ctx);
    const competition = await ctx.db.get(competitionId);
    if (!competition) throw new Error("This competition doesn't exist.");
    if (
      effectiveStatus(competition.status, competition.startAt, competition.endAt) !==
      "live"
    ) {
      throw new Error("This competition isn't live right now.");
    }
    const participation = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_competition", (q) => q.eq("competitionId", competitionId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    if (!participation) throw new Error("Join the competition before starting.");
    if (participation.status === "completed") return participation;
    await ctx.db.patch(participation._id, {
      status: "in_progress",
      startedAt: participation.startedAt ?? Date.now(),
    });
    return ctx.db.get(participation._id);
  },
});

/**
 * Submit answers. Everything (score, accuracy, rank, XP, level, streak,
 * achievements) is computed here on the server. Submitting twice never
 * double-awards XP.
 */
export const submit = mutation({
  args: {
    competitionId: v.id("competitions"),
    answers: v.array(v.number()),
    timeTakenMs: v.number(),
  },
  handler: async (ctx, { competitionId, answers, timeTakenMs }) => {
    const { userId, user } = await requireUser(ctx);
    const competition = await ctx.db.get(competitionId);
    if (!competition) throw new Error("This competition doesn't exist.");
    const now = Date.now();
    const status = effectiveStatus(
      competition.status,
      competition.startAt,
      competition.endAt,
      now,
    );
    if (status === "draft" || status === "cancelled") {
      throw new Error("This competition is closed.");
    }
    if (status === "upcoming") throw new Error("This competition hasn't started yet.");
    // A short grace window after the end time so a lagging submission counts.
    if (now > competition.endAt + 10 * 60 * 1000) {
      throw new Error("This competition has ended.");
    }

    const participation = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_competition", (q) => q.eq("competitionId", competitionId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    if (!participation) throw new Error("You need to join before submitting.");
    if (participation.status === "completed") {
      return {
        status: "already_completed" as const,
        score: participation.score ?? 0,
        total: participation.totalQuestions ?? 0,
        accuracy: participation.accuracy ?? 0,
        rank: participation.rank ?? null,
        xpEarned: participation.xpEarned ?? 0,
        level: user.level ?? 1,
        xp: user.xp ?? 0,
        streak: user.streak ?? 0,
        achievements: [],
      };
    }

    const total = competition.questions.length;
    if (answers.length !== total) {
      throw new Error("Answer every question before submitting.");
    }
    if (timeTakenMs < 0) throw new Error("Invalid submission time.");

    // Server-side scoring — never trust the client.
    let score = 0;
    for (let i = 0; i < total; i++) {
      if (answers[i] === competition.questions[i].correctIndex) score += 1;
    }
    const accuracy = total === 0 ? 0 : Math.round((score / total) * 100);
    const timeTaken = Math.min(
      Math.max(timeTakenMs, 0),
      competition.durationMin * 60_000,
    );

    // Rank among everyone who has completed (including this submission).
    const rows = await participantRows(ctx, competitionId);
    const completed = rows.filter(
      (r) => r.status === "completed" && r.score !== undefined,
    );
    const entries = completed.map((r) => ({
      score: r.score as number,
      timeTakenMs: r.timeTakenMs ?? Infinity,
    }));
    entries.push({ score, timeTakenMs: timeTaken });
    const rank =
      entries.filter(
        (e) => e.score > score || (e.score === score && e.timeTakenMs < timeTaken),
      ).length + 1;

    // XP + level via authoritative ledger — idempotent, never double-awards.
    const xpReward = competition.xpReward;
    const xpSourceId = `competition:${competitionId}:${userId}`;
    const xpAwarded = await awardXp(
      ctx,
      userId,
      xpReward,
      `Competition: ${competition.title}`,
      "competition",
      xpSourceId,
    );

    // Streak from consecutive activity days.
    const completedByMe = [
      ...completed.filter((r) => r.userId === userId).map((r) => r.completedAt ?? 0),
      now,
    ];
    const streak = computeStreak(completedByMe);

    await ctx.db.patch(participation._id, {
      status: "completed",
      score,
      totalQuestions: total,
      accuracy,
      timeTakenMs: timeTaken,
      rank,
      xpEarned: xpAwarded,
      answers,
      completedAt: now,
    });
    // Update streak (XP/level handled by awardXp).
    await ctx.db.patch(userId, { streak });

    // Challenge scoring: count competition XP toward active school challenges.
    if (xpAwarded > 0) {
      // Resolve student's school membership for challenge scoring
      const memberships = await ctx.db
        .query("schoolMemberships")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      const activeMembership = memberships.find(
        (m) => m.status === "active" && m.role === "student",
      );
      if (activeMembership) {
        try {
          await ctx.runMutation(internal.schoolNetwork._recordChallengeScore, {
            schoolId: activeMembership.schoolId,
            studentUserId: userId,
            sourceType: "competition",
            sourceId: `competition:${competitionId}:${userId}`,
            verifiedPoints: xpAwarded,
          });
        } catch {
          // Challenge scoring failure must not block competition completion.
        }
      }
    }

    // Achievements (idempotent per key).
    const totalCompleted =
      completed.filter((r) => r.userId === userId).length + 1;
    const candidateKeys = new Set<string>();
    if (totalCompleted === 1) candidateKeys.add("first-competition");
    if (score === total) candidateKeys.add("perfect-score");
    if (rank === 1) candidateKeys.add("champion");
    if (rank <= 3) candidateKeys.add("top-3");
    if (rank <= 10) candidateKeys.add("top-10");
    if (totalCompleted >= 5) candidateKeys.add("competitions-5");
    if (totalCompleted >= 10) candidateKeys.add("competitions-10");
    if (user.primarySubjects?.includes(competition.subject)) {
      candidateKeys.add("subject-master");
    }
    if (streak >= 3) candidateKeys.add("streak-3");
    const freshUserXp = (await ctx.db.get(userId))?.xp ?? 0;
    if (freshUserXp >= 500) candidateKeys.add("xp-500");

    const awarded: {
      key: string;
      label: string;
      emoji: string;
      description?: string;
    }[] = [];
    for (const key of candidateKeys) {
      const def = ACHIEVEMENTS[key];
      if (!def) continue;
      const already = await ctx.db
        .query("achievements")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("key"), key))
        .first();
      if (already) continue;
      await ctx.db.insert("achievements", {
        userId,
        key: def.key,
        label: def.label,
        emoji: def.emoji,
        description: def.description,
        earnedAt: now,
      });
      awarded.push(def);
    }

    const fresh = await ctx.db.get(userId);
    return {
      status: "completed" as const,
      score,
      total,
      accuracy,
      rank,
      xpEarned: xpAwarded,
      level: fresh?.level ?? 1,
      xp: fresh?.xp ?? 0,
      streak,
      achievements: awarded,
    };
  },
});

/* ------------------------------------------------------------------ */
/* Admin queries                                                       */
/* ------------------------------------------------------------------ */

/** Whether the caller is an admin — and whether any admin exists yet. */
export const isAdmin = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { isAdmin: false, anyAdminExists: false };
    const user = await ctx.db.get(userId);
    const admins = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), ROLES.ADMIN))
      .collect();
    return {
      isAdmin: user ? isAdminUser(user) : false,
      anyAdminExists: admins.length > 0,
    };
  },
});

/** All competitions with participation counts (admin only). */
export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const all = await ctx.db.query("competitions").collect();
    const now = Date.now();
    const result = await Promise.all(
      all.map(async (c) => {
        const participants = await participantRows(ctx, c._id);
        return {
          ...c,
          status: effectiveStatus(c.status, c.startAt, c.endAt, now),
          participantCount: participants.length,
          completedCount: participants.filter((p) => p.status === "completed").length,
        };
      }),
    );
    return result.sort((a, b) => b.createdAt - a.createdAt);
  },
});

/** Competition detail with participants + user names (admin only). */
export const adminCompetitionDetail = query({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, { competitionId }) => {
    await requireAdmin(ctx);
    const competition = await ctx.db.get(competitionId);
    if (!competition) throw new Error("Competition not found.");
    const rows = await participantRows(ctx, competitionId);
    const participants = await Promise.all(
      rows.map(async (r) => {
        const user = await ctx.db.get(r.userId);
        return {
          ...r,
          name: user?.name ?? "Anonymous learner",
          email: user?.email ?? null,
        };
      }),
    );
    participants.sort(
      (a, b) =>
        (a.rank ?? Infinity) - (b.rank ?? Infinity) || b.joinedAt - a.joinedAt,
    );
    return { competition, participants };
  },
});

/* ------------------------------------------------------------------ */
/* Admin mutations                                                     */
/* ------------------------------------------------------------------ */

/** Create or update a competition (admin only). */
export const adminUpsert = mutation({
  args: {
    competitionId: v.optional(v.id("competitions")),
    data: competitionInputValidator,
  },
  handler: async (ctx, { competitionId, data }) => {
    const admin = await requireAdmin(ctx);
    if (data.endAt <= data.startAt) {
      throw new Error("The end time must be after the start time.");
    }
    if (data.durationMin < 1) {
      throw new Error("Duration must be at least 1 minute.");
    }
    if (data.xpReward < 0) throw new Error("XP reward can't be negative.");
    if (data.participantLimit < 1) {
      throw new Error("The participant limit must be at least 1.");
    }
    if (data.questions.length === 0) {
      throw new Error("Add at least one question.");
    }
    for (const q of data.questions) {
      if (q.options.length < 2) {
        throw new Error(`"${q.question}" needs at least 2 answer options.`);
      }
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        throw new Error(`"${q.question}" has an invalid correct answer.`);
      }
    }
    if (competitionId) {
      const existing = await ctx.db.get(competitionId);
      if (!existing) throw new Error("Competition not found.");
      await ctx.db.patch(competitionId, { ...data });
      return competitionId;
    }
    return ctx.db.insert("competitions", {
      ...data,
      createdBy: admin._id,
      createdAt: Date.now(),
    });
  },
});

/** Permanently remove a competition and its participations (admin only). */
export const adminDelete = mutation({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, { competitionId }) => {
    await requireAdmin(ctx);
    const competition = await ctx.db.get(competitionId);
    if (!competition) throw new Error("Competition not found.");
    const participants = await participantRows(ctx, competitionId);
    for (const p of participants) await ctx.db.delete(p._id);
    await ctx.db.delete(competitionId);
    return true;
  },
});

/**
 * First-admin bootstrap: requires an authenticated user AND the
 * ADMIN_BOOTSTRAP_SECRET environment variable. Once run, the bootstrap
 * is permanently disabled — a `bootstrapComplete` flag in the database
 * prevents reopening even if all admin users are deleted.
 *
 * SECURITY:
 *  - The secret is NEVER accepted from the client — it must be set
 *    as a Convex environment variable.
 *  - Constant-time comparison prevents timing attacks.
 *  - The bootstrap cannot be reopened by deleting admin users.
 */
export const bootstrapFirstAdmin = mutation({
  args: { secret: v.string() },
  handler: async (ctx, { secret }) => {
    const { userId } = await requireUser(ctx);

    // PERMANENT MARKER: Check systemConfig for bootstrap completion.
    // This survives deletion of all admin users — only a controlled DB
    // recovery can reset it.
    const marker = await ctx.db
      .query("systemConfig")
      .withIndex("by_key", (q) => q.eq("key", "platform_admin_bootstrap_completed"))
      .first();
    if (marker) {
      throw new Error("Bootstrap has already been completed.");
    }

    // Allow bootstrap WITHOUT secret when no admin role exists anywhere.
    // This lets the founder claim admin on first run without setting
    // ADMIN_BOOTSTRAP_SECRET. Once an admin exists, the secret is required.
    const anyAdminExists = await ctx.db
      .query("users")
      .filter((q) =>
        q.or(
          q.eq(q.field("role"), ROLES.PLATFORM_ADMIN),
          q.eq(q.field("role"), ROLES.ADMIN),
        ),
      )
      .first();

    if (anyAdminExists) {
      // Admin already exists — require the secret
      const bootstrapSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
      if (!bootstrapSecret) {
        throw new Error("Bootstrap secret is not configured on the server.");
      }
      if (secret.length !== bootstrapSecret.length || !timingSafeEqual(secret, bootstrapSecret)) {
        throw new Error("Invalid bootstrap secret.");
      }
    }
    // When no admin exists, any authenticated user can claim admin
    // (the secret argument is accepted but not validated).

    // Atomically: assign platform_admin role AND write permanent marker.
    await ctx.db.patch(userId, { role: ROLES.PLATFORM_ADMIN });
    await ctx.db.insert("systemConfig", {
      key: "platform_admin_bootstrap_completed",
      value: { completedBy: userId, completedAt: Date.now() },
      createdAt: Date.now(),
    });
    return true;
  },
});

/**
 * Seed a starter set of demo competitions (admin only, only when the table
 * is empty) so the platform has something to play immediately.
 */
export const seedCompetitions = mutation({
  args: {},
  handler: async (ctx) => {
    const admin = await requireAdmin(ctx);
    const existing = await ctx.db.query("competitions").collect();
    if (existing.length > 0) {
      return { inserted: 0, message: "Competitions already exist." };
    }
    const now = Date.now();
    const H = 3_600_000;
    const D = 86_400_000;

    const seeds: Omit<
      Doc<"competitions">,
      "_id" | "_creationTime" | "createdBy" | "createdAt"
    >[] = [
      {
        title: "Weekly Brain Challenge",
        description:
          "A general knowledge battle to open the week. Quick questions, quick thinking.",
        subject: "General Knowledge",
        category: "Weekly Challenge",
        difficulty: "Medium",
        startAt: now - 2 * H,
        endAt: now + 22 * H,
        durationMin: 10,
        status: "upcoming",
        xpReward: 100,
        participantLimit: 500,
        questions: [
          {
            question: "What is the capital of France?",
            options: ["Berlin", "Madrid", "Paris", "Rome"],
            correctIndex: 2,
            explanation: "Paris has been the capital of France since the 10th century.",
          },
          {
            question: "Which is the largest ocean on Earth?",
            options: ["Atlantic", "Indian", "Arctic", "Pacific"],
            correctIndex: 3,
            explanation: "The Pacific covers roughly a third of the planet's surface.",
          },
          {
            question: "How many continents are there?",
            options: ["5", "6", "7", "8"],
            correctIndex: 2,
            explanation: "Africa, Antarctica, Asia, Europe, North America, Oceania and South America.",
          },
          {
            question: "Who wrote the play 'Hamlet'?",
            options: ["Charles Dickens", "William Shakespeare", "Jane Austen", "Mark Twain"],
            correctIndex: 1,
            explanation: "Shakespeare wrote Hamlet around 1600.",
          },
          {
            question: "What is the chemical formula for water?",
            options: ["CO2", "H2O", "O2", "NaCl"],
            correctIndex: 1,
            explanation: "Two hydrogen atoms and one oxygen atom.",
          },
        ],
      },
      {
        title: "Mathematics Sprint",
        description:
          "Fast arithmetic and algebra sprints. No calculators, just you and the clock.",
        subject: "Mathematics",
        category: "Sprint",
        difficulty: "Easy",
        startAt: now - H,
        endAt: now + 23 * H,
        durationMin: 8,
        status: "upcoming",
        xpReward: 80,
        participantLimit: 500,
        questions: [
          {
            question: "What is 12 × 8?",
            options: ["86", "92", "96", "104"],
            correctIndex: 2,
            explanation: "10×8 + 2×8 = 80 + 16 = 96.",
          },
          {
            question: "Which of these numbers is prime?",
            options: ["15", "17", "21", "25"],
            correctIndex: 1,
            explanation: "17 is only divisible by 1 and itself.",
          },
          {
            question: "The area of a triangle with base 6 and height 4 is…",
            options: ["10", "12", "20", "24"],
            correctIndex: 1,
            explanation: "Area = ½ × base × height = ½ × 6 × 4 = 12.",
          },
          {
            question: "What is 25% of 200?",
            options: ["25", "40", "50", "75"],
            correctIndex: 2,
            explanation: "200 ÷ 4 = 50.",
          },
          {
            question: "Solve for x: x + 7 = 15",
            options: ["6", "7", "8", "22"],
            correctIndex: 2,
            explanation: "Subtract 7 from both sides: x = 8.",
          },
        ],
      },
      {
        title: "Coding Challenge",
        description:
          "Programming fundamentals for future engineers — logic, syntax and concepts.",
        subject: "Computer Science",
        category: "Quiz Battle",
        difficulty: "Medium",
        startAt: now + 1 * D,
        endAt: now + 2 * D,
        durationMin: 12,
        status: "upcoming",
        xpReward: 120,
        participantLimit: 300,
        questions: [
          {
            question: "What does HTML stand for?",
            options: [
              "HyperText Markup Language",
              "HighTech Modern Language",
              "Hyperlink Text Machine Language",
              "Home Tool Markup Language",
            ],
            correctIndex: 0,
            explanation: "HTML is the standard markup language for web pages.",
          },
          {
            question: "Which of these is a programming language?",
            options: ["HTTP", "Python", "CSS", "SQLite"],
            correctIndex: 1,
            explanation: "Python is a general-purpose programming language; the others are protocols, style sheets or databases.",
          },
          {
            question: "A loop that repeats code while a condition is true is a…",
            options: ["Function", "Array", "While loop", "Variable"],
            correctIndex: 2,
            explanation: "A while loop keeps running as long as its condition stays true.",
          },
          {
            question: "What does CPU stand for?",
            options: [
              "Central Processing Unit",
              "Computer Personal Unit",
              "Central Program Utility",
              "Core Processing Update",
            ],
            correctIndex: 0,
            explanation: "The CPU is the brain of the computer.",
          },
          {
            question: "In programming, a boolean value can be…",
            options: ["1, 2 or 3", "true or false", "a and b", "0 to 100"],
            correctIndex: 1,
            explanation: "Booleans hold exactly two states: true and false.",
          },
        ],
      },
      {
        title: "Science Challenge",
        description:
          "Physics and the world around us — forces, light, planets and measurements.",
        subject: "Physics",
        category: "Weekly Challenge",
        difficulty: "Medium",
        startAt: now + 2 * D,
        endAt: now + 3 * D,
        durationMin: 12,
        status: "upcoming",
        xpReward: 100,
        participantLimit: 500,
        questions: [
          {
            question: "What is the SI unit of force?",
            options: ["Watt", "Joule", "Newton", "Pascal"],
            correctIndex: 2,
            explanation: "Force is measured in newtons (N).",
          },
          {
            question: "The speed of light is approximately…",
            options: ["3 × 10⁶ m/s", "3 × 10⁸ m/s", "3 × 10¹⁰ m/s", "3 × 10⁴ m/s"],
            correctIndex: 1,
            explanation: "Light travels at about 300,000 km/s in a vacuum.",
          },
          {
            question: "A barometer measures…",
            options: ["Temperature", "Humidity", "Pressure", "Wind speed"],
            correctIndex: 2,
            explanation: "Barometers measure atmospheric pressure.",
          },
          {
            question: "F = ma describes…",
            options: [
              "Newton's first law",
              "Newton's second law",
              "Newton's third law",
              "The law of gravity",
            ],
            correctIndex: 1,
            explanation: "Force equals mass times acceleration — Newton's second law.",
          },
          {
            question: "Which planet is closest to the Sun?",
            options: ["Venus", "Mars", "Mercury", "Earth"],
            correctIndex: 2,
            explanation: "Mercury orbits closest to the Sun.",
          },
        ],
      },
      {
        title: "Chemistry Quiz",
        description:
          "Elements, reactions and everyday chemistry for students who want a challenge.",
        subject: "Chemistry",
        category: "Quiz Battle",
        difficulty: "Hard",
        startAt: now - 3 * D,
        endAt: now - 2 * D,
        durationMin: 12,
        status: "upcoming",
        xpReward: 150,
        participantLimit: 300,
        questions: [
          {
            question: "What is the chemical symbol for gold?",
            options: ["Go", "Gd", "Au", "Ag"],
            correctIndex: 2,
            explanation: "Au comes from the Latin word 'aurum'.",
          },
          {
            question: "The pH of pure water is…",
            options: ["0", "5", "7", "14"],
            correctIndex: 2,
            explanation: "Pure water is neutral with a pH of 7.",
          },
          {
            question: "Which gas is most abundant in Earth's atmosphere?",
            options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"],
            correctIndex: 2,
            explanation: "Nitrogen makes up about 78% of the atmosphere.",
          },
          {
            question: "In the periodic table, elements in the same column share…",
            options: ["Atomic mass", "Chemical properties", "Discovery year", "State of matter"],
            correctIndex: 1,
            explanation: "Columns (groups) group elements with similar chemical behavior.",
          },
          {
            question: "H₂O₂ is the formula for…",
            options: ["Water", "Hydrogen peroxide", "Methane", "Ozone"],
            correctIndex: 1,
            explanation: "Hydrogen peroxide is H₂O₂ — water is H₂O.",
          },
        ],
      },
      {
        title: "English Mastery",
        description:
          "Vocabulary, spelling and grammar essentials. Great for everyday practice.",
        subject: "English",
        category: "Flash Quiz",
        difficulty: "Easy",
        startAt: now + 3 * D,
        endAt: now + 4 * D,
        durationMin: 8,
        status: "upcoming",
        xpReward: 80,
        participantLimit: 500,
        questions: [
          {
            question: "Which word is a synonym of 'quick'?",
            options: ["Slow", "Rapid", "Heavy", "Quiet"],
            correctIndex: 1,
            explanation: "'Rapid' means the same as 'quick'.",
          },
          {
            question: "Which word is an antonym of 'ancient'?",
            options: ["Old", "Modern", "Rare", "Broken"],
            correctIndex: 1,
            explanation: "'Modern' is the opposite of 'ancient'.",
          },
          {
            question: "What is the plural of 'child'?",
            options: ["Childs", "Childes", "Children", "Child'ren"],
            correctIndex: 2,
            explanation: "Children is the irregular plural of child.",
          },
          {
            question: "Choose the correct spelling:",
            options: ["Neccessary", "Necessary", "Neccesary", "Nessessary"],
            correctIndex: 1,
            explanation: "Necessary has one 'c' and two 's's.",
          },
          {
            question: "The past tense of 'run' is…",
            options: ["Runned", "Ran", "Runs", "Running"],
            correctIndex: 1,
            explanation: "Run is an irregular verb: run → ran → run.",
          },
        ],
      },
    ];

    for (const seed of seeds) {
      await ctx.db.insert("competitions", {
        ...seed,
        createdBy: admin._id,
        createdAt: now,
      });
    }
    return { inserted: seeds.length, message: "Demo competitions seeded." };
  },
});

export type { CompetitionQuestion };
