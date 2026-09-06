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
  id: "student" | "parent" | "teacher" | "school_admin" | "counsellor" | "other";
  emoji: string;
  label: string;
  description: string;
}

export const ONBOARDING_ROLES: OnboardingRole[] = [
  {
    id: "student",
    emoji: "🎓",
    label: "Student",
    description: "Learning and growing",
  },
  {
    id: "parent",
    emoji: "👨‍👩‍👧",
    label: "Parent or guardian",
    description: "Supporting my child's learning journey",
  },
  {
    id: "teacher",
    emoji: "👨‍🏫",
    label: "Teacher or educator",
    description: "Helping students learn and progress",
  },
  {
    id: "school_admin",
    emoji: "🏫",
    label: "School admin or owner",
    description: "Running an educational institution",
  },
  {
    id: "counsellor",
    emoji: "🧭",
    label: "Education counsellor",
    description: "Guiding students toward opportunities",
  },
  {
    id: "other",
    emoji: "🌟",
    label: "Other",
    description: "Community member or supporter",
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

export const EDUCATION_LEVELS = [
  "Primary / Middle (Grades 1-8)",
  "Matric / Secondary",
  "O-Levels (Cambridge)",
  "FSc / Intermediate",
  "A-Levels (Cambridge)",
  "IB (International Baccalaureate)",
  "Undergraduate / University",
  "Other",
] as const;

export const STUDY_INTERESTS = [
  "Computer Science & AI",
  "Medicine & Pre-Med",
  "Engineering (Civil/Mechanical/Electrical)",
  "Business & Entrepreneurship",
  "Economics & Finance",
  "Law & Public Policy",
  "Natural Sciences",
  "Arts & Humanities",
  "Social Sciences & Psychology",
] as const;

export const ACADEMIC_CHALLENGES = [
  "Time management & consistency",
  "Understanding difficult exam concepts",
  "Exam anxiety & test-taking strategy",
  "Lack of personalized feedback & practice",
  "Balancing multiple school subjects",
  "Math and problem-solving fundamentals",
] as const;

export const TARGET_COUNTRIES = [
  "Pakistan",
  "United States",
  "United Kingdom",
  "Canada",
  "Germany / Europe",
  "Australia",
  "Turkey",
  "Middle East (UAE, Qatar, Saudi Arabia)",
  "Malaysia / Singapore",
] as const;

export const PARENT_GOALS = [
  "Monitor and guide academic progress",
  "Build daily disciplined study habits",
  "Prepare for upcoming board/entry exams",
  "Access quality vetted tutors and practice",
  "Improve confidence in weak subjects",
] as const;

export const PARENT_CONCERNS = [
  "Falling behind in school concepts",
  "Balancing screen time with study",
  "Exam stress and mental pressure",
  "Lack of regular academic feedback",
  "Finding reliable exam-focused resources",
] as const;

export const TEACHER_ROLES = [
  "Subject Teacher",
  "Head of Department (HOD)",
  "Private Tutor / Instructor",
  "Lecturer / College Professor",
  "Academic Coordinator",
] as const;

export const TEACHER_GOALS = [
  "Track student comprehension in real time",
  "Assign targeted practice and homework",
  "Prepare classes for board and Cambridge exams",
  "Automate feedback and save grading time",
  "Remediate struggling students early",
] as const;

export const TEACHER_CHALLENGES = [
  "Differentiating for varied learning paces",
  "High grading workload and feedback delays",
  "Student engagement and motivation",
  "Tracking individual learning gaps across large classes",
] as const;

export const INSTITUTION_TYPES = [
  "Private School",
  "Public / Semi-Government School",
  "Higher Secondary College",
  "International / Cambridge School",
  "School Network / Franchise",
  "Tuition Academy / Institute",
] as const;

export const CURRICULUMS = [
  "Cambridge International (CAIE O/A Levels)",
  "Federal Board (FBISE)",
  "Punjab Board (BISE Lahore, Rawalpindi, etc.)",
  "Sindh Board (BISE Karachi, Hyderabad, etc.)",
  "KPK / Balochistan Board (BISE)",
  "International Baccalaureate (IB)",
  "American High School Diploma",
  "Edexcel International",
] as const;

export const STAFF_CATEGORIES = [
  "Science & Laboratory",
  "Mathematics",
  "English & Languages",
  "Social Sciences & Humanities",
  "Computer Science & IT",
  "Academic Leadership & Admin",
  "Student Support & Counselling",
] as const;

export const COUNSELLING_AREAS = [
  "Undergraduate University Admissions",
  "Career Assessment & Mentoring",
  "Study Abroad & Visa Guidance",
  "Subject Selection & Stream Planning",
  "Scholarship & Financial Aid Coaching",
  "Standardized Testing (SAT, IELTS, ACT)",
] as const;

