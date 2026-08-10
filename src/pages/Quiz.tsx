/**
 * Zorbi daily quiz — the student quiz experience.
 *
 * A focused, game-like flow: intro with the XP rewards → timed answering →
 * results review. Scoring, XP, streaks and achievements are ALWAYS computed
 * server-side by convex/quizzes.ts — the client never receives correct
 * answers before submission and never reports its own score.
 */

import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Swords,
  XCircle,
  Zap,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { BlobLogo } from "@/components/mascot/BlobLogo";
import { Button } from "@/components/ui/button";
import { QUIZ_HIGH_SCORE_ACCURACY } from "@/lib/academics";

type QuizId = Id<"teacherQuizzes">;
type AttemptId = Id<"quizAttempts">;

/** Safe quiz view — exactly what getQuizForStudent returns (no answers). */
interface QuizQuestionView {
  question: string;
  type: "mcq" | "truefalse" | "short";
  options: string[];
}

interface QuizData {
  quizId: string;
  title: string;
  subject: string;
  description?: string;
  timeLimitMin: number;
  questionCount: number;
  xpCompletion: number;
  xpHighScore: number;
  xpPerfect: number;
  questions: QuizQuestionView[];
  attempt: Doc<"quizAttempts"> | null;
}

interface QuizXpBreakdown {
  completion: number;
  highScore: number;
  perfect: number;
}

interface QuizResult {
  status: "completed" | "already_completed";
  attemptId: string;
  score: number;
  total: number;
  accuracy: number;
  xpEarned: number;
  breakdown?: QuizXpBreakdown;
  level: number;
  xp: number;
  streak: number;
  achievements: { key: string; label: string; emoji: string }[];
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/* ------------------------------------------------------------------ */
/* Page shell + error boundary                                         */
/* ------------------------------------------------------------------ */

export default function QuizPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) navigate("/dashboard", { replace: true });
  }, [id, navigate]);

  if (!id) return null;

  return (
    <QuizQueryBoundary>
      <QuizExperience quizId={id as QuizId} />
    </QuizQueryBoundary>
  );
}

/** If the query throws (quiz closed / not found) show a friendly screen. */
class QuizQueryBoundary extends React.Component<
  { children: React.ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: unknown) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "This quiz isn't available right now.",
    };
  }
  render() {
    if (this.state.error) {
      return <QuizError message={this.state.error} />;
    }
    return this.props.children;
  }
}

function QuizError({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <div className="w-full max-w-md text-center">
        <BlobLogo className="mx-auto size-16" />
        <h1 className="mt-6 text-2xl font-bold tracking-tight">
          This quiz isn&apos;t open
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          {message} Your teacher may have closed it, or it was never published.
        </p>
        <Link to="/dashboard" className="mt-6 inline-block">
          <Button className="cursor-pointer">
            Back to dashboard
            <ArrowLeft className="ml-2 size-4" />
          </Button>
        </Link>
      </div>
    </main>
  );
}

function QuizLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Experience controller                                               */
/* ------------------------------------------------------------------ */

function QuizExperience({ quizId }: { quizId: QuizId }) {
  const quiz = useQuery(api.quizzes.getQuizForStudent, { quizId });
  const startQuiz = useMutation(api.quizzes.startQuiz);
  const submitQuiz = useMutation(api.quizzes.submitQuiz);

  const [phase, setPhase] = useState<"intro" | "playing" | "submitting">("intro");
  const [freshResult, setFreshResult] = useState<QuizResult | null>(null);

  if (quiz === undefined) return <QuizLoading />;

  const completedAttempt =
    quiz.attempt && quiz.attempt.status === "completed" ? quiz.attempt : null;

  // A completed attempt (fresh submission or a past one) always wins.
  if (completedAttempt) {
    return (
      <QuizResultsView
        quiz={quiz}
        attemptId={completedAttempt._id}
        freshResult={freshResult}
      />
    );
  }

  if (phase === "submitting") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-5 text-foreground">
        <Loader2 className="size-7 animate-spin text-[#5b7fd4]" />
        <p className="text-sm font-medium text-muted-foreground">
          Grading your answers…
        </p>
      </main>
    );
  }

  if (phase === "playing") {
    return (
      <QuizPlayer
        quiz={quiz}
        onSubmit={async (answers) => {
          setPhase("submitting");
          try {
            const result = await submitQuiz({ quizId, answers });
            setFreshResult(result);
            if (result.status === "already_completed") {
              toast.info("You already completed this quiz — here's your result.");
            }
            // The reactive quiz query flips the attempt to "completed" and the
            // results view renders above.
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "Couldn't submit your quiz.",
            );
            setPhase("playing");
          }
        }}
      />
    );
  }

  return (
    <QuizIntro
      quiz={quiz}
      resuming={quiz.attempt?.status === "in_progress"}
      onStart={async () => {
        try {
          await startQuiz({ quizId });
          setPhase("playing");
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : "Couldn't start the quiz.",
          );
        }
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Intro                                                               */
/* ------------------------------------------------------------------ */

function QuizIntro({
  quiz,
  resuming,
  onStart,
}: {
  quiz: QuizData;
  resuming: boolean;
  onStart: () => void;
}) {
  return (
    <main className="min-h-screen bg-background px-5 py-12 text-foreground sm:px-8">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.21, 0.47, 0.32, 0.98] }}
          className="w-full"
        >
          <BlobLogo className="mx-auto size-14" />
          <p className="eyebrow mt-8">Today&apos;s Quiz</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            {quiz.title}
          </h1>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-4 py-1.5 text-sm font-medium text-muted-foreground">
            {quiz.subject} · {quiz.questionCount} questions ·{" "}
            {quiz.timeLimitMin} min
          </p>
          {quiz.description && (
            <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-muted-foreground">
              {quiz.description}
            </p>
          )}

          {/* XP rewards */}
          <div className="mt-8 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-border/80 bg-card px-3 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Finish
              </p>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-[#4a6fd6]">
                +{quiz.xpCompletion}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">XP</p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card px-3 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                ≥{QUIZ_HIGH_SCORE_ACCURACY}%
              </p>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-[#4a6fd6]">
                +{quiz.xpHighScore}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">bonus XP</p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card px-3 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Perfect
              </p>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-[#4a6fd6]">
                +{quiz.xpPerfect}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">bonus XP</p>
            </div>
          </div>

          <Button
            size="lg"
            className="mt-8 w-full cursor-pointer"
            onClick={onStart}
          >
            {resuming ? "Continue attempt" : "Start Quiz"}
            <ArrowRight className="ml-2 size-4" />
          </Button>
          {resuming ? (
            <p className="mt-3 text-xs text-muted-foreground">
              You have an attempt in progress — picking up where you left off.
            </p>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">
              Answer every question to earn XP — the timer starts when you do.
            </p>
          )}
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#4a6fd6] transition-opacity hover:opacity-70"
          >
            <ArrowLeft className="size-4" />
            Back to dashboard
          </Link>
        </motion.div>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Player                                                              */
/* ------------------------------------------------------------------ */

function QuizPlayer({
  quiz,
  onSubmit,
}: {
  quiz: QuizData;
  onSubmit: (answers: string[]) => Promise<void>;
}) {
  const questions = quiz.questions;
  const [answers, setAnswers] = useState<(string | null)[]>(() =>
    Array(questions.length).fill(null),
  );
  const [current, setCurrent] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(quiz.timeLimitMin * 60);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submittingRef = useRef(false);
  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;

  // Countdown.
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 0) return 0;
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-submit when time runs out.
  useEffect(() => {
    if (secondsLeft > 0 || submittingRef.current) return;
    submittingRef.current = true;
    void onSubmitRef.current(answersRef.current.map((a) => a ?? ""));
  }, [secondsLeft]);

  const setAnswer = (value: string) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[current] = value;
      return next;
    });
  };

  const answeredCount = answers.filter((a) => a !== null && a !== "").length;
  const allAnswered = answeredCount === questions.length;
  const question = questions[current];
  const isLast = current === questions.length - 1;
  const lowTime = secondsLeft <= 60;

  const submit = () => {
    void onSubmitRef.current(answersRef.current.map((a) => a ?? ""));
  };

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {quiz.subject}
            </p>
            <h1 className="mt-0.5 truncate text-lg font-bold tracking-tight">
              {quiz.title}
            </h1>
          </div>
          <div
            className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold tabular-nums ${
              lowTime
                ? "border-red-500/40 bg-red-500/10 text-red-600"
                : "border-border/80 bg-card text-foreground"
            }`}
          >
            <Clock className="size-4" />
            {formatTime(secondsLeft)}
          </div>
        </div>

        {/* Progress */}
        <div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Question {current + 1} of {questions.length}
            </span>
            <span>
              {answeredCount}/{questions.length} answered
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(answeredCount / questions.length) * 100}%` }}
              transition={{ duration: 0.4 }}
              className="h-full rounded-full bg-[#7ea2ff]"
            />
          </div>
        </div>

        {/* Question card */}
        <motion.div
          key={current}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: [0.21, 0.47, 0.32, 0.98] }}
          className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8"
        >
          <p className="text-lg font-semibold leading-7 tracking-tight sm:text-xl">
            {question.question}
          </p>

          {question.type === "short" ? (
            <div className="mt-6">
              <input
                type="text"
                value={answers[current] ?? ""}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your answer…"
                className="w-full rounded-xl border border-border/80 bg-background px-4 py-3 text-sm outline-none transition-colors duration-200 placeholder:text-muted-foreground/60 focus:border-[#5b7fd4]"
              />
            </div>
          ) : (
            <div className="mt-6 space-y-2.5">
              {question.options.map((option, index) => {
                const selected = answers[current] === String(index);
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setAnswer(String(index))}
                    className={`flex w-full cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-sm transition-all duration-200 ${
                      selected
                        ? "border-[#5b7fd4] bg-[#5b7fd4]/10 font-semibold"
                        : "border-border/80 bg-background hover:border-[#5b7fd4]/40"
                    }`}
                  >
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        selected
                          ? "bg-[#5b7fd4] text-white"
                          : "border border-border/80 bg-muted text-muted-foreground"
                      }`}
                    >
                      {selected ? <Check className="size-3.5" /> : OPTION_LETTERS[index]}
                    </span>
                    {option}
                  </button>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Navigation */}
        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            className="cursor-pointer"
            disabled={current === 0}
            onClick={() => setCurrent((c) => Math.max(0, c - 1))}
          >
            <ArrowLeft className="mr-1.5 size-4" />
            Previous
          </Button>

          <div className="flex items-center gap-1.5">
            {questions.map((_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Question ${index + 1}`}
                onClick={() => setCurrent(index)}
                className={`size-2.5 cursor-pointer rounded-full transition-colors duration-200 ${
                  index === current
                    ? "bg-[#5b7fd4]"
                    : answers[index] !== null && answers[index] !== ""
                      ? "bg-[#7ea2ff]/60"
                      : "bg-muted-foreground/25 hover:bg-muted-foreground/40"
                }`}
              />
            ))}
          </div>

          {isLast ? (
            <Button
              type="button"
              className="cursor-pointer"
              disabled={!allAnswered}
              onClick={submit}
            >
              Submit
              <CheckCircle2 className="ml-1.5 size-4" />
            </Button>
          ) : (
            <Button
              type="button"
              className="cursor-pointer"
              onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))}
            >
              Next
              <ArrowRight className="ml-1.5 size-4" />
            </Button>
          )}
        </div>

        {isLast && !allAnswered && (
          <p className="text-center text-xs text-muted-foreground">
            {questions.length - answeredCount} question
            {questions.length - answeredCount === 1 ? "" : "s"} left to answer
            before you can submit.
          </p>
        )}

        <Link
          to="/dashboard"
          className="mx-auto inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Exit without submitting
        </Link>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Results                                                             */
/* ------------------------------------------------------------------ */

function AccuracyRing({ accuracy }: { accuracy: number }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-36">
      <svg viewBox="0 0 128 128" className="size-full -rotate-90">
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          strokeWidth="10"
          className="stroke-muted"
        />
        <motion.circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className="stroke-[#5b7fd4]"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - accuracy / 100) }}
          transition={{ duration: 1, ease: [0.21, 0.47, 0.32, 0.98] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tracking-tight tabular-nums">
          {accuracy}%
        </span>
        <span className="text-[11px] font-medium text-muted-foreground">
          accuracy
        </span>
      </div>
    </div>
  );
}

function QuizResultsView({
  quiz,
  attemptId,
  freshResult,
}: {
  quiz: QuizData;
  attemptId: AttemptId;
  freshResult?: QuizResult | null;
}) {
  const detail = useQuery(api.quizzes.quizResultDetail, { attemptId });
  const attempt = quiz.attempt?.status === "completed" ? quiz.attempt : null;

  const score = freshResult?.score ?? attempt?.score ?? 0;
  const total = freshResult?.total ?? attempt?.total ?? 0;
  const accuracy = freshResult?.accuracy ?? attempt?.accuracy ?? 0;
  const xpEarned = freshResult?.xpEarned ?? attempt?.xpEarned ?? 0;
  const breakdown = freshResult?.breakdown ?? attempt?.xpBreakdown;
  const achievements = freshResult?.achievements ?? [];

  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
        {/* Summary */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.21, 0.47, 0.32, 0.98] }}
          className="rounded-2xl border border-border/80 bg-card p-6 sm:p-10"
        >
          <div className="flex flex-col items-center gap-8 text-center sm:flex-row sm:justify-center sm:gap-12 sm:text-left">
            <AccuracyRing accuracy={accuracy} />
            <div>
              <p className="eyebrow">Quiz complete</p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                {accuracy >= QUIZ_HIGH_SCORE_ACCURACY
                  ? accuracy === 100
                    ? "Perfect score! 🎯"
                    : "Great work! 🎉"
                  : "Nice try — keep going!"}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                You answered <span className="font-semibold text-foreground">{score}</span>{" "}
                of <span className="font-semibold text-foreground">{total}</span>{" "}
                correctly on <span className="font-semibold text-foreground">{quiz.title}</span>.
              </p>
              <p className="mt-4 flex items-center justify-center gap-2 text-2xl font-bold tabular-nums text-[#4a6fd6] sm:justify-start">
                <Zap className="size-5" />
                +{xpEarned} XP
              </p>
            </div>
          </div>

          {/* XP breakdown */}
          {breakdown && (
            <div className="mt-8 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border/70 bg-muted/30 px-3 py-3 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Completion
                </p>
                <p className="mt-1 text-sm font-bold tabular-nums">
                  +{breakdown.completion}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/30 px-3 py-3 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  ≥{QUIZ_HIGH_SCORE_ACCURACY}% bonus
                </p>
                <p className="mt-1 text-sm font-bold tabular-nums">
                  +{breakdown.highScore}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/30 px-3 py-3 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Perfect bonus
                </p>
                <p className="mt-1 text-sm font-bold tabular-nums">
                  +{breakdown.perfect}
                </p>
              </div>
            </div>
          )}

          {/* Fresh stats + achievements */}
          {freshResult && (
            <div className="mt-6 flex flex-col items-center gap-4">
              <div className="flex flex-wrap justify-center gap-2.5 text-xs">
                <span className="rounded-full border border-border/80 bg-muted px-3 py-1.5 font-medium text-muted-foreground">
                  Level {freshResult.level}
                </span>
                <span className="rounded-full border border-border/80 bg-muted px-3 py-1.5 font-medium text-muted-foreground">
                  {freshResult.streak}-day streak
                </span>
              </div>
              {achievements.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {achievements.map((a) => (
                    <span
                      key={a.key}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#c9a227]/30 bg-[#c9a227]/10 px-3 py-1.5 text-xs font-semibold text-[#8f7418]"
                    >
                      {a.emoji} {a.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-8 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Link to="/dashboard" className="block">
              <Button className="w-full cursor-pointer sm:w-auto">
                Back to dashboard
                <ArrowLeft className="ml-2 size-4" />
              </Button>
            </Link>
            <Link to="/competitions" className="block">
              <Button variant="outline" className="w-full cursor-pointer sm:w-auto">
                <Swords className="mr-2 size-4" />
                Compete next
              </Button>
            </Link>
          </div>
        </motion.section>

        {/* Review */}
        <section className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8">
          <h2 className="text-lg font-semibold tracking-tight">Review</h2>
          {detail === undefined ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {!detail.showExplanations && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Your teacher has kept explanations hidden for this quiz, but
                  here&apos;s how each answer landed.
                </p>
              )}
              <ul className="mt-5 space-y-4">
                {detail.questions.map((q, index) => {
                  const yourAnswerText =
                    q.type === "short"
                      ? q.yourAnswer || "Not answered"
                      : q.yourAnswer === ""
                        ? "Not answered"
                        : q.options[Number(q.yourAnswer)] ?? "—";
                  const correctAnswerText =
                    q.type === "short"
                      ? q.correctText ?? "—"
                      : q.correctIndex !== undefined
                        ? q.options[q.correctIndex]
                        : "—";
                  return (
                    <li
                      key={index}
                      className={`rounded-xl border p-4 ${
                        q.isCorrect
                          ? "border-emerald-500/25 bg-emerald-500/5"
                          : "border-red-500/25 bg-red-500/5"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 shrink-0 ${
                            q.isCorrect ? "text-emerald-600" : "text-red-600"
                          }`}
                        >
                          {q.isCorrect ? (
                            <CheckCircle2 className="size-5" />
                          ) : (
                            <XCircle className="size-5" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold tracking-tight">
                            {index + 1}. {q.question}
                          </p>
                          <div className="mt-2 flex flex-col gap-1.5 text-xs">
                            <p
                              className={
                                q.isCorrect
                                  ? "font-medium text-emerald-700"
                                  : "font-medium text-red-700"
                              }
                            >
                              Your answer: {yourAnswerText}
                            </p>
                            {!q.isCorrect && (
                              <p className="font-medium text-foreground/80">
                                Correct answer: {correctAnswerText}
                              </p>
                            )}
                          </div>
                          {q.explanation && (
                            <p className="mt-2.5 rounded-lg bg-background/60 px-3 py-2 text-xs leading-5 text-muted-foreground">
                              💡 {q.explanation}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
