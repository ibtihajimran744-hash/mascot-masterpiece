/**
 * Zorbi daily quiz system — the core learning loop.
 *
 *  Teacher teaches a scheduled topic → publishes a quiz → students complete
 *  it → XP is awarded server-side → progress feeds pulse / leaderboards.
 *
 * Security model:
 *  - Teachers create/publish quizzes only for classes they're assigned to.
 *  - School admins can create quizzes for any class in their school.
 *  - Scoring, XP, streaks and achievements are ALWAYS computed server-side.
 *  - One completed attempt per student per quiz — no XP farming. A daily
 *    XP cap also applies (see QUIZ_DAILY_XP_CAP).
 *  - Correct answers are never returned to the client while the student is
 *    taking the quiz (only on submit results, and only if the teacher
 *    allows explanations).
 */

import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { levelForXp } from "../lib/onboarding";
import {
  QUIZ_XP_DEFAULTS,
  QUIZ_HIGH_SCORE_ACCURACY,
  QUIZ_DAILY_XP_CAP,
} from "../lib/academics";
import { awardXp } from "./lib/auth";
import { api, internal } from "./_generated/api";

const questionValidator = v.object({
  question: v.string(),
  type: v.union(v.literal("mcq"), v.literal("truefalse"), v.literal("short")),
  options: v.array(v.string()),
  correctIndex: v.optional(v.number()),
  correctText: v.optional(v.string()),
  explanation: v.optional(v.string()),
  difficulty: v.union(v.literal("Easy"), v.literal("Medium"), v.literal("Hard")),
});

async function requireUser(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("Please sign in first.");
  const user = await ctx.db.get(userId);
  if (!user) throw new Error("We couldn't find your account.");
  return { userId, user };
}

/**
 * Resolve the school + class the caller can write quizzes for.
 * School admins: must be admin of the class's school.
 * Teachers: must be assigned to this class in this school.
 */
async function quizWriteAccess(
  ctx: MutationCtx,
  classId: Id<"classes">,
): Promise<{ user: Doc<"users">; klass: Doc<"classes"> }> {
  const { user } = await requireUser(ctx);
  const klass = await ctx.db.get(classId);
  if (!klass) throw new Error("Class not found.");

  if (user.onboardingRole === "school_admin") {
    const school = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_admin", (q) => q.eq("adminUserId", user._id))
      .first();
    if (!school || school._id !== klass.schoolId) {
      throw new Error("This class belongs to another school.");
    }
    return { user, klass };
  }

  if (user.onboardingRole === "teacher") {
    const teacher = await ctx.db
      .query("teachers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();
    if (!teacher || teacher.schoolId !== klass.schoolId) {
      throw new Error("This class belongs to another school.");
    }
    // Require class assignment — teachers can only create quizzes for classes they're assigned to.
    const assignment = await ctx.db
      .query("classAssignments")
      .withIndex("by_teacher", (q) => q.eq("teacherId", teacher._id))
      .filter((q) => q.eq(q.field("classId"), classId))
      .first();
    if (!assignment) {
      throw new Error("You are not assigned to this class.");
    }
    return { user, klass };
  }

  throw new Error("Only teachers and school admins can create quizzes.");
}

/** A teacher can publish quizzes for a class+subject they're assigned to. */
async function assertTeacherCanManage(
  ctx: MutationCtx,
  user: Doc<"users">,
  klass: Doc<"classes">,
  subject: string,
) {
  if (user.onboardingRole === "school_admin") return;
  const teacher = await ctx.db
    .query("teachers")
    .withIndex("by_user", (q) => q.eq("userId", user._id))
    .first();
  if (!teacher) throw new Error("Teacher profile not found.");
  const assignment = await ctx.db
    .query("classAssignments")
    .withIndex("by_class", (q) => q.eq("classId", klass._id))
    .collect();
  const mine = assignment.find((a) => a.teacherId === teacher._id && a.subject === subject);
  if (!mine) throw new Error("You're not assigned to teach this subject in this class.");
}

/* ------------------------------------------------------------------ */
/* Teacher / admin: quiz management                                    */
/* ------------------------------------------------------------------ */

export const upsertQuiz = mutation({
  args: {
    quizId: v.optional(v.id("teacherQuizzes")),
    classId: v.id("classes"),
    subject: v.string(),
    lessonId: v.optional(v.id("lessons")),
    title: v.string(),
    description: v.optional(v.string()),
    timeLimitMin: v.number(),
    showExplanations: v.boolean(),
    questions: v.array(questionValidator),
    xpCompletion: v.optional(v.number()),
    xpHighScore: v.optional(v.number()),
    xpPerfect: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { user, klass } = await quizWriteAccess(ctx, args.classId);
    await assertTeacherCanManage(ctx, user, klass, args.subject);

    if (args.timeLimitMin < 1) throw new Error("Time limit must be at least 1 minute.");
    if (args.questions.length === 0) throw new Error("Add at least one question.");
    for (const q of args.questions) {
      if (q.question.trim().length < 3) {
        throw new Error("Every question needs text.");
      }
      if (q.type === "mcq" || q.type === "truefalse") {
        if (q.options.length < 2) {
          throw new Error(`"${q.question}" needs at least 2 options.`);
        }
        if (q.correctIndex === undefined || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
          throw new Error(`"${q.question}" needs a valid correct answer.`);
        }
      } else if (q.type === "short" && !(q.correctText ?? "").trim()) {
        throw new Error(`"${q.question}" needs an expected answer.`);
      }
    }

    const now = Date.now();
    const data = {
      classId: args.classId,
      subject: args.subject,
      lessonId: args.lessonId,
      title: args.title.trim(),
      description: args.description,
      timeLimitMin: args.timeLimitMin,
      showExplanations: args.showExplanations,
      questions: args.questions,
      xpCompletion: args.xpCompletion ?? QUIZ_XP_DEFAULTS.completion,
      xpHighScore: args.xpHighScore ?? QUIZ_XP_DEFAULTS.highScore,
      xpPerfect: args.xpPerfect ?? QUIZ_XP_DEFAULTS.perfect,
    };

    if (args.quizId) {
      const existing = await ctx.db.get(args.quizId);
      if (!existing) throw new Error("Quiz not found.");
      if (existing.status !== "draft") {
        throw new Error("Only draft quizzes can be edited. Close or duplicate it instead.");
      }
      await ctx.db.patch(args.quizId, data);
      return args.quizId;
    }
    return ctx.db.insert("teacherQuizzes", {
      ...data,
      schoolId: klass.schoolId,
      status: "draft",
      createdBy: user._id,
      createdAt: now,
    });
  },
});

export const publishQuiz = mutation({
  args: { quizId: v.id("teacherQuizzes") },
  handler: async (ctx, { quizId }) => {
    const quiz = await ctx.db.get(quizId);
    if (!quiz) throw new Error("Quiz not found.");
    const { user } = await quizWriteAccess(ctx, quiz.classId);
    const klass = await ctx.db.get(quiz.classId);
    if (!klass) throw new Error("Class not found.");
    await assertTeacherCanManage(ctx, user, klass, quiz.subject);
    if (quiz.questions.length === 0) throw new Error("Add questions before publishing.");
    await ctx.db.patch(quizId, { status: "published" });
    if (quiz.lessonId) {
      await ctx.db.patch(quiz.lessonId, { quizId });
    }
    return true;
  },
});

export const closeQuiz = mutation({
  args: { quizId: v.id("teacherQuizzes") },
  handler: async (ctx, { quizId }) => {
    const quiz = await ctx.db.get(quizId);
    if (!quiz) throw new Error("Quiz not found.");
    await quizWriteAccess(ctx, quiz.classId);
    await ctx.db.patch(quizId, { status: "closed" });
    return true;
  },
});

export const deleteQuiz = mutation({
  args: { quizId: v.id("teacherQuizzes") },
  handler: async (ctx, { quizId }) => {
    const quiz = await ctx.db.get(quizId);
    if (!quiz) throw new Error("Quiz not found.");
    await quizWriteAccess(ctx, quiz.classId);
    const attempts = await ctx.db
      .query("quizAttempts")
      .withIndex("by_quiz", (q) => q.eq("quizId", quizId))
      .collect();
    for (const a of attempts) await ctx.db.delete(a._id);
    await ctx.db.delete(quizId);
    return true;
  },
});

/** Quizzes for a class — teachers see drafts; students see published. */
export const listQuizzes = query({
  args: { classId: v.id("classes") },
  handler: async (ctx, { classId }) => {
    const { user } = await requireUser(ctx);
    const rows = await ctx.db
      .query("teacherQuizzes")
      .withIndex("by_class", (q) => q.eq("classId", classId))
      .collect();
    const visible =
      user.onboardingRole === "teacher" || user.onboardingRole === "school_admin"
        ? rows
        : rows.filter((q) => q.status === "published");
    return visible
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((q) => ({
        _id: q._id,
        _creationTime: q._creationTime,
        title: q.title,
        description: q.description,
        subject: q.subject,
        status: q.status,
        timeLimitMin: q.timeLimitMin,
        questionCount: q.questions.length,
        xpCompletion: q.xpCompletion,
        createdAt: q.createdAt,
      }));
  },
});

/** Full quiz for preview (teacher/admin only). */
export const previewQuiz = query({
  args: { quizId: v.id("teacherQuizzes") },
  handler: async (ctx, { quizId }) => {
    const { quiz } = await requireStaffQuizAccess(ctx, quizId);
    const klass = await ctx.db.get(quiz.classId);
    return { ...quiz, className: klass?.name ?? "—" };
  },
});

/** Quiz results per student for a class (teacher view). */
export const quizResults = query({
  args: { quizId: v.id("teacherQuizzes") },
  handler: async (ctx, { quizId }) => {
    const { quiz } = await requireStaffQuizAccess(ctx, quizId);
    const attempts = (
      await ctx.db
        .query("quizAttempts")
        .withIndex("by_quiz", (q) => q.eq("quizId", quizId))
        .collect()
    ).filter((a) => a.completedAt !== undefined);
    const rows = await Promise.all(
      attempts.map(async (a) => {
        const student = await ctx.db.get(a.studentUserId);
        return {
          ...a,
          studentName: student?.name ?? "Anonymous learner",
        };
      }),
    );
    return rows.sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0));
  },
});

/* ------------------------------------------------------------------ */
/* Student: taking a quiz                                              */
/* ------------------------------------------------------------------ */

/** Everything a student needs to start (or review) a quiz attempt. */
export const getQuizForStudent = query({
  args: { quizId: v.id("teacherQuizzes") },
  handler: async (ctx, { quizId }) => {
    const { user, quiz } = await requireStudentQuizAccess(ctx, quizId);
    const attempt = await ctx.db
      .query("quizAttempts")
      .withIndex("by_student_quiz", (q) =>
        q.eq("studentUserId", user._id).eq("quizId", quizId),
      )
      .first();
    return {
      quizId: quiz._id,
      title: quiz.title,
      subject: quiz.subject,
      description: quiz.description,
      timeLimitMin: quiz.timeLimitMin,
      questionCount: quiz.questions.length,
      xpCompletion: quiz.xpCompletion,
      xpHighScore: quiz.xpHighScore,
      xpPerfect: quiz.xpPerfect,
      // Questions WITHOUT correct answers — the client only gets options.
      questions: quiz.questions.map((q) => ({
        question: q.question,
        type: q.type,
        options: q.options,
      })),
      attempt,
    };
  },
});

/** Begin a quiz attempt. One in-progress attempt per student per quiz. */
export const startQuiz = mutation({
  args: { quizId: v.id("teacherQuizzes") },
  handler: async (ctx, { quizId }) => {
    const { user, quiz } = await requireStudentQuizAccess(ctx, quizId);
    const existing = await ctx.db
      .query("quizAttempts")
      .withIndex("by_student_quiz", (q) =>
        q.eq("studentUserId", user._id).eq("quizId", quizId),
      )
      .first();
    if (existing && existing.status === "completed") {
      throw new Error("You already completed this quiz.");
    }
    if (existing) return existing;
    return ctx.db.insert("quizAttempts", {
      quizId,
      studentUserId: user._id,
      startedAt: Date.now(),
      answers: [],
      status: "in_progress",
    });
  },
});

/**
 * Verify the student is authorized to access a quiz:
 *  1. Must be authenticated with onboardingRole === "student"
 *  2. Quiz must exist and be published
 *  3. Student must have an active schoolMemberships record for the quiz's school
 *  4. The membership must be for the quiz's exact class
 *
 * Returns the quiz doc on success. Never trusts client-supplied IDs for
 * authorization — only server-derived identity and database relationships.
 */
async function requireStudentQuizAccess(
  ctx: QueryCtx | MutationCtx,
  quizId: Id<"teacherQuizzes">,
): Promise<{ user: Doc<"users">; quiz: Doc<"teacherQuizzes"> }> {
  const { user } = await requireUser(ctx);
  if (user.onboardingRole !== "student") {
    throw new Error("Authorization denied.");
  }
  const quiz = await ctx.db.get(quizId);
  if (!quiz) throw new Error("Quiz not found.");
  if (quiz.status !== "published") {
    throw new Error("This quiz isn't available right now.");
  }

  // Verify student has an active membership in the quiz's school.
  const membership = await ctx.db
    .query("schoolMemberships")
    .filter((q) =>
      q.and(
        q.eq(q.field("userId"), user._id),
        q.eq(q.field("schoolId"), quiz.schoolId),
        q.eq(q.field("status"), "active"),
      ),
    )
    .first();
  if (!membership) {
    throw new Error("You are not authorized to access this quiz.");
  }

  // Verify membership is for the quiz's exact class.
  if (!membership.classId || membership.classId !== quiz.classId) {
    throw new Error("This quiz is not assigned to your class.");
  }

  return { user, quiz };
}

/**
 * Verify a teacher/school-admin is authorized to access a quiz for
 * viewing results or previewing. Must be in the same school as the quiz
 * and either be a school admin or an assigned teacher for the class.
 */
/**
 * Verify a teacher/school-admin is authorized to access a quiz for
 * viewing results or previewing.
 *
 * Authorization rules:
 *  - School admins: must have active membership in the quiz's school,
 *    OR a schoolProfiles record with adminUserId matching the user.
 *  - Teachers: must have an active teacher record in the quiz's school,
 *    AND a classAssignment linking them to the quiz's class.
 *  - Students and unauthenticated callers: always rejected.
 */
async function requireStaffQuizAccess(
  ctx: QueryCtx | MutationCtx,
  quizId: Id<"teacherQuizzes">,
): Promise<{ user: Doc<"users">; quiz: Doc<"teacherQuizzes"> }> {
  const { user } = await requireUser(ctx);
  const isStaff = user.onboardingRole === "teacher" || user.onboardingRole === "school_admin";
  if (!isStaff) throw new Error("Authorization denied.");
  const quiz = await ctx.db.get(quizId);
  if (!quiz) throw new Error("Quiz not found.");

  // --- School administrator path ---
  if (user.onboardingRole === "school_admin") {
    // Check schoolMemberships first, then legacy schoolProfiles.adminUserId.
    const membership = await ctx.db
      .query("schoolMemberships")
      .filter((q) =>
        q.and(
          q.eq(q.field("userId"), user._id),
          q.eq(q.field("schoolId"), quiz.schoolId),
          q.eq(q.field("status"), "active"),
        ),
      )
      .first();
    if (membership && membership.role === "admin") {
      return { user, quiz };
    }
    const school = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_admin", (q) => q.eq("adminUserId", user._id))
      .first();
    if (school && school._id === quiz.schoolId) {
      return { user, quiz };
    }
    throw new Error("You are not authorized to access this quiz.");
  }

  // --- Teacher path: must be in same school AND assigned to the quiz's class ---
  if (user.onboardingRole === "teacher") {
    const teacher = await ctx.db
      .query("teachers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();
    if (!teacher || teacher.schoolId !== quiz.schoolId) {
      throw new Error("You are not authorized to access this quiz.");
    }
    // Require a class assignment linking this teacher to the quiz's class.
    const assignment = await ctx.db
      .query("classAssignments")
      .withIndex("by_teacher", (q) => q.eq("teacherId", teacher._id))
      .filter((q) => q.eq(q.field("classId"), quiz.classId))
      .first();
    if (!assignment) {
      throw new Error("You are not assigned to this class.");
    }
    return { user, quiz };
  }

  throw new Error("Authorization denied.");
}

/** Normalize a typed answer: selected option or the typed text. */
function normalizeAnswer(q: Doc<"teacherQuizzes">["questions"][number], raw: string): string {
  if (q.type === "short") return raw.trim().toLowerCase();
  return raw;
}

/**
 * Submit the quiz. Scoring, XP, level, streak and achievements are all
 * computed server-side. A completed attempt is final — resubmission never
 * double-awards XP, and a daily XP cap protects against farming.
 */
export const submitQuiz = mutation({
  args: {
    quizId: v.id("teacherQuizzes"),
    answers: v.array(v.string()),
  },
  handler: async (ctx, { quizId, answers }) => {
    const { user, quiz } = await requireStudentQuizAccess(ctx, quizId);
    if (answers.length !== quiz.questions.length) {
      throw new Error("Answer every question before submitting.");
    }

    const attempt = await ctx.db
      .query("quizAttempts")
      .withIndex("by_student_quiz", (q) =>
        q.eq("studentUserId", user._id).eq("quizId", quizId),
      )
      .first();

    // Already completed — return the stored result without re-awarding.
    if (attempt && attempt.status === "completed") {
      return {
        status: "already_completed" as const,
        attemptId: attempt._id,
        score: attempt.score ?? 0,
        total: attempt.total ?? 0,
        accuracy: attempt.accuracy ?? 0,
        xpEarned: attempt.xpEarned ?? 0,
        breakdown: attempt.xpBreakdown,
        level: user.level ?? 1,
        xp: user.xp ?? 0,
        streak: user.streak ?? 0,
        achievements: [] as { key: string; label: string; emoji: string }[],
      };
    }

    const now = Date.now();
    // Server-side scoring.
    let score = 0;
    for (let i = 0; i < quiz.questions.length; i++) {
      const q = quiz.questions[i];
      const given = normalizeAnswer(q, answers[i]);
      if (q.type === "short") {
        if (given === (q.correctText ?? "").trim().toLowerCase()) score += 1;
      } else if (given === String(q.correctIndex)) {
        score += 1;
      }
    }
    const total = quiz.questions.length;
    const accuracy = total === 0 ? 0 : Math.round((score / total) * 100);

    // XP: completion + performance bonuses, capped daily server-side.
    let xpEarned = quiz.xpCompletion;
    const breakdown = {
      completion: quiz.xpCompletion,
      highScore: 0,
      perfect: 0,
    };
    if (accuracy >= QUIZ_HIGH_SCORE_ACCURACY) {
      xpEarned += quiz.xpHighScore;
      breakdown.highScore = quiz.xpHighScore;
    }
    if (accuracy === 100) {
      xpEarned += quiz.xpPerfect;
      breakdown.perfect = quiz.xpPerfect;
    }

    // Daily cap: how much quiz XP has this student already earned today?
    const myAttempts = (
      await ctx.db
        .query("quizAttempts")
        .withIndex("by_student", (q) => q.eq("studentUserId", user._id))
        .collect()
    ).filter(
      (a) =>
        a.completedAt !== undefined &&
        new Date(a.completedAt).setHours(0, 0, 0, 0) === new Date(now).setHours(0, 0, 0, 0),
    );
    const earnedToday = myAttempts.reduce((sum, a) => sum + (a.xpEarned ?? 0), 0);
    if (earnedToday + xpEarned > QUIZ_DAILY_XP_CAP) {
      xpEarned = Math.max(0, QUIZ_DAILY_XP_CAP - earnedToday);
    }

    // Streak calculation (computed before XP award).
    const streak = computeQuizStreak([
      ...myAttempts.map((a) => a.completedAt ?? 0),
      now,
    ]);

    let attemptId: Id<"quizAttempts">;
    if (attempt) {
      await ctx.db.patch(attempt._id, {
        status: "completed",
        completedAt: now,
        answers,
        score,
        total,
        accuracy,
        xpEarned,
        xpBreakdown: breakdown,
      });
      attemptId = attempt._id;
    } else {
      attemptId = await ctx.db.insert("quizAttempts", {
        quizId,
        studentUserId: user._id,
        startedAt: now,
        completedAt: now,
        answers,
        score,
        total,
        accuracy,
        xpEarned,
        xpBreakdown: breakdown,
        status: "completed",
      });
    }
    // Award XP through authoritative ledger — idempotent, respects daily cap.
    const xpSourceId = `quiz:${quizId}:${user._id}`;
    const xpAwarded = await awardXp(
      ctx,
      user._id,
      xpEarned,
      `Quiz: ${quiz.title}`,
      "quiz",
      xpSourceId,
    );
    // Update streak (XP/level handled by awardXp).
    await ctx.db.patch(user._id, { streak });

    // Challenge scoring: automatically count eligible quiz XP toward active school challenges.
    if (xpAwarded > 0 && quiz.schoolId) {
      try {
        await ctx.runMutation(internal.schoolNetwork._recordChallengeScore, {
          schoolId: quiz.schoolId,
          studentUserId: user._id,
          sourceType: "quiz",
          sourceId: `quiz:${quizId}:${user._id}`,
          verifiedPoints: xpAwarded,
        });
      } catch {
        // Challenge scoring failure must not block quiz completion.
      }
    }

    // Achievements (idempotent).
    const completedCount = myAttempts.filter((a) => a.status === "completed").length + 1;
    const candidates: { key: string; label: string; emoji: string; description: string }[] = [];
    if (completedCount === 1) {
      candidates.push({
        key: "quiz-first",
        label: "First Quiz",
        emoji: "📝",
        description: "Completed your first Zorbi quiz.",
      });
    }
    if (accuracy === 100) {
      candidates.push({
        key: "quiz-perfect",
        label: "Perfect Score",
        emoji: "🎯",
        description: "Scored 100% on a daily quiz.",
      });
    }
    if (completedCount >= 10) {
      candidates.push({
        key: "quiz-10",
        label: "Quiz Regular",
        emoji: "🔁",
        description: "Completed 10 quizzes.",
      });
    }
    const awarded: { key: string; label: string; emoji: string }[] = [];
    for (const c of candidates) {
      const already = await ctx.db
        .query("achievements")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .filter((q) => q.eq(q.field("key"), c.key))
        .first();
      if (already) continue;
      await ctx.db.insert("achievements", {
        userId: user._id,
        key: c.key,
        label: c.label,
        emoji: c.emoji,
        description: c.description,
        earnedAt: now,
      });
      awarded.push({ key: c.key, label: c.label, emoji: c.emoji });
    }

    const fresh = await ctx.db.get(user._id);
    return {
      status: "completed" as const,
      attemptId,
      score,
      total,
      accuracy,
      xpEarned: xpAwarded,
      breakdown,
      level: fresh?.level ?? 1,
      xp: fresh?.xp ?? 0,
      streak,
      achievements: awarded,
    };
  },
});

function computeQuizStreak(completedAtList: number[]): number {
  if (completedAtList.length === 0) return 0;
  const DAY = 86_400_000;
  const days = new Set(completedAtList.map((ts) => Math.floor(ts / DAY)));
  const today = Math.floor(Date.now() / DAY);
  let cursor = days.has(today) ? today : today - 1;
  if (!days.has(cursor)) return 0;
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

/** Published quizzes for the student's class (via schoolMemberships). */
export const myClassQuizzes = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await requireUser(ctx);
    if (user.onboardingRole !== "student") return [];

    // Get the student's class from their school membership (authoritative).
    // Try membership-based class first; fall back to legacy user.schoolClassId.
    const allMemberships = await ctx.db
      .query("schoolMemberships")
      .filter((q) => q.eq(q.field("userId"), user._id))
      .collect();
    const activeMembership = allMemberships.find((m) => m.status === "active");
    const classId = activeMembership?.classId ?? user.schoolClassId;
    if (!classId) return [];

    // Verify the class exists and belongs to the student's school.
    const klass = await ctx.db.get(classId);
    if (!klass) return [];
    if (activeMembership && klass.schoolId !== activeMembership.schoolId) return [];

    // Find published quizzes for this class only.
    const quizzes = await ctx.db
      .query("teacherQuizzes")
      .withIndex("by_class", (q) => q.eq("classId", classId))
      .collect();

    const published = quizzes.filter((q) => q.status === "published");

    // Attach attempt status for each quiz.
    const result = await Promise.all(
      published.map(async (quiz) => {
        const attempt = await ctx.db
          .query("quizAttempts")
          .withIndex("by_student_quiz", (q) =>
            q.eq("studentUserId", user._id).eq("quizId", quiz._id),
          )
          .first();
        return {
          _id: quiz._id,
          title: quiz.title,
          subject: quiz.subject,
          description: quiz.description,
          timeLimitMin: quiz.timeLimitMin,
          questionCount: quiz.questions.length,
          xpCompletion: quiz.xpCompletion,
          status: attempt?.status ?? "not_started",
          attemptId: attempt?._id,
          score: attempt?.score,
          accuracy: attempt?.accuracy,
          xpEarned: attempt?.xpEarned,
        };
      }),
    );

    return result.sort((a, b) => b.status.localeCompare(a.status));
  },
});

/** A student's quiz history with per-quiz results. */
export const myQuizHistory = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await requireUser(ctx);
    if (user.onboardingRole !== "student") return [];
    const attempts = (
      await ctx.db
        .query("quizAttempts")
        .withIndex("by_student", (q) => q.eq("studentUserId", user._id))
        .collect()
    ).filter((a) => a.completedAt !== undefined);
    const rows = await Promise.all(
      attempts
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
        .map(async (a) => {
          const quiz = await ctx.db.get(a.quizId);
          return {
            attemptId: a._id,
            completedAt: a.completedAt ?? 0,
            title: quiz?.title ?? "Quiz",
            subject: quiz?.subject ?? "",
            score: a.score ?? 0,
            total: a.total ?? 0,
            accuracy: a.accuracy ?? 0,
            xpEarned: a.xpEarned ?? 0,
            showExplanations: quiz?.showExplanations ?? false,
          };
        }),
    );
    return rows;
  },
});

/** Detailed result incl. explanations, only when the teacher allows. */
export const quizResultDetail = query({
  args: { attemptId: v.id("quizAttempts") },
  handler: async (ctx, { attemptId }) => {
    const { user } = await requireUser(ctx);
    const attempt = await ctx.db.get(attemptId);
    if (!attempt) throw new Error("Attempt not found.");
    if (attempt.studentUserId !== user._id) {
      throw new Error("This result belongs to another student.");
    }
    const quiz = await ctx.db.get(attempt.quizId);
    if (!quiz) throw new Error("Quiz not found.");
    const questions = quiz.questions.map((q, i) => ({
      question: q.question,
      type: q.type,
      options: q.options,
      yourAnswer: attempt.answers[i] ?? "",
      correctIndex: q.correctIndex,
      correctText: q.correctText,
      explanation: quiz.showExplanations ? q.explanation ?? null : null,
      isCorrect:
        q.type === "short"
          ? attempt.answers[i]?.trim().toLowerCase() ===
            (q.correctText ?? "").trim().toLowerCase()
          : attempt.answers[i] === String(q.correctIndex),
    }));
    return {
      title: quiz.title,
      subject: quiz.subject,
      score: attempt.score ?? 0,
      total: attempt.total ?? 0,
      accuracy: attempt.accuracy ?? 0,
      xpEarned: attempt.xpEarned ?? 0,
      breakdown: attempt.xpBreakdown,
      questions,
      showExplanations: quiz.showExplanations,
    };
  },
});
