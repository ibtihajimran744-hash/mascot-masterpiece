/**
 * Zorbi competitions — shared constants and helpers used by the frontend
 * (pages) and the Convex backend (validation, scoring, achievements) so the
 * two can never drift.
 */

export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const COMPETITION_CATEGORIES = [
  "Weekly Challenge",
  "Sprint",
  "Quiz Battle",
  "Olympiad",
  "Flash Quiz",
] as const;

export const COMPETITION_STATUSES = [
  "draft",
  "upcoming",
  "live",
  "completed",
  "cancelled",
] as const;
export type CompetitionStatus = (typeof COMPETITION_STATUSES)[number];

export interface CompetitionQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

/**
 * The stored status is the admin-controlled lifecycle (draft / upcoming /
 * cancelled). "live" and "completed" are derived from the dates at read time
 * so competitions auto-transition without any scheduled job.
 */
export function effectiveStatus(
  status: CompetitionStatus,
  startAt: number,
  endAt: number,
  now = Date.now(),
): CompetitionStatus {
  if (status === "draft" || status === "cancelled") return status;
  if (now < startAt) return "upcoming";
  if (now < endAt) return "live";
  return "completed";
}

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */

export interface AchievementDef {
  key: string;
  label: string;
  emoji: string;
  description: string;
}

export const ACHIEVEMENTS: Record<string, AchievementDef> = {
  "first-competition": {
    key: "first-competition",
    label: "First Competition",
    emoji: "🏆",
    description: "Complete your first competition.",
  },
  "perfect-score": {
    key: "perfect-score",
    label: "Perfect Score",
    emoji: "🎯",
    description: "Answer every single question correctly.",
  },
  champion: {
    key: "champion",
    label: "Competition Champion",
    emoji: "👑",
    description: "Finish first in a competition.",
  },
  "top-3": {
    key: "top-3",
    label: "Top 3 Finish",
    emoji: "🥉",
    description: "Finish inside the top 3 of a competition.",
  },
  "top-10": {
    key: "top-10",
    label: "Top 10 Finish",
    emoji: "🏅",
    description: "Finish inside the top 10 of a competition.",
  },
  "competitions-5": {
    key: "competitions-5",
    label: "5 Competitions Completed",
    emoji: "🚀",
    description: "Complete 5 competitions.",
  },
  "competitions-10": {
    key: "competitions-10",
    label: "10 Competitions Completed",
    emoji: "⚡",
    description: "Complete 10 competitions.",
  },
  "subject-master": {
    key: "subject-master",
    label: "Subject Master",
    emoji: "🧠",
    description: "Complete a competition in one of your main subjects.",
  },
  "streak-3": {
    key: "streak-3",
    label: "3-Day Streak",
    emoji: "🔥",
    description: "Complete challenges 3 days in a row.",
  },
  "xp-500": {
    key: "xp-500",
    label: "500 XP Earned",
    emoji: "💎",
    description: "Earn 500 total XP across Zorbi.",
  },
};

/* ------------------------------------------------------------------ */
/* Daily mission                                                       */
/* ------------------------------------------------------------------ */

/** How many challenges a student should complete per day. */
export const MISSION_DAILY_TARGET = 2;

export interface Mission {
  title: string;
  detail: string;
  target: number;
}

/**
 * Personalize "Today's Mission" from the student's onboarding profile so it
 * never feels copy-pasted. Falls back to a generic but motivating mission.
 */
export function missionForProfile(input: {
  primaryGoal?: string;
  primarySubjects?: string[];
  subjects?: string[];
}): Mission {
  const subject =
    input.primarySubjects?.[0] ?? input.subjects?.[0] ?? undefined;
  if (input.primaryGoal === "exams") {
    return {
      title: "Complete today's exam-prep challenge",
      detail: "Stay sharp — your exams won't wait for you.",
      target: MISSION_DAILY_TARGET,
    };
  }
  if (subject) {
    return {
      title: `Complete a ${subject} challenge`,
      detail: "Picked from the subjects in your learning profile.",
      target: MISSION_DAILY_TARGET,
    };
  }
  return {
    title: "Complete 2 learning challenges",
    detail: "Keep your streak alive and climb the leaderboard.",
    target: MISSION_DAILY_TARGET,
  };
}

/** Level title shown on the dashboard for a given level. */
export function levelTitle(level: number): string {
  if (level <= 1) return "New Learner";
  if (level <= 3) return "Rising Student";
  if (level <= 6) return "Focused Learner";
  if (level <= 10) return "Subject Explorer";
  if (level <= 15) return "Challenge Seeker";
  if (level <= 25) return "Scholar";
  return "Zorbi Master";
}

/** XP needed to go from the given xp to the next level (1 level per 500 XP). */
export function xpProgress(xp: number): {
  level: number;
  intoLevel: number;
  levelSpan: number;
  pct: number;
} {
  const level = Math.floor(xp / 500) + 1;
  const intoLevel = xp - (level - 1) * 500;
  return { level, intoLevel, levelSpan: 500, pct: Math.min(100, Math.round((intoLevel / 500) * 100)) };
}
