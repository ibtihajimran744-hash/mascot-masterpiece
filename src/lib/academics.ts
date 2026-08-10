/**
 * Zorbi Academic OS — shared constants and helpers.
 *
 * Single source of truth shared by the frontend (dashboards, portals) and
 * the Convex backend (pulse calculation, XP rules, leagues) so the two can
 * never drift.
 */

/* ------------------------------------------------------------------ */
/* Lessons                                                             */
/* ------------------------------------------------------------------ */

export const LESSON_STATUSES = [
  "scheduled",
  "completed",
  "rescheduled",
  "cancelled",
] as const;
export type LessonStatus = (typeof LESSON_STATUSES)[number];

/**
 * Derived display state for a lesson. "needs_update" means the scheduled
 * date has passed without completion or explanation — the teacher is asked
 * to mark it taught / explain why not.
 */
export type LessonDisplayStatus =
  | "completed"
  | "in_progress"
  | "scheduled"
  | "rescheduled"
  | "cancelled"
  | "needs_update";

export function lessonDisplayStatus(
  status: LessonStatus,
  scheduledAt: number,
  now = Date.now(),
): LessonDisplayStatus {
  if (status === "completed") return "completed";
  if (status === "rescheduled") return "rescheduled";
  if (status === "cancelled") return "cancelled";
  const dayStart = new Date(now).setHours(0, 0, 0, 0);
  const lessonDay = new Date(scheduledAt).setHours(0, 0, 0, 0);
  if (lessonDay < dayStart) return "needs_update";
  if (lessonDay === dayStart) return "in_progress";
  return "scheduled";
}

export const LESSON_STATUS_META: Record<
  LessonDisplayStatus,
  { label: string; dot: string; chip: string }
> = {
  completed: {
    label: "Completed",
    dot: "bg-emerald-500",
    chip: "bg-emerald-500/10 text-emerald-600",
  },
  in_progress: {
    label: "In Progress",
    dot: "bg-amber-500",
    chip: "bg-amber-500/10 text-amber-600",
  },
  scheduled: {
    label: "Scheduled",
    dot: "bg-[#5b7fd4]",
    chip: "bg-[#7ea2ff]/10 text-[#5b7fd4]",
  },
  rescheduled: {
    label: "Rescheduled",
    dot: "bg-red-500",
    chip: "bg-red-500/10 text-red-600",
  },
  cancelled: {
    label: "Cancelled",
    dot: "bg-muted-foreground",
    chip: "bg-muted text-muted-foreground",
  },
  needs_update: {
    label: "Needs Update",
    dot: "bg-orange-500",
    chip: "bg-orange-500/10 text-orange-600",
  },
};

/** Reasons a teacher could give for not teaching a scheduled lesson. */
export const MISSED_LESSON_REASONS = [
  "School event",
  "Teacher unavailable",
  "Exam",
  "Holiday",
  "Students unavailable",
  "Weather / emergency",
  "Other",
] as const;

/* ------------------------------------------------------------------ */
/* Quiz XP rules                                                       */
/* ------------------------------------------------------------------ */

/** Default XP configuration when a teacher creates a quiz. */
export const QUIZ_XP_DEFAULTS = {
  completion: 50, // XP for finishing the assigned quiz
  highScore: 25, // bonus for ≥ 70% accuracy
  perfect: 50, // bonus for 100% accuracy
} as const;

/** Accuracy threshold for the high-score bonus. */
export const QUIZ_HIGH_SCORE_ACCURACY = 70;

/**
 * Daily cap on XP a student can earn from teacher quizzes, so students
 * can't farm XP by churning through quizzes. Enforced server-side.
 */
export const QUIZ_DAILY_XP_CAP = 150;

export const QUIZ_QUESTION_TYPES = ["mcq", "truefalse", "short"] as const;
export type QuizQuestionType = (typeof QUIZ_QUESTION_TYPES)[number];

export const QUIZ_DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
export type QuizDifficulty = (typeof QUIZ_DIFFICULTIES)[number];

/* ------------------------------------------------------------------ */
/* School leagues                                                      */
/* ------------------------------------------------------------------ */

export interface League {
  id: "bronze" | "silver" | "gold" | "diamond" | "elite";
  label: string;
  emoji: string;
  minPoints: number;
  color: string;
}

/**
 * League thresholds are based on season points (normalized performance),
 * never on school size or raw XP.
 */
export const LEAGUES: League[] = [
  { id: "bronze", label: "Bronze", emoji: "🥉", minPoints: 0, color: "text-[#b08d57]" },
  { id: "silver", label: "Silver", emoji: "🥈", minPoints: 250, color: "text-[#9aa5b5]" },
  { id: "gold", label: "Gold", emoji: "🥇", minPoints: 500, color: "text-[#c9a227]" },
  { id: "diamond", label: "Diamond", emoji: "💎", minPoints: 800, color: "text-[#5fb3c9]" },
  { id: "elite", label: "Global Elite", emoji: "🌎", minPoints: 1200, color: "text-[#7ea2ff]" },
];

export function leagueForPoints(points: number): League {
  let league = LEAGUES[0];
  for (const candidate of LEAGUES) {
    if (points >= candidate.minPoints) league = candidate;
  }
  return league;
}

/* ------------------------------------------------------------------ */
/* Academic pulse                                                      */
/* ------------------------------------------------------------------ */

/**
 * Academic Pulse — how closely a school is keeping up with its own plan.
 *
 * Calculated server-side from real data only. Components (0–100):
 *   35%  On-time completion — lessons completed on or before their date.
 *   25%  Curriculum progress — completed lessons / total scheduled.
 *   20%  Quiz participation  — students attempting assigned quizzes.
 *   10%  Learning consistency— students with a streak ≥ 2 (capped).
 *   10%  Schedule health     — 100 minus penalty for overdue lessons.
 *
 * If a school has no academic data the pulse is null (the UI shows an
 * empty state, never a made-up number). The score deliberately does not
 * scale with student count.
 */
export const PULSE_WEIGHTS = {
  onTime: 0.35,
  curriculum: 0.25,
  participation: 0.2,
  consistency: 0.1,
  schedule: 0.1,
} as const;

export function pulseStatus(pulse: number): {
  label: string;
  emoji: string;
  chip: string;
} {
  if (pulse >= 80) return { label: "On Track", emoji: "🟢", chip: "bg-emerald-500/10 text-emerald-600" };
  if (pulse >= 60) return { label: "Needs Attention", emoji: "🟡", chip: "bg-amber-500/10 text-amber-600" };
  return { label: "At Risk", emoji: "🔴", chip: "bg-red-500/10 text-red-600" };
}

/* ------------------------------------------------------------------ */
/* Class health                                                        */
/* ------------------------------------------------------------------ */

export const CLASS_HEALTH_METRICS = [
  "curriculum",
  "quizParticipation",
  "quizPerformance",
  "consistency",
  "schedule",
] as const;
export type ClassHealthMetric = (typeof CLASS_HEALTH_METRICS)[number];

/* ------------------------------------------------------------------ */
/* Teacher achievements                                                */
/* ------------------------------------------------------------------ */

export interface TeacherAchievement {
  key: string;
  label: string;
  emoji: string;
  description: string;
}

export const TEACHER_ACHIEVEMENTS: TeacherAchievement[] = [
  {
    key: "teacher-streak-30",
    label: "30-Day Teaching Streak",
    emoji: "📚",
    description: "Taught scheduled lessons 30 days in a row.",
  },
  {
    key: "quizzes-100",
    label: "100 Quizzes Created",
    emoji: "📝",
    description: "Created 100 quizzes for your classes.",
  },
  {
    key: "always-on-schedule",
    label: "Always On Schedule",
    emoji: "⚡",
    description: "10 lessons completed on time in a row.",
  },
  {
    key: "class-champion",
    label: "Class Champion",
    emoji: "🏆",
    description: "Your class reached the top of the school leaderboard.",
  },
  {
    key: "student-progress-leader",
    label: "Student Progress Leader",
    emoji: "🌟",
    description: "Most improved student in your school is in your class.",
  },
];

/* ------------------------------------------------------------------ */
/* Scheme of study kinds                                               */
/* ------------------------------------------------------------------ */

export const SCHEME_KINDS = [
  { id: "scheme-of-study", label: "Scheme of Study" },
  { id: "syllabus", label: "Syllabus" },
  { id: "academic-calendar", label: "Academic Calendar" },
  { id: "exam-schedule", label: "Exam Schedule" },
  { id: "other", label: "Other" },
] as const;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Whether a lesson is considered overdue (needs teacher action). */
export function lessonOverdue(status: LessonStatus, scheduledAt: number, now = Date.now()): boolean {
  return (
    status === "scheduled" &&
    new Date(scheduledAt).setHours(0, 0, 0, 0) < new Date(now).setHours(0, 0, 0, 0)
  );
}

/** Short label for a date, e.g. "Aug 10". */
export function shortDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/** Full label, e.g. "Monday, Aug 10". */
export function fullDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

/** Subject emoji, consistent with the competitions page. */
export function subjectEmoji(subject: string): string {
  if (subject === "Mathematics") return "📐";
  if (subject === "Physics") return "🔬";
  if (subject === "Chemistry") return "🧪";
  if (subject === "Biology") return "🧬";
  if (subject === "Computer Science") return "💻";
  if (subject === "English") return "📖";
  if (subject === "Urdu") return "🖋️";
  if (subject === "Economics") return "📈";
  if (subject === "History") return "🏛️";
  if (subject === "Geography") return "🌍";
  if (subject === "Art") return "🎨";
  return "📚";
}
