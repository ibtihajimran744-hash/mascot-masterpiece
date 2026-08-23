/**
 * Aggregated student home query. One reactive query that powers the whole
 * dashboard: level/XP, streak, today's mission, leaderboard ranks, school
 * snapshot, achievements and recent participations.
 */

import { getAuthUserId } from "@convex-dev/auth/server";
import { query } from "./_generated/server";
import { missionForProfile } from "../lib/competitions";
import { levelForXp } from "../lib/onboarding";

export const studentOverview = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;

    const users = await ctx.db.query("users").collect();
    const myXp = user.xp ?? 0;

    // Ranks (1-based; null when the student hasn't earned XP yet).
    const globalRank =
      myXp > 0 ? 1 + users.filter((u) => (u.xp ?? 0) > myXp).length : null;

    // Resolve school/class from authoritative schoolMemberships.
    const myMembership = await ctx.db
      .query("schoolMemberships")
      .filter((q) =>
        q.and(
          q.eq(q.field("userId"), userId),
          q.eq(q.field("status"), "active"),
        ),
      )
      .first();
    const mySchoolId = myMembership?.schoolId;
    const myClassId = myMembership?.classId;

    // School rank: find all members of the same school.
    let schoolRank: number | null = null;
    if (mySchoolId) {
      const schoolMemberIds = (
        await ctx.db
          .query("schoolMemberships")
          .filter((q) =>
            q.and(
              q.eq(q.field("schoolId"), mySchoolId),
              q.eq(q.field("status"), "active"),
            ),
          )
          .collect()
      ).map((m) => m.userId);
      const schoolUserXps = schoolMemberIds.map((id) => {
        const u = users.find((usr) => usr._id === id);
        return u?.xp ?? 0;
      });
      schoolRank = 1 + schoolUserXps.filter((xp) => xp > myXp).length;
    }

    // Class rank: find all members of the same class.
    let classRank: number | null = null;
    if (myClassId) {
      const classMemberIds = (
        await ctx.db
          .query("schoolMemberships")
          .filter((q) =>
            q.and(
              q.eq(q.field("classId"), myClassId),
              q.eq(q.field("status"), "active"),
            ),
          )
          .collect()
      ).map((m) => m.userId);
      const classUserXps = classMemberIds.map((id) => {
        const u = users.find((usr) => usr._id === id);
        return u?.xp ?? 0;
      });
      classRank = 1 + classUserXps.filter((xp) => xp > myXp).length;
    }

    // Participations → streak + today's mission progress.
    const rows = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const completed = rows.filter(
      (r) => r.status === "completed" && r.completedAt !== undefined,
    );

    const now = Date.now();
    const dayStart = Math.floor(now / 86_400_000) * 86_400_000;
    const todayCompleted = completed.filter(
      (r) => (r.completedAt ?? 0) >= dayStart,
    ).length;

    const days = new Set(
      completed.map((r) => Math.floor((r.completedAt ?? 0) / 86_400_000)),
    );
    const today = Math.floor(now / 86_400_000);
    let cursor = days.has(today) ? today : today - 1;
    let streak = 0;
    if (days.has(cursor)) {
      while (days.has(cursor)) {
        streak += 1;
        cursor -= 1;
      }
    }

    const mission = missionForProfile({
      primaryGoal: user.primaryGoal,
      primarySubjects: user.primarySubjects,
      subjects: user.subjects,
    });

    const achievements = await ctx.db
      .query("achievements")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    achievements.sort((a, b) => b.earnedAt - a.earnedAt);

    // Recent participations with a competition snapshot.
    const sortedRows = [...rows].sort(
      (a, b) => (b.completedAt ?? b.joinedAt) - (a.completedAt ?? a.joinedAt),
    );
    const recent: {
      participationId: string;
      title: string;
      subject: string;
      difficulty: string;
      xpReward: number;
      status: string;
      score: number | undefined;
      total: number | undefined;
      rank: number | undefined;
      xpEarned: number | undefined;
      endedAt: number;
    }[] = [];
    for (const r of sortedRows.slice(0, 4)) {
      const competition = await ctx.db.get(r.competitionId);
      if (!competition) continue;
      recent.push({
        participationId: r._id,
        title: competition.title,
        subject: competition.subject,
        difficulty: competition.difficulty,
        xpReward: competition.xpReward,
        status: r.status,
        score: r.score,
        total: r.totalQuestions,
        rank: r.rank,
        xpEarned: r.xpEarned,
        endedAt: r.completedAt ?? r.joinedAt,
      });
    }

    // Resolve school name for display.
    let schoolInfo: { slug: string; name: string; className: string | null } | null = null;
    if (mySchoolId) {
      const school = await ctx.db.get(mySchoolId);
      let className: string | null = null;
      if (myClassId) {
        const klass = await ctx.db.get(myClassId);
        className = klass?.name ?? null;
      }
      schoolInfo = {
        slug: school?.slug ?? user.schoolSlug ?? "unknown",
        name: school?.name ?? user.schoolName ?? "School",
        className,
      };
    }

    return {
      xp: myXp,
      level: user.level ?? levelForXp(myXp),
      streak,
      globalRank,
      schoolRank,
      classRank,
      school: schoolInfo,
      mission: { ...mission, done: Math.min(todayCompleted, mission.target) },
      achievements: achievements.slice(0, 5),
      achievementCount: achievements.length,
      recent,
      completedCount: completed.length,
    };
  },
});
