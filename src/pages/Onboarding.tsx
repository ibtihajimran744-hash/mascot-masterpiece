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
  goalLabel,
  type OnboardingRole,
} from "@/lib/onboarding";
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
  schoolSlug?: string;
  schoolName?: string;
  className?: string;
  subjects: string[];
  primarySubjects: string[];
  learningGoals: string[];
  primaryGoal?: string;
  initialQuest?: string;
}

type PersistFn = (next: Partial<Answers>, nextStep?: number) => Promise<boolean>;

const TOTAL_STEPS = 6;

const ROLE_DESTINATIONS: Partial<Record<RoleId, string>> = {
  teacher: "/tutors/workspace",
  school_admin: "/school/admin",
};

function seedAnswers(user: Doc<"users"> | null | undefined): Answers {
  return {
    onboardingRole: user?.onboardingRole,
    schoolSlug: user?.schoolSlug || undefined,
    schoolName: user?.schoolName || undefined,
    className: user?.className || undefined,
    subjects: user?.subjects ?? [],
    primarySubjects: user?.primarySubjects ?? [],
    learningGoals: user?.learningGoals ?? [],
    primaryGoal: user?.primaryGoal,
    initialQuest: user?.initialQuest,
  };
}

/** Resume the wizard at the first question the student hasn't answered yet. */
function seedStep(user: Doc<"users"> | null | undefined): number {
  if (!user?.onboardingRole) return 1;
  if (user.onboardingRole !== "student") return TOTAL_STEPS;
  if (!user.schoolSlug) return 2;
  if (!user.className) return 3;
  if (!user.subjects?.length) return 4;
  if (!user.primaryGoal) return 5;
  return TOTAL_STEPS;
}

const EMPTY_ANSWERS: Answers = {
  subjects: [],
  primarySubjects: [],
  learningGoals: [],
};

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function ProgressBar({ step }: { step: number }) {
  return (
    <div className="flex w-full items-center gap-1.5" aria-hidden>
      {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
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
  title,
  subtitle,
}: {
  step: number;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="text-center">
      <p className="eyebrow">
        Step {Math.min(step, TOTAL_STEPS)} of {TOTAL_STEPS}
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
    if (step !== TOTAL_STEPS) return;
    const controls = animate(0, ONBOARDING_XP, {
      duration: 1.1,
      ease: "easeOut",
      onUpdate: (v) => setXpDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [step]);

  if (!isLoading && user?.onboardingCompleted && !roleDestination) {
    return <Navigate to="/dashboard" replace />;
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

  async function handleRoleSelect(role: RoleId) {
    if (role === "student") {
      await persist({ onboardingRole: "student" }, 2);
      return;
    }
    const destination = ROLE_DESTINATIONS[role];
    if (!destination) return;
    setRoleDestination(destination);
    setSaving(true);
    try {
      await completeOnboarding({ onboardingRole: role });
      navigate(destination);
    } catch (err) {
      setRoleDestination(null);
      setError(
        err instanceof Error ? err.message : "Something went wrong — please try again.",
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
        onboardingRole: "student",
        schoolSlug: answers.schoolSlug,
        schoolName: answers.schoolName,
        className: answers.className,
        subjects: answers.subjects,
        primarySubjects: answers.primarySubjects,
        learningGoals: answers.learningGoals,
        primaryGoal: answers.primaryGoal,
        initialQuest: answers.initialQuest,
      });
      navigate("/dashboard");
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
      <Shell>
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
        saving={saving}
      >
        <StepHeader
          step={step}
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
          Teachers and school admins are routed to their own Zorbi setup after this step.
        </p>
      </Shell>
    );
  }

  /* -------------------------------- School ------------------------------- */
  if (step === 2) {
    return (
      <Shell onBack={() => setStep(1)} progress={step} saving={saving}>
        <StepHeader
          step={step}
          title="Where do you study?"
          subtitle="Search for your school. If it's on Zorbi, you'll join through it."
        />
        <ErrorNote message={error} />
        <SchoolStep answers={answers} persist={persist} saving={saving} />
      </Shell>
    );
  }

  /* -------------------------------- Class -------------------------------- */
  if (step === 3) {
    const continueClass = () => {
      if (answers.className === "Other") {
        void persist(
          { className: `Other — ${otherDraft.trim() || "not specified"}` },
          4,
        );
      } else {
        void persist({}, 4);
      }
    };

    return (
      <Shell onBack={() => setStep(2)} progress={step} saving={saving}>
        <StepHeader
          step={step}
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

        <div className="mt-10 flex justify-center">
          <Button
            className="cursor-pointer px-8"
            disabled={!answers.className || saving}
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
  if (step === 4) {
    const canContinue =
      answers.subjects.length > 0 && answers.primarySubjects.length > 0;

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
      <Shell onBack={() => setStep(3)} progress={step} saving={saving}>
        <StepHeader
          step={step}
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
        </motion.div>

        <div className="mt-10 flex justify-center">
          <Button
            className="cursor-pointer px-8"
            disabled={!canContinue || saving}
            onClick={() => void persist({}, 5)}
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
  if (step === 5) {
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

    const canContinue = answers.learningGoals.length > 0 && !!answers.primaryGoal;

    return (
      <Shell onBack={() => setStep(4)} progress={step} saving={saving}>
        <StepHeader
          step={step}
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
            See my profile
          </Button>
        </div>
      </Shell>
    );
  }

  /* ------------------------- Reveal + first quest ------------------------ */
  const hasSchool = !!answers.schoolName;

  return (
    <Shell showBack={false} onBack={() => setStep(5)}>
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
            Looks like your school hasn't joined Zorbi yet.
          </p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            That's where you come in. Bring Zorbi to your school — if they join
            through your referral, you earn 30% of qualifying school payments
            and get Zorbi access through your school for free.
          </p>

          {affiliate ? (
            <div className="mt-5 rounded-xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4a6fd6]">
                Your referral link
              </p>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 truncate rounded-lg border border-border/80 bg-background px-3 py-2 text-sm">
                  zorbi.site/join?ref={affiliate.code}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 cursor-pointer"
                  onClick={copyLink}
                  aria-label="Copy referral link"
                >
                  {copied ? (
                    <Check className="size-4 text-emerald-600" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </Button>
              </div>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Share it with your school administration. Attribution and
                commissions are tracked securely on our servers — nothing to
                set up manually.
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 cursor-pointer"
                onClick={() => navigate("/affiliate/dashboard")}
              >
                View affiliate dashboard
                <ArrowRight className="ml-1.5 size-3.5" />
              </Button>
            </div>
          ) : (
            <div className="mt-5">
              <Button
                className="cursor-pointer"
                disabled={joining}
                onClick={handleJoinAffiliate}
              >
                {joining ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <Rocket className="mr-2 size-4" />
                )}
                Become an Affiliate
              </Button>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Free to join. You'll get a unique referral link instantly — no
                need to decide anything else right now.
              </p>
            </div>
          )}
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
            disabled={saving}
            onClick={() => {
              void clearSchool().then(() => persist({}, 3));
            }}
          >
            {saving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <ArrowRight className="mr-2 size-4" />
            )}
            Continue for now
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

        <div className="mt-8 flex justify-center">
          <Button
            className="cursor-pointer px-8"
            disabled={!answers.schoolSlug || saving}
            onClick={() => void persist({}, 3)}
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
  showBack = true,
  onBack,
  saving = false,
}: {
  children: React.ReactNode;
  progress?: number;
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
              <ProgressBar step={progress} />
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
