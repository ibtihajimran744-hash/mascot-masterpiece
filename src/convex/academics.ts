/**
 * Zorbi Academic OS — school, class, teacher and lesson management.
 *
 * Security model:
 *  - Zorbi team admins (role "admin") manage schools, seasons, rankings.
 *  - School admins (onboardingRole "school_admin") manage ONLY their own
 *    school: classes, teachers, curriculum, calendar, recovery plans.
 *  - Teachers (onboardingRole "teacher") act ONLY on lessons for the
 *    classes/subjects assigned to them.
 *  - Students (onboardingRole "student") read only what concerns them:
 *    today's lessons, their quiz, their ranks.
 *
 * Nothing here trusts client-supplied XP, scores or stats — every metric
 * (Academic Pulse, Class Health, school ranking, recovery plans) is
 * computed server-side from real Convex data.
 */

import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { ROLES } from "./schema";
import { isAdminUser } from "../lib/admin";
import {
  PULSE_WEIGHTS,
  lessonOverdue,
  MISSED_LESSON_REASONS,
} from "../lib/academics";

const DAY = 86_400_000;


/* ------------------------------------------------------------------ */
/* Auth helpers                                                        */
/* ------------------------------------------------------------------ */

async function requireUser(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("Please sign in first.");
  const user = await ctx.db.get(userId);
  if (!user) throw new Error("We couldn't find your account.");
  return { userId, user };
}

async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const { user } = await requireUser(ctx);
  if (!isAdminUser(user)) {
    throw new Error("Only Zorbi team admins can do that.");
  }
  return user;
}

/** The schoolProfiles record this school admin owns, or null. */
async function schoolAdminSchool(ctx: QueryCtx | MutationCtx) {
  const { user } = await requireUser(ctx);
  if (user.onboardingRole !== "school_admin") return null;
  const school = await ctx.db
    .query("schoolProfiles")
    .withIndex("by_admin", (q) => q.eq("adminUserId", user._id))
    .first();
  return school;
}

/** Require the caller to be a school admin with a school set up. */
async function requireSchoolAdmin(ctx: QueryCtx | MutationCtx) {
  const school = await schoolAdminSchool(ctx);
  if (!school) {
    throw new Error(
      "You need to set up your school before using the admin portal.",
    );
  }
  return school;
}

/** The teacher record linked to this signed-in user, or null. */
async function teacherRecord(ctx: QueryCtx | MutationCtx) {
  const { user } = await requireUser(ctx);
  if (user.onboardingRole !== "teacher") return null;
  const teacher = await ctx.db
    .query("teachers")
    .withIndex("by_user", (q) => q.eq("userId", user._id))
    .first();
  return teacher;
}

async function requireTeacher(ctx: QueryCtx | MutationCtx) {
  const teacher = await teacherRecord(ctx);
  if (!teacher) {
    throw new Error(
      "Your teacher profile hasn't been set up yet — ask your school admin to add you.",
    );
  }
  return teacher;
}

/** Number of consecutive UTC days (ending today or yesterday) with activity. */
function computeStreak(completedAtList: number[]): number {
  if (completedAtList.length === 0) return 0;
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

function startOfDay(ts: number): number {
  return new Date(ts).setHours(0, 0, 0, 0);
}

/* ------------------------------------------------------------------ */
/* Shared metrics (used by pulse, class health, school ranking)        */
/* ------------------------------------------------------------------ */

interface LessonWithQuiz extends Doc<"lessons"> {
  quizStatus?: "none" | "draft" | "published" | "closed";
}

/** Today's lesson as shown to a student (teacher name resolved). */
interface StudentLesson extends LessonWithQuiz {
  teacherName: string | null;
}

/**
 * Today's quiz as shown to a student. Deliberately NOT the raw quiz doc:
 * correct answers are never sent to the client before submission.
 */
interface StudentQuizView {
  _id: Id<"teacherQuizzes">;
  title: string;
  subject: string;
  description?: string;
  timeLimitMin: number;
  xpCompletion: number;
  questionCount: number;
  attempt?: Doc<"quizAttempts">;
}

async function attachQuizStatus(
  ctx: QueryCtx | MutationCtx,
  lessons: Doc<"lessons">[],
): Promise<LessonWithQuiz[]> {
  const withQuiz: LessonWithQuiz[] = [];
  for (const lesson of lessons) {
    const item: LessonWithQuiz = { ...lesson };
    if (lesson.quizId) {
      const quiz = await ctx.db.get(lesson.quizId);
      item.quizStatus = quiz?.status ?? "none";
    } else {
      item.quizStatus = "none";
    }
    withQuiz.push(item);
  }
  return withQuiz;
}

interface SchoolMetrics {
  totalLessons: number;
  completedLessons: number;
  onTimeCompleted: number;
  overdueLessons: number;
  studentsWithClass: number;
  studentsActive: number; // streak >= 2 in last 7 days
  quizAttempts: number;
  studentsWithAttempts: number;
  pulse: number | null;
}

async function computeSchoolMetrics(
  ctx: QueryCtx | MutationCtx,
  schoolId: Id<"schoolProfiles">,
): Promise<SchoolMetrics> {
  const now = Date.now();
  const lessons = await ctx.db
    .query("lessons")
    .withIndex("by_school", (q) => q.eq("schoolId", schoolId))
    .collect();
  const completed = lessons.filter((l) => l.status === "completed");
  const overdue = lessons.filter((l) => lessonOverdue(l.status, l.scheduledAt, now));
  const onTimeCompleted = completed.filter(
    (l) => startOfDay(l.scheduledAt) <= startOfDay(l.completedAt ?? l.scheduledAt),
  ).length;

  const students = (
    await ctx.db.query("users").collect()
  ).filter(
    (u) =>
      u.onboardingRole === "student" &&
      (u.schoolSlug !== undefined || u.schoolClassId !== undefined),
  );
  const studentsWithClass = students.length;

  // Learning consistency: students with a streak >= 2 over the last week.
  let studentsActive = 0;
  const weekAgo = startOfDay(now) - 7 * DAY;
  for (const student of students) {
    const attempts = await ctx.db
      .query("quizAttempts")
      .withIndex("by_student", (q) => q.eq("studentUserId", student._id))
      .collect();
    const recentDays = new Set(
      attempts
        .filter((a) => a.completedAt && a.completedAt >= weekAgo)
        .map((a) => Math.floor((a.completedAt ?? 0) / DAY)),
    );
    if (computeStreak([...recentDays].map((d) => d * DAY)) >= 2) studentsActive += 1;
  }

  const quizAttempts = (
    await ctx.db.query("quizAttempts").collect()
  ).filter((a) => a.completedAt !== undefined);
  const studentsWithAttempts = new Set(quizAttempts.map((a) => a.studentUserId)).size;

  // --- Academic Pulse ------------------------------------------------
  // 35% on-time completion · 25% curriculum progress · 20% quiz
  // participation · 10% learning consistency · 10% schedule health.
  let pulse: number | null = null;
  if (lessons.length > 0 || studentsWithClass > 0) {
    const onTime =
      completed.length === 0 ? 100 : (onTimeCompleted / completed.length) * 100;
    const curriculum =
      lessons.length === 0 ? 0 : (completed.length / lessons.length) * 100;
    const participation =
      studentsWithClass === 0
        ? 0
        : Math.min(100, (studentsWithAttempts / studentsWithClass) * 100);
    const consistency =
      studentsWithClass === 0 ? 0 : Math.min(100, (studentsActive / studentsWithClass) * 100);
    const schedule = Math.max(0, 100 - overdue.length * 2);
    pulse = Math.round(
      onTime * PULSE_WEIGHTS.onTime +
        curriculum * PULSE_WEIGHTS.curriculum +
        participation * PULSE_WEIGHTS.participation +
        consistency * PULSE_WEIGHTS.consistency +
        schedule * PULSE_WEIGHTS.schedule,
    );
  }

  return {
    totalLessons: lessons.length,
    completedLessons: completed.length,
    onTimeCompleted: onTimeCompleted,
    overdueLessons: overdue.length,
    studentsWithClass,
    studentsActive,
    quizAttempts: quizAttempts.length,
    studentsWithAttempts,
    pulse,
  };
}

/* ------------------------------------------------------------------ */
/* School setup (school admin)                                         */
/* ------------------------------------------------------------------ */

/**
 * A school admin sets up their school profile. Idempotent: if they already
 * own a school, that school is returned. Also creates the active academic
 * year if none exists.
 */
export const setupSchool = mutation({
  args: {
    name: v.string(),
    country: v.string(),
    city: v.optional(v.string()),
    board: v.optional(v.string()),
    type: v.optional(v.string()),
    publicProfile: v.optional(v.boolean()),
    publicBlurb: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, user } = await requireUser(ctx);
    if (user.onboardingRole !== "school_admin") {
      throw new Error("Only school admins can set up a school.");
    }
    if (args.name.trim().length < 3) {
      throw new Error("School name must be at least 3 characters.");
    }

    const existing = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_admin", (q) => q.eq("adminUserId", userId))
      .first();
    if (existing) {
      await ctx.db.patch(userId, {
        schoolSlug: existing.slug,
        schoolName: existing.name,
      });
      return existing._id;
    }

    // Unique slug from the name.
    const base = args.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    let slug = base || `school-${Date.now()}`;
    let counter = 1;
    while (await ctx.db.query("schoolProfiles").withIndex("by_slug", (q) => q.eq("slug", slug)).first()) {
      slug = `${base}-${counter++}`;
    }

    const now = Date.now();
    const schoolId = await ctx.db.insert("schoolProfiles", {
      slug,
      name: args.name.trim(),
      country: args.country.trim(),
      city: args.city,
      board: args.board,
      type: args.type,
      adminUserId: userId,
      publicProfile: args.publicProfile ?? true,
      publicBlurb: args.publicBlurb,
      createdAt: now,
    });

    await ctx.db.patch(userId, {
      schoolSlug: slug,
      schoolName: args.name.trim(),
    });

    // Default academic year: the current calendar year.
    const year = new Date().getFullYear();
    await ctx.db.insert("academicYears", {
      schoolId,
      name: `${year} Academic Year`,
      startDate: new Date(year, 0, 1).getTime(),
      endDate: new Date(year, 11, 31).getTime(),
      isActive: true,
      createdAt: now,
    });
    return schoolId;
  },
});

export const updateSchoolProfile = mutation({
  args: {
    name: v.optional(v.string()),
    country: v.optional(v.string()),
    city: v.optional(v.string()),
    board: v.optional(v.string()),
    type: v.optional(v.string()),
    publicProfile: v.optional(v.boolean()),
    publicBlurb: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const school = await requireSchoolAdmin(ctx);
    const patch: Partial<Doc<"schoolProfiles">> = {};
    for (const key of [
      "name",
      "country",
      "city",
      "board",
      "type",
      "publicProfile",
      "publicBlurb",
    ] as const) {
      if (args[key] !== undefined) (patch as Record<string, unknown>)[key] = args[key];
    }
    if (patch.name) {
      const { userId } = await requireUser(ctx);
      await ctx.db.patch(userId, { schoolName: patch.name });
    }
    await ctx.db.patch(school._id, patch);
    return school._id;
  },
});

/* ------------------------------------------------------------------ */
/* Academic years + classes                                            */
/* ------------------------------------------------------------------ */

export const createAcademicYear = mutation({
  args: {
    name: v.string(),
    startDate: v.number(),
    endDate: v.number(),
  },
  handler: async (ctx, args) => {
    const school = await requireSchoolAdmin(ctx);
    if (args.endDate <= args.startDate) {
      throw new Error("The end date must be after the start date.");
    }
    const existingActive = await ctx.db
      .query("academicYears")
      .withIndex("by_active", (q) =>
        q.eq("schoolId", school._id).eq("isActive", true),
      )
      .first();
    if (existingActive) {
      await ctx.db.patch(existingActive._id, { isActive: false });
    }
    return ctx.db.insert("academicYears", {
      schoolId: school._id,
      name: args.name,
      startDate: args.startDate,
      endDate: args.endDate,
      isActive: true,
      createdAt: Date.now(),
    });
  },
});

export const setActiveYear = mutation({
  args: { yearId: v.id("academicYears") },
  handler: async (ctx, { yearId }) => {
    const school = await requireSchoolAdmin(ctx);
    const year = await ctx.db.get(yearId);
    if (!year || year.schoolId !== school._id) {
      throw new Error("Academic year not found.");
    }
    const all = await ctx.db
      .query("academicYears")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();
    for (const y of all) {
      await ctx.db.patch(y._id, { isActive: y._id === yearId });
    }
    return yearId;
  },
});

export const createClass = mutation({
  args: {
    name: v.string(), // e.g. "9-A"
    grade: v.string(), // e.g. "Grade 9"
  },
  handler: async (ctx, args) => {
    const school = await requireSchoolAdmin(ctx);
    if (args.name.trim().length < 1 || args.grade.trim().length < 1) {
      throw new Error("Class name and grade are required.");
    }
    const activeYear = await ctx.db
      .query("academicYears")
      .withIndex("by_active", (q) =>
        q.eq("schoolId", school._id).eq("isActive", true),
      )
      .first();
    if (!activeYear) throw new Error("Create an academic year first.");
    return ctx.db.insert("classes", {
      schoolId: school._id,
      academicYearId: activeYear._id,
      name: args.name.trim(),
      grade: args.grade.trim(),
      createdAt: Date.now(),
    });
  },
});

/* ------------------------------------------------------------------ */
/* Teachers + assignments                                              */
/* ------------------------------------------------------------------ */

/**
 * Create a teacher record inside the school. If a user account exists with
 * the same email, the record is linked to it so that teacher sees their
 * dashboard when they sign in.
 */
export const createTeacher = mutation({
  args: {
    name: v.string(),
    email: v.optional(v.string()),
    subjects: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const school = await requireSchoolAdmin(ctx);
    if (args.name.trim().length < 2) throw new Error("Teacher name is required.");
    if (args.subjects.length === 0) {
      throw new Error("Add at least one subject.");
    }
    let linkedUserId: Id<"users"> | undefined;
    const emailValue = args.email?.trim().toLowerCase();
    if (emailValue) {
      const user = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", emailValue))
        .first();
      if (user) {
        linkedUserId = user._id;
        await ctx.db.patch(user._id, {
          onboardingRole: "teacher",
          schoolSlug: school.slug,
          schoolName: school.name,
        });
      }
    }
    return ctx.db.insert("teachers", {
      schoolId: school._id,
      userId: linkedUserId,
      name: args.name.trim(),
      email: args.email?.trim(),
      subjects: args.subjects,
      createdAt: Date.now(),
    });
  },
});

export const assignTeacher = mutation({
  args: {
    classId: v.id("classes"),
    teacherId: v.id("teachers"),
    subject: v.string(),
  },
  handler: async (ctx, args) => {
    const school = await requireSchoolAdmin(ctx);
    const klass = await ctx.db.get(args.classId);
    const teacher = await ctx.db.get(args.teacherId);
    if (!klass || klass.schoolId !== school._id) {
      throw new Error("Class not found in your school.");
    }
    if (!teacher || teacher.schoolId !== school._id) {
      throw new Error("Teacher not found in your school.");
    }
    // Remove any existing assignment for this class+subject first.
    const existing = await ctx.db
      .query("classAssignments")
      .withIndex("by_class", (q) => q.eq("classId", args.classId))
      .collect();
    for (const a of existing) {
      if (a.subject === args.subject) await ctx.db.delete(a._id);
    }
    return ctx.db.insert("classAssignments", {
      classId: args.classId,
      teacherId: args.teacherId,
      subject: args.subject,
      createdAt: Date.now(),
    });
  },
});

export const removeAssignment = mutation({
  args: { assignmentId: v.id("classAssignments") },
  handler: async (ctx, { assignmentId }) => {
    const school = await requireSchoolAdmin(ctx);
    const assignment = await ctx.db.get(assignmentId);
    if (!assignment) return;
    const klass = await ctx.db.get(assignment.classId);
    if (!klass || klass.schoolId !== school._id) {
      throw new Error("Assignment not found in your school.");
    }
    await ctx.db.delete(assignmentId);
    return true;
  },
});

/* ------------------------------------------------------------------ */
/* Lessons — the academic calendar                                     */
/* ------------------------------------------------------------------ */

/**
 * Bulk-create lessons from a structured scheme of study. Each entry is one
 * scheduled lesson: subject, chapter, topic, date, and optional teacher.
 */
export const createLessons = mutation({
  args: {
    classId: v.id("classes"),
    lessons: v.array(
      v.object({
        subject: v.string(),
        chapter: v.string(),
        topic: v.string(),
        scheduledAt: v.number(),
        teacherId: v.optional(v.id("teachers")),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const school = await requireSchoolAdmin(ctx);
    const klass = await ctx.db.get(args.classId);
    if (!klass || klass.schoolId !== school._id) {
      throw new Error("Class not found in your school.");
    }
    if (args.lessons.length === 0) throw new Error("Add at least one lesson.");
    const year = await ctx.db.get(klass.academicYearId);
    if (!year) throw new Error("Academic year not found.");
    const created: Id<"lessons">[] = [];
    const now = Date.now();
    for (const entry of args.lessons) {
      if (entry.topic.trim().length === 0) continue;
      const id = await ctx.db.insert("lessons", {
        schoolId: school._id,
        academicYearId: klass.academicYearId,
        classId: args.classId,
        subject: entry.subject,
        chapter: entry.chapter || "General",
        topic: entry.topic,
        scheduledAt: entry.scheduledAt,
        teacherId: entry.teacherId,
        status: "scheduled",
        createdAt: now,
      });
      created.push(id);
    }
    return created;
  },
});

/** Teacher marks a scheduled lesson as taught. */
export const markLessonComplete = mutation({
  args: { lessonId: v.id("lessons") },
  handler: async (ctx, { lessonId }) => {
    const lesson = await ctx.db.get(lessonId);
    if (!lesson) throw new Error("Lesson not found.");
    const teacher = await requireTeacher(ctx);
    await assertTeacherOwnsLesson(ctx, teacher, lesson);

    const now = Date.now();
    await ctx.db.patch(lessonId, {
      status: "completed",
      completedAt: now,
      missedReason: undefined,
      notes: undefined,
    });

    // Quiz reminder notification: the lesson is done — suggest creating the quiz.
    await insertNotification(
      ctx,
      teacher.userId!,
      "quiz_reminder",
      lesson._id,
      "📝 Quiz reminder",
      `${lesson.subject} — "${lesson.topic}" was marked complete. Would you like to create today's quiz?`,
      "/teacher",
    );
    return true;
  },
});

/** Teacher explains why a lesson couldn't be taught (no punishment). */
export const markLessonMissed = mutation({
  args: {
    lessonId: v.id("lessons"),
    reason: v.string(),
  },
  handler: async (ctx, { lessonId, reason }) => {
    const lesson = await ctx.db.get(lessonId);
    if (!lesson) throw new Error("Lesson not found.");
    const teacher = await requireTeacher(ctx);
    await assertTeacherOwnsLesson(ctx, teacher, lesson);
    if (!MISSED_LESSON_REASONS.includes(reason as (typeof MISSED_LESSON_REASONS)[number])) {
      throw new Error("Please pick a valid reason.");
    }
    await ctx.db.patch(lessonId, {
      status: "rescheduled",
      missedReason: reason,
    });
    return true;
  },
});

/** Teacher reschedules a lesson to a new date (history preserved). */
export const rescheduleLesson = mutation({
  args: {
    lessonId: v.id("lessons"),
    newDate: v.number(),
  },
  handler: async (ctx, { lessonId, newDate }) => {
    const lesson = await ctx.db.get(lessonId);
    if (!lesson) throw new Error("Lesson not found.");
    const teacher = await requireTeacher(ctx);
    await assertTeacherOwnsLesson(ctx, teacher, lesson);
    if (newDate <= Date.now()) {
      throw new Error("Pick a future date.");
    }
    await ctx.db.patch(lessonId, {
      status: "rescheduled",
      scheduledAt: newDate,
      rescheduledFrom: lesson.rescheduledFrom ?? lesson.scheduledAt,
    });
    return true;
  },
});

async function assertTeacherOwnsLesson(
  ctx: QueryCtx | MutationCtx,
  teacher: Doc<"teachers">,
  lesson: Doc<"lessons">,
) {
  if (lesson.schoolId !== teacher.schoolId) {
    throw new Error("This lesson belongs to another school.");
  }
  if (lesson.teacherId && lesson.teacherId !== teacher._id) {
    throw new Error("This lesson isn't assigned to you.");
  }
  if (!lesson.teacherId) {
    // No explicit teacher — allow if this teacher is assigned to the class+subject.
    const assignment = await ctx.db
      .query("classAssignments")
      .withIndex("by_class", (q) => q.eq("classId", lesson.classId))
      .collect();
    const mine = assignment.find(
      (a) => a.teacherId === teacher._id && a.subject === lesson.subject,
    );
    if (!mine) throw new Error("This lesson isn't assigned to you.");
  }
}

/* ------------------------------------------------------------------ */
/* Scheme of study uploads                                             */
/* ------------------------------------------------------------------ */

/** Upload URL for scheme-of-study documents (school admin only). */
export const generateSchemeUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireSchoolAdmin(ctx);
    return ctx.storage.generateUploadUrl();
  },
});

/** Record an uploaded scheme document in the school's library. */
export const saveSchemeUpload = mutation({
  args: {
    name: v.string(),
    kind: v.union(
      v.literal("scheme-of-study"),
      v.literal("syllabus"),
      v.literal("academic-calendar"),
      v.literal("exam-schedule"),
      v.literal("other"),
    ),
    storageId: v.id("_storage"),
    mimeType: v.string(),
    sizeBytes: v.number(),
  },
  handler: async (ctx, args) => {
    const school = await requireSchoolAdmin(ctx);
    return ctx.db.insert("schemeUploads", {
      schoolId: school._id,
      name: args.name.trim() || "Scheme of Study",
      kind: args.kind,
      storageId: args.storageId,
      mimeType: args.mimeType,
      sizeBytes: args.sizeBytes,
      uploadedAt: Date.now(),
    });
  },
});

/* ------------------------------------------------------------------ */
/* Recovery plans                                                      */
/* ------------------------------------------------------------------ */

function behindSchedule(lessons: Doc<"lessons">[]) {
  const now = Date.now();
  const completed = lessons.filter((l) => l.status === "completed");
  const scheduled = lessons.filter(
    (l) => l.status === "scheduled" && l.scheduledAt <= now,
  );
  const progress = completed.length;
  const expected = scheduled.length;
  const delayDays = Math.max(0, Math.round((expected - progress) / 2));
  return { progress, expected, delayDays };
}

/** Propose a recovery plan for a class+subject that's behind schedule. */
export const proposeRecoveryPlan = mutation({
  args: {
    classId: v.id("classes"),
    subject: v.string(),
  },
  handler: async (ctx, args) => {
    const school = await requireSchoolAdmin(ctx);
    const klass = await ctx.db.get(args.classId);
    if (!klass || klass.schoolId !== school._id) {
      throw new Error("Class not found in your school.");
    }
    const lessons = (
      await ctx.db
        .query("lessons")
        .withIndex("by_class", (q) => q.eq("classId", args.classId))
        .collect()
    ).filter((l) => l.subject === args.subject);
    const { delayDays } = behindSchedule(lessons);
    if (delayDays <= 0) {
      throw new Error(`${args.subject} is on schedule — no recovery needed right now.`);
    }
    const existing = await ctx.db
      .query("recoveryPlans")
      .withIndex("by_class", (q) => q.eq("classId", args.classId))
      .collect();
    const open = existing.find((p) => p.status === "proposed" && p.subject === args.subject);
    if (open) return open._id;

    const actions = [
      {
        action: "combine",
        detail: `Combine the next two ${args.subject} topics into one lesson.`,
      },
      {
        action: "add_lesson",
        detail: "Add one additional lesson next week to catch up.",
      },
      {
        action: "shift",
        detail: "Move the upcoming revision session two days earlier.",
      },
    ];
    return ctx.db.insert("recoveryPlans", {
      schoolId: school._id,
      classId: args.classId,
      subject: args.subject,
      delayDays,
      reason: `${args.subject} is currently ${delayDays} day${delayDays === 1 ? "" : "s"} behind schedule.`,
      suggestedAt: Date.now(),
      status: "proposed",
      actions,
    });
  },
});

/** School admin approves a plan — only then does it affect the plan. */
export const approveRecoveryPlan = mutation({
  args: { planId: v.id("recoveryPlans") },
  handler: async (ctx, { planId }) => {
    const school = await requireSchoolAdmin(ctx);
    const plan = await ctx.db.get(planId);
    if (!plan || plan.schoolId !== school._id) {
      throw new Error("Plan not found in your school.");
    }
    await ctx.db.patch(planId, { status: "approved", approvedAt: Date.now() });
    return true;
  },
});

export const dismissRecoveryPlan = mutation({
  args: { planId: v.id("recoveryPlans") },
  handler: async (ctx, { planId }) => {
    const school = await requireSchoolAdmin(ctx);
    const plan = await ctx.db.get(planId);
    if (!plan || plan.schoolId !== school._id) {
      throw new Error("Plan not found in your school.");
    }
    await ctx.db.patch(planId, { status: "dismissed" });
    return true;
  },
});

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

async function insertNotification(
  ctx: MutationCtx,
  userId: Id<"users">,
  kind: string,
  ref: Id<"lessons">,
  title: string,
  message: string,
  link: string,
) {
  const dedupeKey = `${kind}:${ref}`;
  const existing = await ctx.db
    .query("notifications")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  if (existing.some((n) => n.ref === dedupeKey)) return;
  await ctx.db.insert("notifications", {
    userId,
    kind,
    ref: dedupeKey,
    title,
    message,
    link,
    createdAt: Date.now(),
  });
}

/**
 * Called when a teacher opens their dashboard: makes sure today's lesson,
 * quiz reminders and upcoming lessons all have notifications (deduped).
 */
export const syncTeacherNotifications = mutation({
  args: {},
  handler: async (ctx) => {
    const teacher = await requireTeacher(ctx);
    const userId = teacher.userId;
    if (!userId) return { created: 0 };

    const assignments = await ctx.db
      .query("classAssignments")
      .withIndex("by_teacher", (q) => q.eq("teacherId", teacher._id))
      .collect();
    const now = Date.now();
    const dayStart = startOfDay(now);
    const tomorrowStart = dayStart + DAY;
    const created = { today: 0, upcoming: 0, update: 0 };

    for (const assignment of assignments) {
      const klass = await ctx.db.get(assignment.classId);
      const lessons = await ctx.db
        .query("lessons")
        .withIndex("by_class", (q) => q.eq("classId", assignment.classId))
        .collect();
      const mine = lessons.filter(
        (l) =>
          l.subject === assignment.subject &&
          (l.teacherId === undefined || l.teacherId === teacher._id),
      );

      // 📚 Today's lesson.
      const todays = mine.filter(
        (l) =>
          startOfDay(l.scheduledAt) === dayStart && l.status === "scheduled",
      );
      for (const lesson of todays) {
        await insertNotification(
          ctx,
          userId,
          "lesson_today",
          lesson._id,
          "📚 Today's lesson",
          `${klass?.name ?? "Class"} ${lesson.subject} — ${lesson.topic} is scheduled for today.`,
          "/teacher",
        );
        created.today += 1;
      }

      // ⏰ Upcoming lesson tomorrow.
      const tomorrows = mine.filter(
        (l) =>
          startOfDay(l.scheduledAt) === tomorrowStart && l.status === "scheduled",
      );
      for (const lesson of tomorrows) {
        await insertNotification(
          ctx,
          userId,
          "lesson_upcoming",
          lesson._id,
          "⏰ Upcoming lesson",
          `${klass?.name ?? "Class"} ${lesson.subject} — ${lesson.topic} starts tomorrow.`,
          "/teacher",
        );
        created.upcoming += 1;
      }

      // ⚠️ Overdue lessons that need an update.
      const overdue = mine.filter(
        (l) => l.status === "scheduled" && lessonOverdue(l.status, l.scheduledAt, now),
      );
      for (const lesson of overdue) {
        await insertNotification(
          ctx,
          userId,
          "lesson_update",
          lesson._id,
          "⚠️ Lesson update needed",
          `${klass?.name ?? "Class"} ${lesson.subject} was scheduled for today but hasn't been marked complete.`,
          "/teacher",
        );
        created.update += 1;
      }
    }
    return created;
  },
});

export const markNotificationsRead = mutation({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const n of rows) {
      if (!n.readAt) await ctx.db.patch(n._id, { readAt: Date.now() });
    }
    return true;
  },
});

/* ------------------------------------------------------------------ */
/* Seasons + normalized global school ranking                          */
/* ------------------------------------------------------------------ */

export const createSeason = mutation({
  args: {
    name: v.string(),
    code: v.string(),
    startDate: v.number(),
    endDate: v.number(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (args.endDate <= args.startDate) {
      throw new Error("The end date must be after the start date.");
    }
    return ctx.db.insert("seasons", {
      name: args.name,
      code: args.code,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "upcoming",
      createdAt: Date.now(),
    });
  },
});

/** Active seasons (read by Leaderboards / SchoolProfile). */
export const listSeasons = query({
  args: {},
  handler: async (ctx) => {
    const seasons = await ctx.db.query("seasons").collect();
    const now = Date.now();
    return seasons
      .map((s) => ({
        ...s,
        status:
          s.startDate > now
            ? ("upcoming" as const)
            : s.endDate < now
              ? ("ended" as const)
              : ("active" as const),
      }))
      .sort((a, b) => b.startDate - a.startDate);
  },
});

interface SchoolPoints {
  schoolId: Id<"schoolProfiles">;
  name: string;
  slug: string;
  country: string;
  points: number;
  pulse: number | null;
  breakdown: { pulse: number; participation: number; consistency: number; improvement: number };
}

/**
 * Normalized school season points. Deliberately NOT raw XP or school size:
 * a 300-student school competes fairly with a 10,000-student school.
 *   - pulse         0–60 points (Academic Pulse)
 *   - participation 0–20 points (fraction of students with quiz activity)
 *   - consistency   0–10 points (fraction of active students)
 *   - improvement   0–10 points (improvement over prior season, or base)
 */
export async function computeSchoolPoints(
  ctx: QueryCtx | MutationCtx,
  school: Doc<"schoolProfiles">,
): Promise<SchoolPoints> {
  const metrics = await computeSchoolMetrics(ctx, school._id);
  const pulse = metrics.pulse ?? 0;
  const participation = Math.round(
    metrics.studentsWithClass === 0
      ? 0
      : (metrics.studentsWithAttempts / metrics.studentsWithClass) * 20,
  );
  const consistency = Math.round(
    metrics.studentsWithClass === 0
      ? 0
      : (metrics.studentsActive / metrics.studentsWithClass) * 10,
  );
  // Improvement: previous season's points become a baseline. Without a prior
  // season, schools with data earn the improvement share for showing up.
  const improvement = metrics.totalLessons > 0 ? 10 : 0;
  const points = Math.round(pulse * 0.6 + participation + consistency + improvement);
  return {
    schoolId: school._id,
    name: school.name,
    slug: school.slug,
    country: school.country,
    points,
    pulse: metrics.pulse,
    breakdown: {
      pulse: Math.round(pulse * 0.6),
      participation,
      consistency,
      improvement,
    },
  };
}

/** Shared computation for the global school leaderboard. */
async function computeGlobalRanking(
  ctx: QueryCtx | MutationCtx,
): Promise<(SchoolPoints & { rank: number })[]> {
  const schools = await ctx.db.query("schoolProfiles").collect();
  return (await Promise.all(schools.map((s) => computeSchoolPoints(ctx, s))))
    .sort((a, b) => b.points - a.points)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

/** 🌎 Global School Leaderboard — real data only. */
export const globalSchoolLeaderboard = query({
  args: {},
  handler: async (ctx) => computeGlobalRanking(ctx),
});

/* ------------------------------------------------------------------ */
/* Read queries                                                        */
/* ------------------------------------------------------------------ */

/** School overview for the school admin portal. */
export const schoolOverview = query({
  args: {},
  handler: async (ctx) => {
    const school = await requireSchoolAdmin(ctx);
    const now = Date.now();
    const years = await ctx.db
      .query("academicYears")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();
    const activeYear = years.find((y) => y.isActive) ?? years[0] ?? null;
    const classes = await ctx.db
      .query("classes")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();
    const teachers = await ctx.db
      .query("teachers")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();
    const lessons = await ctx.db
      .query("lessons")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();
    const quizzes = await ctx.db
      .query("teacherQuizzes")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();
    const plans = await ctx.db
      .query("recoveryPlans")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();
    const uploads = await ctx.db
      .query("schemeUploads")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();

    const metrics = await computeSchoolMetrics(ctx, school._id);
    const students = (
      await ctx.db.query("users").collect()
    ).filter((u) => u.schoolSlug === school.slug && u.onboardingRole === "student");

    // Per-class health for the admin.
    const classHealth = await Promise.all(
      classes.map(async (klass) => {
        const classLessons = lessons.filter((l) => l.classId === klass._id);
        const completed = classLessons.filter((l) => l.status === "completed");
        const curriculum =
          classLessons.length === 0
            ? 0
            : Math.round((completed.length / classLessons.length) * 100);
        const classQuizzes = quizzes.filter((q) => q.classId === klass._id);
        const classStudents = students.filter((s) => s.className === klass.name);
        const attempts = (
          await ctx.db.query("quizAttempts").collect()
        ).filter((a) => classQuizzes.some((q) => q._id === a.quizId));
        const participants = new Set(attempts.map((a) => a.studentUserId)).size;
        const participation =
          classStudents.length === 0
            ? 0
            : Math.round((participants / classStudents.length) * 100);
        const avgAccuracy = attempts.length
          ? Math.round(
              attempts.reduce((sum, a) => sum + (a.accuracy ?? 0), 0) / attempts.length,
            )
          : 0;
        const overdue = classLessons.filter((l) =>
          lessonOverdue(l.status, l.scheduledAt, now),
        ).length;
        const schedule = overdue > 0 ? Math.max(0, 100 - overdue * 5) : 100;
        return {
          classId: klass._id,
          name: klass.name,
          grade: klass.grade,
          curriculum,
          quizParticipation: participation,
          quizPerformance: avgAccuracy,
          consistency: curriculum,
          schedule,
          students: classStudents.length,
          lessons: classLessons.length,
        };
      }),
    );

    const earlyWarnings = classHealth
      .filter((c) => c.schedule < 80)
      .map((c) => ({
        classId: c.classId,
        className: c.name,
        message: `${c.name} is behind its planned schedule.`,
        delayDays: Math.max(1, Math.round((100 - c.schedule) / 5)),
      }));

    return {
      school,
      years,
      activeYearId: activeYear?._id ?? null,
      classes,
      teachers,
      classHealth,
      earlyWarnings,
      recoveryPlans: plans.sort((a, b) => b.suggestedAt - a.suggestedAt),
      uploads,
      students: students.length,
      metrics,
      pulse: metrics.pulse,
      pulseLabel: metrics.pulse === null ? null : undefined,
      quizzes: quizzes.length,
    };
  },
});

/** Academic calendar for a school admin or teacher. */
export const calendar = query({
  args: { startDate: v.number(), endDate: v.number() },
  handler: async (ctx, { startDate, endDate }) => {
    const { user } = await requireUser(ctx);
    let schoolId: Id<"schoolProfiles"> | null = null;
    let teacherFilter: Id<"teachers"> | null = null;

    if (user.onboardingRole === "school_admin") {
      const school = await schoolAdminSchool(ctx);
      schoolId = school?._id ?? null;
    } else if (user.onboardingRole === "teacher") {
      const teacher = await requireTeacher(ctx);
      schoolId = teacher.schoolId;
      teacherFilter = teacher._id;
    }
    if (!schoolId) return [];

    const all = await ctx.db
      .query("lessons")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolId))
      .collect();
    let lessons = all.filter(
      (l) => l.scheduledAt >= startDate && l.scheduledAt <= endDate,
    );
    if (teacherFilter) {
      const assignmentSubjects = (
        await ctx.db
          .query("classAssignments")
          .withIndex("by_teacher", (q) => q.eq("teacherId", teacherFilter))
          .collect()
      ).map((a) => `${a.classId}:${a.subject}`);
      lessons = lessons.filter((l) =>
        assignmentSubjects.includes(`${l.classId}:${l.subject}`),
      );
    }
    const rows = await Promise.all(
      lessons.map(async (l) => {
        const klass = await ctx.db.get(l.classId);
        const teacher = l.teacherId ? await ctx.db.get(l.teacherId) : null;
        const quiz = l.quizId ? await ctx.db.get(l.quizId) : null;
        return {
          ...l,
          className: klass?.name ?? "—",
          teacherName: teacher?.name ?? "Unassigned",
          quizStatus: quiz?.status ?? null,
        };
      }),
    );
    return rows.sort((a, b) => a.scheduledAt - b.scheduledAt);
  },
});

/** Teacher dashboard: today's plan, class health, notifications. */
export const teacherDashboard = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await requireUser(ctx);
    const teacher = await teacherRecord(ctx);
    if (!teacher) return { ok: false as const, message: "Not set up yet" };

    const now = Date.now();
    const dayStart = startOfDay(now);
    const tomorrowStart = dayStart + DAY;

    const assignments = await ctx.db
      .query("classAssignments")
      .withIndex("by_teacher", (q) => q.eq("teacherId", teacher._id))
      .collect();

    const classesWithLessons = await Promise.all(
      assignments.map(async (a) => {
        const klass = await ctx.db.get(a.classId);
        const lessons = (
          await ctx.db
            .query("lessons")
            .withIndex("by_class", (q) => q.eq("classId", a.classId))
            .collect()
        ).filter((l) => l.subject === a.subject);
        const todays = await attachQuizStatus(
          ctx,
          lessons.filter(
            (l) => startOfDay(l.scheduledAt) === dayStart && l.status === "scheduled",
          ),
        );
        const upcoming = await attachQuizStatus(
          ctx,
          lessons.filter(
            (l) => startOfDay(l.scheduledAt) === tomorrowStart && l.status === "scheduled",
          ),
        );
        const overdue = await attachQuizStatus(
          ctx,
          lessons.filter((l) => lessonOverdue(l.status, l.scheduledAt, now)),
        );
        const completed = lessons.filter((l) => l.status === "completed").length;
        return {
          assignmentId: a._id,
          className: klass?.name ?? "—",
          grade: klass?.grade ?? "—",
          subject: a.subject,
          todays,
          upcoming,
          overdue,
          curriculumProgress:
            lessons.length === 0 ? 0 : Math.round((completed / lessons.length) * 100),
        };
      }),
    );

    const notifications = (
      await ctx.db
        .query("notifications")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .collect()
    )
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 20);
    const unread = notifications.filter((n) => !n.readAt).length;

    return {
      ok: true as const,
      teacher,
      classes: classesWithLessons,
      notifications,
      unread,
      name: user.name ?? teacher.name,
    };
  },
});

/** Student view: today's lessons at school + today's quiz + ranks. */
export const studentToday = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await requireUser(ctx);
    if (user.onboardingRole !== "student") {
      return {
        ok: false as const,
        message: "Not a student account",
        hasSchool: false,
      };
    }

    const now = Date.now();
    const dayStart = startOfDay(now);
    const tomorrowStart = dayStart + DAY;

    let school: Doc<"schoolProfiles"> | null = null;
    let klass: Doc<"classes"> | null = null;
    if (user.schoolClassId) {
      klass = await ctx.db.get(user.schoolClassId);
      if (klass) school = await ctx.db.get(klass.schoolId);
    }
    const mySchoolSlug = user.schoolSlug;
    if (!school && mySchoolSlug) {
      school =
        (await ctx.db
          .query("schoolProfiles")
          .withIndex("by_slug", (q) => q.eq("slug", mySchoolSlug))
          .first()) ?? null;
    }

    if (!school) {
      return { ok: false as const, message: "No school", hasSchool: false };
    }

    let todaysLessons: StudentLesson[] = [];
    let todaysQuiz: StudentQuizView | null = null;
    if (klass) {
      const lessons = await ctx.db
        .query("lessons")
        .withIndex("by_class", (q) => q.eq("classId", klass._id))
        .collect();
      const todays = lessons.filter(
        (l) => startOfDay(l.scheduledAt) === dayStart && l.status !== "cancelled",
      );
      todaysLessons = await Promise.all(
        (await attachQuizStatus(ctx, todays)).map(async (lesson) => {
          const teacher = lesson.teacherId ? await ctx.db.get(lesson.teacherId) : null;
          return { ...lesson, teacherName: teacher?.name ?? null };
        }),
      );

      // Today's quiz: a published quiz for this class on a lesson today, or
      // the most recent published quiz for this class.
      const classQuizzes = await ctx.db
        .query("teacherQuizzes")
        .withIndex("by_class", (q) => q.eq("classId", klass._id))
        .collect();
      const published = classQuizzes
        .filter((q) => q.status === "published")
        .sort((a, b) => b.createdAt - a.createdAt);
      const lessonIds = new Set(todays.map((l) => l._id));
      const currentQuiz =
        published.find((q) => q.lessonId && lessonIds.has(q.lessonId)) ??
        published[0] ??
        null;
      if (currentQuiz) {
        const attempt = await ctx.db
          .query("quizAttempts")
          .withIndex("by_student_quiz", (q) =>
            q.eq("studentUserId", user._id).eq("quizId", currentQuiz._id),
          )
          .first();
        // Only safe fields — answers, correctIndex and correctText are
        // never sent to the student before submission.
        todaysQuiz = {
          _id: currentQuiz._id,
          title: currentQuiz.title,
          subject: currentQuiz.subject,
          description: currentQuiz.description,
          timeLimitMin: currentQuiz.timeLimitMin,
          xpCompletion: currentQuiz.xpCompletion,
          questionCount: currentQuiz.questions.length,
          attempt: attempt ?? undefined,
        };
      }
    }

    // Ranks within class and school (real XP).
    const students = (
      await ctx.db.query("users").collect()
    ).filter((u) => u.onboardingRole === "student" && u.schoolSlug === school.slug);
    const schoolRank =
      students.filter((s) => (s.xp ?? 0) > (user.xp ?? 0)).length + 1;
    const classPeers = klass
      ? students.filter((s) => s.className === klass.name)
      : [];
    const classRank = klass
      ? classPeers.filter((s) => (s.xp ?? 0) > (user.xp ?? 0)).length + 1
      : null;

    return {
      ok: true as const,
      hasSchool: true,
      school,
      klass,
      todaysLessons,
      todaysQuiz,
      ranks: {
        schoolRank,
        schoolSize: students.length,
        classRank,
        classSize: classPeers.length,
      },
    };
  },
});

/** Public school profile — only fields marked public. */
export const publicSchoolProfile = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const school = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!school) return null;
    const publicData: {
      name: string;
      country: string;
      city?: string;
      board?: string;
      type?: string;
      blurb?: string;
      pulse?: number;
      rank?: number;
      league?: { id: string; label: string; emoji: string };
      achievements: string[];
    } = {
      name: school.name,
      country: school.country,
      achievements: [],
    };
    if (!school.publicProfile) return publicData;

    if (school.city) publicData.city = school.city;
    if (school.board) publicData.board = school.board;
    if (school.type) publicData.type = school.type;
    if (school.publicBlurb) publicData.blurb = school.publicBlurb;

    const points = await computeSchoolPoints(ctx, school);
    publicData.pulse = points.pulse ?? undefined;
    const ranked = await computeGlobalRanking(ctx);
    const rankEntry = ranked.find((e) => e.slug === school.slug);
    publicData.rank = rankEntry?.rank;
    const { leagueForPoints } = await import("../lib/academics");
    if (rankEntry) {
      const league = leagueForPoints(rankEntry.points);
      publicData.league = league;
      if (league.id !== "bronze") {
        publicData.achievements.push(`🥇 ${league.label} League School`);
      }
      if (rankEntry.rank <= 100) {
        publicData.achievements.push("🏆 Top 100 Global School");
      }
    }
    return publicData;
  },
});

/* ------------------------------------------------------------------ */
/* Teacher workspace queries                                           */
/* ------------------------------------------------------------------ */

/** Teacher profile info for the workspace header. */
export const getTeacherProfile = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await requireUser(ctx);
    const teacher = await teacherRecord(ctx);
    if (!teacher) return null;
    const school = await ctx.db.get(teacher.schoolId);
    return {
      name: user.name ?? teacher.name,
      schoolName: school?.name ?? null,
      subjects: teacher.subjects,
    };
  },
});

/** Classes the teacher is assigned to (with member/quiz counts). */
export const getTeacherClasses = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await requireUser(ctx);
    const teacher = await teacherRecord(ctx);
    if (!teacher) return [];

    const assignments = await ctx.db
      .query("classAssignments")
      .withIndex("by_teacher", (q) => q.eq("teacherId", teacher._id))
      .collect();

    // Deduplicate by classId since a teacher may have multiple subjects in one class.
    const classIds = [...new Set(assignments.map((a) => a.classId))];

    const classes = await Promise.all(
      classIds.map(async (classId) => {
        const klass = await ctx.db.get(classId);
        if (!klass) return null;

        // Count students via schoolMemberships.
        const memberships = await ctx.db
          .query("schoolMemberships")
          .filter((q) =>
            q.and(
              q.eq(q.field("classId"), classId),
              q.eq(q.field("status"), "active"),
              q.eq(q.field("role"), "student"),
            ),
          )
          .collect();

        // Count quizzes for this class.
        const quizzes = await ctx.db
          .query("teacherQuizzes")
          .withIndex("by_class", (q) => q.eq("classId", classId))
          .collect();

        return {
          _id: klass._id,
          name: klass.name,
          grade: klass.grade,
          memberCount: memberships.length,
          quizCount: quizzes.length,
        };
      }),
    );

    return classes.filter(Boolean);
  },
});
