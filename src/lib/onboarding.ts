/**
 * Zorbi student onboarding — the single source of truth for the wizard's
 * options and the gamified XP reward. Shared by the frontend (wizard UI)
 * and the Convex backend (validation + XP award) so they can never drift.
 */

/** XP awarded once, server-side, for completing the student onboarding. */
export const ONBOARDING_XP = 50;

/** Bump when the onboarding flow changes so returning users can be re-onboarded. */
export const ONBOARDING_VERSION = 1;

/** Level curve — matches the demo leaderboard convention (1 level per 500 XP). */
export function levelForXp(xp: number): number {
  return Math.floor(xp / 500) + 1;
}

export interface OnboardingRole {
  id: "student" | "teacher" | "school_admin";
  emoji: string;
  label: string;
  description: string;
}

export const ONBOARDING_ROLES: OnboardingRole[] = [
  {
    id: "student",
    emoji: "🎓",
    label: "Student",
    description: "I'm here to learn and improve.",
  },
  {
    id: "teacher",
    emoji: "👨‍🏫",
    label: "Teacher",
    description: "I help students learn.",
  },
  {
    id: "school_admin",
    emoji: "🏫",
    label: "School Admin",
    description: "I'm setting up Zorbi for my school.",
  },
];

export const CLASS_OPTIONS = [
  "9th",
  "10th",
  "11th",
  "12th",
  "College / University",
  "Other",
] as const;

/** Optional extra detail when "College / University" is chosen. */
export const COLLEGE_YEARS = [
  "1st year",
  "2nd year",
  "3rd year",
  "4th year",
  "Postgraduate",
] as const;

export const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "English",
  "Urdu",
  "Business",
  "Economics",
  "History",
  "Geography",
  "Statistics",
  "Art",
  "Other",
] as const;

/** Maximum number of "main subjects" a student can focus on. */
export const MAX_PRIMARY_SUBJECTS = 3;

export interface LearningGoal {
  id: string;
  emoji: string;
  label: string;
}

export const LEARNING_GOALS: LearningGoal[] = [
  { id: "grades", emoji: "🏆", label: "Get better grades" },
  { id: "habit", emoji: "🔥", label: "Build a study habit" },
  { id: "understanding", emoji: "🧠", label: "Actually understand what I'm learning" },
  { id: "exams", emoji: "📚", label: "Prepare for exams" },
  { id: "ahead", emoji: "🚀", label: "Get ahead of my class" },
  { id: "university", emoji: "🎓", label: "Prepare for university" },
];

export interface Quest {
  id: string;
  emoji: string;
  label: string;
  description: string;
}

export const QUESTS: Quest[] = [
  {
    id: "master-subject",
    emoji: "🧠",
    label: "Master a Subject",
    description: "Build your understanding from the ground up.",
  },
  {
    id: "build-streak",
    emoji: "🔥",
    label: "Build a Streak",
    description: "Make learning a daily habit.",
  },
  {
    id: "climb-leaderboard",
    emoji: "🏆",
    label: "Climb the Leaderboard",
    description: "Compete with classmates and friends.",
  },
  {
    id: "prepare-exams",
    emoji: "🎯",
    label: "Prepare for Exams",
    description: "Turn exam preparation into a mission.",
  },
];

export function questLabel(id: string): string {
  return QUESTS.find((q) => q.id === id)?.label ?? id;
}

export function goalLabel(id: string): string {
  return LEARNING_GOALS.find((g) => g.id === id)?.label ?? id;
}
