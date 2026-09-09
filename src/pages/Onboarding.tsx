import { api } from "@/convex/_generated/api";
import { BlobMascot } from "@/components/mascot/BlobMascot";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { SCHOOLS } from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";
import {
  CLASS_OPTIONS,
  COLLEGE_YEARS,
  LEARNING_GOALS,
  MAX_PRIMARY_SUBJECTS,
  ONBOARDING_ROLES,
  ONBOARDING_XP,
  QUESTS,
  SUBJECTS,
  EDUCATION_LEVELS,
  STUDY_INTERESTS,
  ACADEMIC_CHALLENGES,
  TARGET_COUNTRIES,
  goalLabel,
  type OnboardingRole,
} from "@/lib/onboarding";
import {
  ParentStep2,
  ParentStep3,
  ParentStep4,
  TeacherStep2,
  TeacherStep3,
  TeacherStep4,
  SchoolAdminStep2,
  SchoolAdminStep3,
  SchoolAdminStep4,
  CounsellorStep2,
  CounsellorStep3,
  CounsellorStep4,
  OtherStep2,
  OtherStep3,
  OtherStep4,
  StudentStep2,
} from "@/components/onboarding/RoleSteps";
import type { Doc } from "@/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { animate, AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  GraduationCap,
  Loader2,
  PartyPopper,
  Rocket,
  Search,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { toast } from "sonner";

type RoleId = OnboardingRole["id"];

interface Answers {
  onboardingRole?: RoleId;
  name?: string;
  email?: string;
  country?: string;
  city?: string;
  phone?: string;
  referralCode?: string;

  // Student fields
  schoolSlug?: string;
  schoolName?: string;
  pendingSchoolName?: string;
  pendingSchoolWebsite?: string;
  educationLevel?: string;
  className?: string;
  subjects: string[];
  primarySubjects: string[];
  learningGoals: string[];
  primaryGoal?: string;
  biggestChallenge?: string;
  studyInterests?: string[];
  targetCountries?: string[];
  initialQuest?: string;

  // Parent fields
  childName?: string;
  childSchool?: string;
  childEducationLevel?: string;
  childClass?: string;
  childrenCount?: number;
  biggestConcern?: string;

  // Teacher fields
  teachingRole?: string;
  subjectsTaught?: string[];
  educationLevelsTaught?: string[];
  studentsTaughtCount?: number;
  yearsExperience?: number;
  institutionName?: string;
  institutionWebsite?: string;

  // School Admin fields
  institutionRole?: string;
  institutionType?: string;
  institutionAddress?: string;
  curriculum?: string;
  educationLevelsOffered?: string[];
  studentCount?: number;
  teachingStaffCount?: number;
  totalStaffCount?: number;
  staffRoleCategories?: string[];
  schoolContactEmail?: string;
  schoolGoals?: string;
  institutionalChallenge?: string;
  preferredSlug?: string;
  schoolDescription?: string;
  foundingPartnerInterest?: boolean;

  // Counsellor fields
  organizationName?: string;
  organizationWebsite?: string;
  counsellingArea?: string;
  studentsSupportedCount?: number;
  targetRegions?: string[];

  // Other fields
  educationRelationship?: string;
  joinReason?: string;
}

type PersistFn = (next: Partial<Answers>, nextStep?: number) => Promise<boolean>;

const EMPTY_ANSWERS: Answers = {
  subjects: [],
  primarySubjects: [],
  learningGoals: [],
  country: "Pakistan",
};

function seedAnswers(user: Doc<"users"> | null | undefined): Answers {
  return {
    onboardingRole: user?.onboardingRole as RoleId | undefined,
    name: user?.name || undefined,
    email: user?.email || undefined,
    country: user?.country || "Pakistan",
    city: user?.city || undefined,
    phone: user?.phone || undefined,
    referralCode: user?.referralCode || undefined,

    schoolSlug: user?.schoolSlug || undefined,
    schoolName: user?.schoolName || user?.institutionName || undefined,
    educationLevel: user?.educationLevel || undefined,
    className: user?.className || undefined,
    subjects: user?.subjects ?? [],
    primarySubjects: user?.primarySubjects ?? [],
    learningGoals: user?.learningGoals ?? [],
    primaryGoal: user?.primaryGoal,
    biggestChallenge: user?.biggestChallenge || undefined,
    studyInterests: user?.studyInterests ?? [],
    targetCountries: user?.targetCountries ?? [],
    initialQuest: user?.initialQuest,

    childName: user?.childName || undefined,
    childSchool: user?.childSchool || undefined,
    childEducationLevel: user?.childEducationLevel || undefined,
    childClass: user?.childClass || undefined,
    childrenCount: user?.childrenCount || 1,
    biggestConcern: user?.biggestConcern || undefined,

    teachingRole: user?.teachingRole || undefined,
    subjectsTaught: user?.subjectsTaught ?? [],
    educationLevelsTaught: user?.educationLevelsTaught ?? [],
    studentsTaughtCount: user?.studentsTaughtCount || undefined,
    yearsExperience: user?.yearsExperience || undefined,
    institutionName: user?.institutionName || undefined,
    institutionWebsite: user?.institutionWebsite || undefined,

    institutionRole: user?.institutionRole || undefined,
    institutionType: user?.institutionType || undefined,
    institutionAddress: user?.institutionAddress || undefined,
    curriculum: user?.curriculum || undefined,
    educationLevelsOffered: user?.educationLevelsOffered ?? [],
    studentCount: user?.studentCount || undefined,
    teachingStaffCount: user?.teachingStaffCount || undefined,
    totalStaffCount: user?.totalStaffCount || undefined,
    staffRoleCategories: user?.staffRoleCategories ?? [],
    schoolContactEmail: user?.schoolContactEmail || undefined,
    schoolGoals: user?.schoolGoals || undefined,
    institutionalChallenge: user?.institutionalChallenge || undefined,
    preferredSlug: user?.preferredSlug || undefined,
    schoolDescription: user?.schoolDescription || undefined,
    foundingPartnerInterest: user?.foundingPartnerInterest ?? true,

    organizationName: user?.organizationName || undefined,
    organizationWebsite: user?.organizationWebsite || undefined,
    counsellingArea: user?.counsellingArea || undefined,
    studentsSupportedCount: user?.studentsSupportedCount || undefined,
    targetRegions: user?.targetRegions ?? [],

    educationRelationship: user?.educationRelationship || undefined,
    joinReason: user?.joinReason || undefined,
  };
}

/** Resume the wizard at the first question the user hasn't answered yet. */
function seedStep(user: Doc<"users"> | null | undefined): number {
  if (!user?.onboardingRole) return 1;
  const role = user.onboardingRole;
  if (role === "student") {
    if (!user.name || !user.city || !user.country) return 2;
    if (!user.schoolSlug && !user.schoolName) return 3;
    if (!user.className || !user.educationLevel) return 4;
    if (!user.subjects?.length || !user.primarySubjects?.length || !user.studyInterests?.length) return 5;
    if (!user.learningGoals?.length || !user.primaryGoal || !user.biggestChallenge || !user.targetCountries?.length) return 6;
    return 7;
  }
  // For non-student roles (4 steps total):
  if (!user.city || !user.country) return 2;
  if (role === "parent" && (!user.childName || !user.childSchool)) return 3;
  if (role === "teacher" && (!user.teachingRole || !user.subjectsTaught?.length)) return 3;
  if (role === "school_admin" && (!user.curriculum || !user.studentCount)) return 3;
  if (role === "counsellor" && (!user.counsellingArea || !user.targetRegions?.length)) return 3;
  if (role === "other" && (!user.educationRelationship || !user.joinReason)) return 3;
  return 4;
}

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function ProgressBar({ step, total = 6 }: { step: number; total?: number }) {
  return (
    <div className="flex w-full items-center gap-1.5" aria-hidden>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={`h-1 flex-1 rounded-full transition-colors duration-500 ${
            i < step ? "bg-[#5b7fd4]" : "bg-border"
          }`}
        />
      ))}
    </div>
  );
}

function StepHeader({
  step,
  total = 6,
  title,
  subtitle,
}: {
  step: number;
  total?: number;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="text-center">
      <p className="eyebrow">
        Step {Math.min(step, total)} of {total}
      </p>
      <motion.h1
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl"
      >
        {title}
      </motion.h1>
      <motion.p
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="mx-auto mt-3 max-w-md text-pretty text-sm leading-6 text-muted-foreground sm:text-base"
      >
        {subtitle}
      </motion.p>
    </div>
  );
}

function SelectableCard({
  selected,
  onClick,
  emoji,
  title,
  description,
}: {
  selected: boolean;
  onClick: () => void;
  emoji?: string;
  title: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group relative flex w-full cursor-pointer items-start gap-4 rounded-2xl border p-5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-foreground/5 ${
        selected
          ? "border-[#4a6fd6] bg-[#5b7fd4]/5 shadow-md shadow-[#5b7fd4]/10"
          : "border-border/80 bg-card hover:border-foreground/25"
      }`}
    >
      {emoji && (
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted text-xl">
          {emoji}
        </span>
      )}
      <span className="flex-1">
        <span className="block text-base font-semibold tracking-tight">
          {title}
        </span>
        {description && (
          <span className="mt-1 block text-sm leading-6 text-muted-foreground">
            {description}
          </span>
        )}
      </span>
      <span
        className={`mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
          selected
            ? "border-transparent bg-[#4a6fd6] text-white"
            : "border-border/80 bg-background text-transparent group-hover:border-foreground/30"
        }`}
      >
        <Check className="size-3.5" />
      </span>
    </button>
  );
}

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
        selected
          ? "border-foreground bg-foreground text-background"
          : "border-border/80 bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
      {message}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Wizard                                                              */
/* ------------------------------------------------------------------ */

export default function Onboarding() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  const saveProgress = useMutation(api.onboarding.saveOnboardingProgress);
  const completeOnboarding = useMutation(api.onboarding.completeOnboarding);

  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const [step, setStep] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Non-student roles get routed to their own existing flows — this blocks
  // the reactive "onboarding completed → dashboard" redirect mid-flight.
  const [roleDestination, setRoleDestination] = useState<string | null>(null);
  const [otherDraft, setOtherDraft] = useState("");
  const [xpDisplay, setXpDisplay] = useState(0);

  // Hydrate the wizard from server-side progress once the user loads, so a
  // refresh mid-onboarding resumes where they left off.
  useEffect(() => {
    if (hydrated || !user) return;
    setAnswers(seedAnswers(user));
    setStep(seedStep(user));
    setHydrated(true);
  }, [user, hydrated]);

  // Celebration XP counter on the final screen.
  useEffect(() => {
    if (step !== 6) return;
    const controls = animate(0, ONBOARDING_XP, {
      duration: 1.1,
      ease: "easeOut",
      onUpdate: (v) => setXpDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [step]);

  if (!isLoading && user?.onboardingCompleted && !roleDestination) {
    return <Navigate to="/app" replace />;
  }

  if (isLoading || !user || !hydrated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  /** Merge local answers, persist them, and optionally advance. */
  async function persist(next: Partial<Answers>, nextStep?: number) {
    const merged = { ...answers, ...next };
    setAnswers(merged);
    setError(null);
    setSaving(true);
    try {
      await saveProgress({ ...merged });
      if (nextStep !== undefined) setStep(nextStep);
      return true;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't save your progress — please try again.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  const totalSteps = answers.onboardingRole && answers.onboardingRole !== "student" ? 4 : 7;

  async function handleRoleSelect(role: RoleId) {
    await persist({ onboardingRole: role }, 2);
  }

  async function handleRoleComplete(roleData: Partial<Answers>) {
    setSaving(true);
    setError(null);
    const merged = { ...answers, ...roleData };
    setAnswers(merged);
    const destination =
      merged.onboardingRole === "teacher"
        ? "/tutors/workspace"
        : merged.onboardingRole === "school_admin"
          ? (merged.foundingPartnerInterest !== false ? "/founding-schools" : "/school/admin")
          : merged.onboardingRole === "counsellor"
            ? "/campus-partners/dashboard"
            : "/app";
    // Prevent the reactive user query from briefly sending a completed
    // profile to /app before the role-specific destination is navigated to.
    setRoleDestination(destination);
    try {
      await completeOnboarding({
        ...merged,
        onboardingRole: merged.onboardingRole || "student",
      });
      toast.success("Profile setup complete!");
      navigate(destination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't finish setting up — please try again.",
      );
      setSaving(false);
    }
  }

  async function handleEnterZorbi() {
    if (!answers.initialQuest) {
      setError("Pick your first quest to begin — it'll shape your dashboard.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await completeOnboarding({
        ...answers,
        onboardingRole: "student",
      });
      navigate("/app");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't finish setting up — please try again.",
      );
      setSaving(false);
    }
  }

  const firstName = user.name?.trim().split(" ")[0];

  /* ------------------------------- Welcome ------------------------------- */
  if (step === 0) {
    return (
      <Shell totalSteps={totalSteps}>
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center text-center"
        >
          <motion.div variants={fadeUp} className="h-48 w-48 sm:h-60 sm:w-60">
            <BlobMascot className="h-full w-full" />
          </motion.div>
          <motion.h1
            variants={fadeUp}
            className="mt-8 text-balance text-4xl font-bold tracking-tight sm:text-5xl"
          >
            Welcome to Zorbi 👋
          </motion.h1>
          <motion.p
            variants={fadeUp}
            className="mt-4 text-pretty text-base leading-7 text-muted-foreground sm:text-lg"
          >
            Let's build your learning profile.
          </motion.p>
          <motion.p variants={fadeUp} className="mt-2 text-sm text-muted-foreground">
            This takes about a minute.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-10">
            <Button
              size="lg"
              className="cursor-pointer px-8"
              onClick={() => setStep(1)}
            >
              Let's Go
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </motion.div>
        </motion.div>
      </Shell>
    );
  }

  /* --------------------------------- Role -------------------------------- */
  if (step === 1) {
    return (
      <Shell
        showBack={false}
        onBack={() => setStep(0)}
        progress={step}
        totalSteps={totalSteps}
        saving={saving}
      >
        <StepHeader
          step={step}
          total={totalSteps}
          title="First things first…"
          subtitle="What brings you to Zorbi?"
        />
        <ErrorNote message={error} />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mt-10 grid gap-3.5"
        >
          {ONBOARDING_ROLES.map((role) => (
            <motion.div key={role.id} variants={fadeUp}>
              <SelectableCard
                selected={answers.onboardingRole === role.id}
                onClick={() => handleRoleSelect(role.id)}
                emoji={role.emoji}
                title={role.label}
                description={role.description}
              />
            </motion.div>
          ))}
        </motion.div>
        <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
          Each role receives a tailored setup experience designed for their academic needs.
        </p>
      </Shell>
    );
  }

  /* ---------------------- Non-Student Step 2 ----------------------- */
  if (answers.onboardingRole && answers.onboardingRole !== "student" && step === 2) {
    const roleMeta: Record<string, { title: string; subtitle: string }> = {
      parent: { title: "Guardian Details", subtitle: "Tell us about yourself so we can personalize updates." },
      teacher: { title: "Educator Details", subtitle: "Connect your school and teaching credentials." },
      school_admin: { title: "Administrator & Institution Details", subtitle: "Official details for your school or network." },
      counsellor: { title: "Counsellor Details", subtitle: "Your professional background and organization." },
      other: { title: "Personal Details", subtitle: "Tell us a bit about yourself." },
    };
    const { title, subtitle } = roleMeta[answers.onboardingRole] || { title: "Details", subtitle: "Complete your profile." };
    return (
      <Shell onBack={() => setStep(1)} progress={2} totalSteps={totalSteps} saving={saving}>
        <StepHeader step={2} total={totalSteps} title={title} subtitle={subtitle} />
        <ErrorNote message={error} />
        {answers.onboardingRole === "parent" && <ParentStep2 answers={answers} persist={persist} saving={saving} />}
        {answers.onboardingRole === "teacher" && <TeacherStep2 answers={answers} persist={persist} saving={saving} />}
        {answers.onboardingRole === "school_admin" && <SchoolAdminStep2 answers={answers} persist={persist} saving={saving} />}
        {answers.onboardingRole === "counsellor" && <CounsellorStep2 answers={answers} persist={persist} saving={saving} />}
        {answers.onboardingRole === "other" && <OtherStep2 answers={answers} persist={persist} saving={saving} />}
      </Shell>
    );
  }

  /* ---------------------- Non-Student Step 3 ----------------------- */
  if (answers.onboardingRole && answers.onboardingRole !== "student" && step === 3) {
    const roleMeta: Record<string, { title: string; subtitle: string }> = {
      parent: { title: "Child's Information", subtitle: "Current academic stage and school." },
      teacher: { title: "Teaching Profile", subtitle: "Subjects, education levels, and experience." },
      school_admin: { title: "Academic & Staff Structure", subtitle: "Curriculum and student/staff numbers." },
      counsellor: { title: "Counselling Scope", subtitle: "Focus areas and student demographics." },
      other: { title: "Education Relationship", subtitle: "Your purpose and background with learning." },
    };
    const { title, subtitle } = roleMeta[answers.onboardingRole] || { title: "Profile", subtitle: "Your details." };
    return (
      <Shell onBack={() => setStep(2)} progress={3} totalSteps={totalSteps} saving={saving}>
        <StepHeader step={3} total={totalSteps} title={title} subtitle={subtitle} />
        <ErrorNote message={error} />
        {answers.onboardingRole === "parent" && <ParentStep3 answers={answers} persist={persist} saving={saving} />}
        {answers.onboardingRole === "teacher" && <TeacherStep3 answers={answers} persist={persist} saving={saving} />}
        {answers.onboardingRole === "school_admin" && <SchoolAdminStep3 answers={answers} persist={persist} saving={saving} />}
        {answers.onboardingRole === "counsellor" && <CounsellorStep3 answers={answers} persist={persist} saving={saving} />}
        {answers.onboardingRole === "other" && <OtherStep3 answers={answers} persist={persist} saving={saving} />}
      </Shell>
    );
  }

  /* ---------------------- Non-Student Step 4 ----------------------- */
  if (answers.onboardingRole && answers.onboardingRole !== "student" && step >= 4) {
    const roleMeta: Record<string, { title: string; subtitle: string }> = {
      parent: { title: "Goals & Concerns", subtitle: "What matters most for your child's learning?" },
      teacher: { title: "Teaching Goals & Challenges", subtitle: "How Zorbi can best support your classroom." },
      school_admin: { title: "School Goals & Founding Program", subtitle: "Complete your school's setup." },
      counsellor: { title: "Goals & Practice Vision", subtitle: "How you plan to guide your students." },
      other: { title: "Aspirations on Zorbi", subtitle: "What you hope to accomplish." },
    };
    const { title, subtitle } = roleMeta[answers.onboardingRole] || { title: "Final Step", subtitle: "Complete setup." };
    return (
      <Shell onBack={() => setStep(3)} progress={4} totalSteps={totalSteps} saving={saving}>
        <StepHeader step={4} total={totalSteps} title={title} subtitle={subtitle} />
        <ErrorNote message={error} />
        {answers.onboardingRole === "parent" && <ParentStep4 answers={answers} onComplete={handleRoleComplete} saving={saving} />}
        {answers.onboardingRole === "teacher" && <TeacherStep4 answers={answers} onComplete={handleRoleComplete} saving={saving} />}
        {answers.onboardingRole === "school_admin" && <SchoolAdminStep4 answers={answers} onComplete={handleRoleComplete} saving={saving} />}
        {answers.onboardingRole === "counsellor" && <CounsellorStep4 answers={answers} onComplete={handleRoleComplete} saving={saving} />}
        {answers.onboardingRole === "other" && <OtherStep4 answers={answers} onComplete={handleRoleComplete} saving={saving} />}
      </Shell>
    );
  }

  /* ---------------------- Student Step 2 (Identity) ----------------------- */
  if (step === 2 && (!answers.onboardingRole || answers.onboardingRole === "student")) {
    return (
      <Shell onBack={() => setStep(1)} progress={2} totalSteps={totalSteps} saving={saving}>
        <StepHeader
          step={2}
          total={totalSteps}
          title="Tell us about yourself"
          subtitle="Your name and location help personalize your Zorbi learning profile."
        />
        <ErrorNote message={error} />
        <StudentStep2 answers={answers} persist={persist} saving={saving} />
      </Shell>
    );
  }

  /* -------------------------------- School ------------------------------- */
  if (step === 3) {
    return (
      <Shell onBack={() => setStep(2)} progress={step} totalSteps={totalSteps} saving={saving}>
        <StepHeader
          step={step}
          total={totalSteps}
          title="Where do you study?"
          subtitle="Search for your school. If it's on Zorbi, you'll join through it."
        />
        <ErrorNote message={error} />
        <SchoolStep answers={answers} persist={persist} saving={saving} />
      </Shell>
    );
  }

  /* -------------------------------- Class -------------------------------- */
  if (step === 4) {
    const continueClass = () => {
      if (answers.className === "Other") {
        void persist(
          { className: `Other — ${otherDraft.trim() || "not specified"}` },
          5,
        );
      } else {
        void persist({}, 5);
      }
    };

    return (
      <Shell onBack={() => setStep(3)} progress={step} totalSteps={totalSteps} saving={saving}>
        <StepHeader
          step={step}
          total={totalSteps}
          title="What class are you in?"
          subtitle="This helps Zorbi pitch lessons at the right level."
        />
        <ErrorNote message={error} />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3"
        >
          {CLASS_OPTIONS.map((option) => {
            const selected =
              answers.className === option ||
              (option === "College / University" &&
                answers.className?.startsWith("College")) ||
              (option === "Other" && answers.className?.startsWith("Other"));
            return (
              <motion.div key={option} variants={fadeUp}>
                <SelectableCard
                  selected={!!selected}
                  onClick={() => {
                    if (option === "Other") {
                      setOtherDraft("");
                      void persist({ className: "Other" });
                      return;
                    }
                    const value =
                      option === "College / University"
                        ? "College / University"
                        : `Grade ${option.replace("th", "")}`;
                    void persist({ className: value });
                  }}
                  title={option}
                />
              </motion.div>
            );
          })}
        </motion.div>

        {/* College / University detail */}
        <AnimatePresence>
          {answers.className?.startsWith("College") && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-8"
            >
              <p className="text-sm font-medium">Which year are you in?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {COLLEGE_YEARS.map((year) => (
                  <Chip
                    key={year}
                    selected={answers.className === `College · ${year}`}
                    onClick={() => void persist({ className: `College · ${year}` })}
                  >
                    {year}
                  </Chip>
                ))}
              </div>
            </motion.div>
          )}
          {answers.className === "Other" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-8"
            >
              <p className="text-sm font-medium">Tell us a little more (optional)</p>
              <Input
                className="mt-3 h-11"
                placeholder="e.g. Homeschool · Gap year · Adult learner"
                value={otherDraft}
                onChange={(e) => setOtherDraft(e.target.value)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Education Level */}
        <div className="mt-8">
          <p className="text-sm font-medium">Education System / Level</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {EDUCATION_LEVELS.map((lvl) => (
              <Chip
                key={lvl}
                selected={answers.educationLevel === lvl}
                onClick={() => void persist({ educationLevel: lvl })}
              >
                {lvl}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mt-10 flex justify-center">
          <Button
            className="cursor-pointer px-8"
            disabled={!answers.className || !answers.educationLevel || saving}
            onClick={continueClass}
          >
            {saving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <ArrowRight className="mr-2 size-4" />
            )}
            Continue
          </Button>
        </div>
      </Shell>
    );
  }

  /* ------------------------------- Subjects ------------------------------ */
  if (step === 5) {
    const canContinue =
      answers.subjects.length > 0 &&
      answers.primarySubjects.length > 0 &&
      (answers.studyInterests?.length ?? 0) > 0;

    const toggleSubject = (subject: string) => {
      const subjects = answers.subjects.includes(subject)
        ? answers.subjects.filter((s) => s !== subject)
        : [...answers.subjects, subject];
      const primarySubjects = answers.primarySubjects.filter(
        (s) => s !== subject,
      );
      void persist({ subjects, primarySubjects });
    };

    const togglePrimary = (subject: string) => {
      if (answers.primarySubjects.includes(subject)) {
        void persist({
          primarySubjects: answers.primarySubjects.filter((s) => s !== subject),
        });
        return;
      }
      if (answers.primarySubjects.length >= MAX_PRIMARY_SUBJECTS) {
        setError(`Pick up to ${MAX_PRIMARY_SUBJECTS} main subjects.`);
        return;
      }
      void persist({ primarySubjects: [...answers.primarySubjects, subject] });
    };

    return (
      <Shell onBack={() => setStep(4)} progress={step} totalSteps={totalSteps} saving={saving}>
        <StepHeader
          step={step}
          total={totalSteps}
          title="What are you studying?"
          subtitle="Pick everything you're learning this year — your AI tutor will use this to personalize help."
        />
        <ErrorNote message={error} />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mt-10"
        >
          <motion.p variants={fadeUp} className="text-sm font-medium">
            All your subjects
          </motion.p>
          <motion.div variants={fadeUp} className="mt-3 flex flex-wrap gap-2">
            {SUBJECTS.map((subject) => (
              <Chip
                key={subject}
                selected={answers.subjects.includes(subject)}
                onClick={() => toggleSubject(subject)}
              >
                {subject}
              </Chip>
            ))}
          </motion.div>

          {answers.subjects.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-10"
            >
              <p className="text-sm font-medium">
                Pick your main subjects{" "}
                <span className="text-muted-foreground">
                  (up to {MAX_PRIMARY_SUBJECTS})
                </span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                These become your main focus — the subjects you want to master first.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {answers.subjects.map((subject) => (
                  <Chip
                    key={subject}
                    selected={answers.primarySubjects.includes(subject)}
                    onClick={() => togglePrimary(subject)}
                  >
                    {subject}
                  </Chip>
                ))}
              </div>
            </motion.div>
          )}

          {/* Study Interests */}
          <div className="mt-10">
            <p className="text-sm font-medium">Future Study / Career Interests</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Helps Zorbi recommend relevant competitions, projects, and university tracks.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {STUDY_INTERESTS.map((interest) => (
                <Chip
                  key={interest}
                  selected={answers.studyInterests?.includes(interest) ?? false}
                  onClick={() => {
                    const current = answers.studyInterests || [];
                    const next = current.includes(interest)
                      ? current.filter((i) => i !== interest)
                      : [...current, interest];
                    void persist({ studyInterests: next });
                  }}
                >
                  {interest}
                </Chip>
              ))}
            </div>
          </div>
        </motion.div>

        <div className="mt-10 flex justify-center">
          <Button
            className="cursor-pointer px-8"
            disabled={!canContinue || saving}
            onClick={() => void persist({}, 6)}
          >
            {saving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <ArrowRight className="mr-2 size-4" />
            )}
            Continue
          </Button>
        </div>
      </Shell>
    );
  }

  /* -------------------------------- Goals -------------------------------- */
  if (step === 6) {
    const toggleGoal = (id: string) => {
      const learningGoals = answers.learningGoals.includes(id)
        ? answers.learningGoals.filter((g) => g !== id)
        : [...answers.learningGoals, id];
      const primaryGoal =
        answers.primaryGoal && learningGoals.includes(answers.primaryGoal)
          ? answers.primaryGoal
          : learningGoals.length === 1
            ? learningGoals[0]
            : undefined;
      void persist({ learningGoals, primaryGoal });
    };

    const canContinue =
      answers.learningGoals.length > 0 &&
      !!answers.primaryGoal &&
      !!answers.biggestChallenge &&
      (answers.targetCountries?.length ?? 0) > 0;

    return (
      <Shell onBack={() => setStep(5)} progress={step} totalSteps={totalSteps} saving={saving}>
        <StepHeader
          step={step}
          total={totalSteps}
          title="What's your biggest learning goal?"
          subtitle="Pick all that apply, then choose the one that matters most."
        />
        <ErrorNote message={error} />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mt-10 grid gap-3.5 sm:grid-cols-2"
        >
          {LEARNING_GOALS.map((goal) => (
            <motion.div key={goal.id} variants={fadeUp}>
              <SelectableCard
                selected={answers.learningGoals.includes(goal.id)}
                onClick={() => toggleGoal(goal.id)}
                emoji={goal.emoji}
                title={goal.label}
              />
            </motion.div>
          ))}
        </motion.div>

        {answers.learningGoals.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10"
          >
            <p className="text-sm font-medium">Your primary goal</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {answers.learningGoals.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => void persist({ primaryGoal: id })}
                  aria-pressed={answers.primaryGoal === id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                    answers.primaryGoal === id
                      ? "border-[#4a6fd6] bg-[#5b7fd4]/5 text-foreground"
                      : "border-border/80 bg-card text-muted-foreground hover:border-foreground/25"
                  }`}
                >
                  <span className="flex size-4 items-center justify-center">
                    {answers.primaryGoal === id && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="size-2 rounded-full bg-[#4a6fd6]"
                      />
                    )}
                  </span>
                  {goalLabel(id)}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Academic Challenge */}
        <div className="mt-10">
          <p className="text-sm font-medium">Biggest Academic Challenge</p>
          <p className="mt-1 text-xs text-muted-foreground">
            What's the hardest part of studying for you right now?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {ACADEMIC_CHALLENGES.map((ch) => (
              <Chip
                key={ch}
                selected={answers.biggestChallenge === ch}
                onClick={() => void persist({ biggestChallenge: ch })}
              >
                {ch}
              </Chip>
            ))}
          </div>
        </div>

        {/* Target Countries */}
        <div className="mt-8">
          <p className="text-sm font-medium">Target Opportunities / Countries</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Where would you like to study or apply?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {TARGET_COUNTRIES.map((ctry) => (
              <Chip
                key={ctry}
                selected={answers.targetCountries?.includes(ctry) ?? false}
                onClick={() => {
                  const current = answers.targetCountries || [];
                  const next = current.includes(ctry)
                    ? current.filter((c) => c !== ctry)
                    : [...current, ctry];
                  void persist({ targetCountries: next });
                }}
              >
                {ctry}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mt-10 flex justify-center">
          <Button
            className="cursor-pointer px-8"
            disabled={!canContinue || saving}
            onClick={() => void persist({}, 7)}
          >
            {saving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <ArrowRight className="mr-2 size-4" />
            )}
            See my profile
          </Button>
        </div>
      </Shell>
    );
  }

  /* ------------------------- Reveal + first quest ------------------------ */
  const hasSchool = !!answers.schoolName;

  return (
    <Shell showBack={false} onBack={() => setStep(6)}>
      <div className="text-center">
        <motion.div
          initial={{ scale: 0, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10"
        >
          <PartyPopper className="size-6 text-[#5b7fd4]" />
        </motion.div>
        <motion.h1
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mt-6 text-balance text-3xl font-bold tracking-tight sm:text-4xl"
        >
          Your Zorbi profile is ready! 🚀
        </motion.h1>
      </div>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="mt-10 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]"
      >
        {/* Profile summary */}
        <motion.div
          variants={fadeUp}
          className="rounded-2xl border border-border/80 bg-card p-6"
        >
          <p className="text-sm font-semibold tracking-tight">
            {firstName ?? "Your"}'s Learning Profile
          </p>
          <ul className="mt-5 space-y-3.5 text-sm">
            <li className="flex items-start gap-3">
              <GraduationCap className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
              <span>
                <span className="font-medium">Class:</span>{" "}
                <span className="text-muted-foreground">
                  {answers.className}
                </span>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Trophy className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
              <span>
                <span className="font-medium">School:</span>{" "}
                <span className="text-muted-foreground">
                  {hasSchool ? answers.schoolName : "Learning independently"}
                </span>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Target className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
              <span>
                <span className="font-medium">Focus:</span>{" "}
                <span className="text-muted-foreground">
                  {answers.primarySubjects.join(", ")}
                </span>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Rocket className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
              <span>
                <span className="font-medium">Goal:</span>{" "}
                <span className="text-muted-foreground">
                  {answers.primaryGoal ? goalLabel(answers.primaryGoal) : ""}
                </span>
              </span>
            </li>
          </ul>
        </motion.div>

        {/* XP reward */}
        <motion.div
          variants={fadeUp}
          className="flex flex-col justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5b7fd4]/30 bg-background px-3 py-1 text-[11px] font-semibold text-[#4a6fd6]">
              <Sparkles className="size-3" />
              Mission complete
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">
              Level 1 · New Learner
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-1.5">
            <span className="text-4xl font-bold tracking-tight text-[#4a6fd6]">
              +{xpDisplay}
            </span>
            <span className="text-sm font-medium text-muted-foreground">XP</span>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Complete your Zorbi profile
          </p>
          <div className="mt-5">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>0 XP</span>
              <span>{ONBOARDING_XP} XP</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-border">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${Math.min(100, (xpDisplay / ONBOARDING_XP) * 100)}%`,
                }}
                transition={{ duration: 1.1, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-[#7ea2ff] to-[#4a6fd6]"
              />
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* First quest */}
      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="mt-10"
      >
        <p className="text-center text-sm font-medium">
          Choose your first quest
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {QUESTS.map((quest) => (
            <SelectableCard
              key={quest.id}
              selected={answers.initialQuest === quest.id}
              onClick={() => {
                setAnswers((a) => ({ ...a, initialQuest: quest.id }));
                setError(null);
              }}
              emoji={quest.emoji}
              title={quest.label}
              description={quest.description}
            />
          ))}
        </div>
      </motion.div>

      <ErrorNote message={error} />

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="mt-10 flex justify-center"
      >
        <Button
          size="lg"
          className="cursor-pointer px-10"
          disabled={saving}
          onClick={() => void handleEnterZorbi()}
        >
          {saving ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Zap className="mr-2 size-4" />
          )}
          Enter Zorbi
          <ArrowRight className="ml-2 size-4" />
        </Button>
      </motion.div>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Your answers are saved as you go — you can always change them later.
      </p>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* School step                                                         */
/* ------------------------------------------------------------------ */

function SchoolStep({
  answers,
  persist,
  saving,
}: {
  answers: Answers;
  persist: PersistFn;
  saving: boolean;
}) {
  const navigate = useNavigate();
  const myAffiliate = useQuery(api.affiliates.myAffiliate);
  const joinAffiliate = useMutation(api.affiliates.joinAffiliate);
  const submitPendingSchool = useMutation(api.schoolNetwork.submitPendingSchool);

  const [query, setQuery] = useState("");
  const [showNotOnZorbi, setShowNotOnZorbi] = useState(false);
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SCHOOLS.slice(0, 6);
    return SCHOOLS.filter((school) =>
      [school.name, school.city, school.country].some((field) =>
        field.toLowerCase().includes(q),
      ),
    ).slice(0, 6);
  }, [query]);

  const selectedSchool = SCHOOLS.find((s) => s.slug === answers.schoolSlug);
  const affiliate = myAffiliate?.affiliate ?? null;

  const handleJoinAffiliate = async () => {
    setJoining(true);
    try {
      await joinAffiliate();
      toast.success("You're in! Your unique referral link is ready below.");
      setCopied(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't join the program right now.",
      );
    } finally {
      setJoining(false);
    }
  };

  const copyLink = async () => {
    if (!affiliate) return;
    const link = `zorbi.site/join?ref=${affiliate.code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Couldn't copy — your code is shown below.");
    }
  };

  /** Clear any previously picked school (empty string persists server-side). */
  const clearSchool = () =>
    persist({ schoolSlug: "", schoolName: "" });

  if (showNotOnZorbi) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-8"
      >
        <div className="rounded-2xl border border-border/80 bg-card p-6">
          <p className="text-base font-semibold tracking-tight">
            Your school isn't on Zorbi yet
          </p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Enter your school details below. Our team will review and verify your school — once approved, your school gets a public profile on Zorbi.
          </p>
          <div className="mt-5 space-y-3">
            <Input
              value={answers.pendingSchoolName || ""}
              onChange={(e) => persist({ pendingSchoolName: e.target.value })}
              placeholder="School name"
              className="h-11 bg-background"
              aria-label="School name"
            />
            <Input
              value={answers.pendingSchoolWebsite || ""}
              onChange={(e) => persist({ pendingSchoolWebsite: e.target.value })}
              placeholder="School website (optional)"
              className="h-11 bg-background"
              aria-label="School website"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            variant="outline"
            className="cursor-pointer px-8"
            disabled={saving}
            onClick={() => {
              void clearSchool().then(() => setShowNotOnZorbi(false));
            }}
          >
            Search again
          </Button>
          <Button
            className="cursor-pointer px-8"
            disabled={!answers.pendingSchoolName?.trim() || saving}
            onClick={async () => {
              try {
                await submitPendingSchool({
                  schoolName: answers.pendingSchoolName!,
                  schoolWebsite: answers.pendingSchoolWebsite || undefined,
                });
                await persist({ schoolName: answers.pendingSchoolName }, 4);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Couldn't submit school details.");
              }
            }}
          >
            {saving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <ArrowRight className="mr-2 size-4" />
            )}
            Submit & Continue
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible">
      <motion.div variants={fadeUp} className="mt-10">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by school name, city or country…"
            className="h-12 pl-10"
            aria-label="Search for your school"
          />
        </div>

        {selectedSchool && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4"
          >
            <span className="text-lg">🎉</span>
            <div>
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                Your school is already on Zorbi!
              </p>
              <p className="mt-0.5 text-xs leading-5 text-emerald-700/80 dark:text-emerald-400/80">
                You'll be connected to {selectedSchool.name} — eligible for
                school-sponsored access when Zorbi launches.
              </p>
            </div>
          </motion.div>
        )}

        <div className="mt-4 grid gap-2.5">
          {results.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <p className="text-sm font-medium">No schools match that search.</p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Try another spelling — or choose "My school isn't on Zorbi yet" below.
              </p>
            </div>
          ) : (
            results.map((school) => {
              const selected = answers.schoolSlug === school.slug;
              return (
                <button
                  key={school.slug}
                  type="button"
                  onClick={() => {
                    void persist({
                      schoolSlug: school.slug,
                      schoolName: school.name,
                    });
                  }}
                  aria-pressed={selected}
                  className={`flex w-full cursor-pointer items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300 hover:-translate-y-0.5 ${
                    selected
                      ? "border-[#4a6fd6] bg-[#5b7fd4]/5"
                      : "border-border/80 bg-card hover:border-foreground/25"
                  }`}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted">
                    <GraduationCap className="size-5 text-[#5b7fd4]" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold tracking-tight">
                      {school.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {school.city}, {school.country} · {school.board}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#4a6fd6]">
                    On Zorbi
                  </span>
                </button>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowNotOnZorbi(true)}
          className="mt-5 cursor-pointer text-sm font-medium text-[#4a6fd6] transition-opacity hover:opacity-70"
        >
          My school isn't on Zorbi yet
        </button>

        {/* Location & Referral Details */}
        <div className="mt-6 rounded-2xl border border-border/80 bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Location & Referral (Optional)
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground">City</label>
              <Input
                value={answers.city || ""}
                onChange={(e) => void persist({ city: e.target.value })}
                placeholder="e.g. Lahore, Karachi"
                className="mt-1 h-9 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground">Country</label>
              <Input
                value={answers.country || "Pakistan"}
                onChange={(e) => void persist({ country: e.target.value })}
                placeholder="Pakistan"
                className="mt-1 h-9 text-sm"
              />
            </div>
          </div>
          <div className="mt-3">
            <label className="block text-xs font-medium text-muted-foreground">Referral Code</label>
            <Input
              value={answers.referralCode || ""}
              onChange={(e) => void persist({ referralCode: e.target.value.toUpperCase() })}
              placeholder="e.g. PARTNER2025"
              className="mt-1 h-9 font-mono uppercase text-sm"
            />
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          <Button
            className="cursor-pointer px-8"
            disabled={!answers.schoolSlug || saving}
            onClick={() => void persist({}, 4)}
          >
            {saving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <ArrowRight className="mr-2 size-4" />
            )}
            Continue
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

function Shell({
  children,
  progress,
  totalSteps = 6,
  showBack = true,
  onBack,
  saving = false,
}: {
  children: React.ReactNode;
  progress?: number;
  totalSteps?: number;
  showBack?: boolean;
  onBack?: () => void;
  saving?: boolean;
}) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* Soft ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(55%_50%_at_50%_18%,oklch(0.94_0.004_255),transparent_72%)]"
      />
      <div className="relative mx-auto flex min-h-screen w-full max-w-3xl flex-col px-5 py-8 sm:px-8">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="w-24">
            {showBack && (
              <button
                type="button"
                onClick={onBack}
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
              >
                <ArrowLeft className="size-4" />
                Back
              </button>
            )}
          </div>
          {progress !== undefined ? (
            <div className="w-full max-w-xs">
              <ProgressBar step={progress} total={totalSteps} />
            </div>
          ) : (
            <span className="text-lg">👋</span>
          )}
          <div className="w-24" />
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col justify-center py-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={progress ?? "welcome"}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.32, ease: [0.21, 0.47, 0.32, 0.98] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
