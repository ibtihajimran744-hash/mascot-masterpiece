import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Clock, Play, RotateCcw, Trophy, Loader2 } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { GlassPanel, ScreenHeader } from "./common";
import { cn } from "@/lib/utils";

const SUBJECT_BADGE: Record<string, string> = {
  Mathematics: "bg-indigo-50 text-indigo-600",
  Physics: "bg-violet-50 text-violet-600",
  Chemistry: "bg-emerald-50 text-emerald-600",
  English: "bg-sky-50 text-sky-600",
  "Computer Science": "bg-amber-50 text-amber-600",
};

function QuizPlayer({
  quizId,
  onExit,
  onComplete,
}: {
  quizId: Id<"teacherQuizzes">;
  onExit: () => void;
  onComplete: () => void;
}) {
  const quizData = useQuery(api.quizzes.getQuizForStudent, { quizId });
  const startQuiz = useMutation(api.quizzes.startQuiz);
  const submitQuiz = useMutation(api.quizzes.submitQuiz);

  const [answers, setAnswers] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    total: number;
    accuracy: number;
    xpEarned: number;
  } | null>(null);

  if (!quizData) {
    return (
      <GlassPanel className="flex items-center justify-center py-14">
        <Loader2 className="size-6 animate-spin text-indigo-400" />
      </GlassPanel>
    );
  }

  // If already completed, show result.
  if (quizData.attempt?.status === "completed" || result) {
    const r = result ?? {
      score: quizData.attempt!.score ?? 0,
      total: quizData.attempt!.total ?? 0,
      accuracy: quizData.attempt!.accuracy ?? 0,
      xpEarned: quizData.attempt!.xpEarned ?? 0,
    };
    const percent = r.total === 0 ? 0 : Math.round((r.score / r.total) * 100);
    return (
      <GlassPanel className="flex flex-col items-center gap-4 py-14 text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-400 text-white shadow-[0_16px_32px_-12px_rgba(251,146,60,0.7)]"
        >
          <Trophy className="size-7" />
        </motion.div>
        <h2 className="text-2xl font-bold text-slate-900">
          {percent >= 80 ? "Excellent! 🎉" : percent >= 50 ? "Good effort! 💪" : "Keep practicing! 🌱"}
        </h2>
        <p className="text-sm text-slate-500">
          You scored <span className="text-lg font-bold text-indigo-600">{r.score}/{r.total}</span> on {quizData.title}
        </p>
        {r.xpEarned > 0 && (
          <p className="text-sm font-semibold text-emerald-600">+{r.xpEarned} XP earned</p>
        )}
        <div className="flex h-2.5 w-full max-w-sm overflow-hidden rounded-full bg-slate-200/70">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-400"
          />
        </div>
        <button
          type="button"
          onClick={() => { onComplete(); onExit(); }}
          className="mt-2 flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg"
        >
          Back to quizzes
        </button>
      </GlassPanel>
    );
  }

  const question = quizData.questions[currentIndex];
  const total = quizData.questions.length;
  const currentAnswer = answers[currentIndex] ?? "";

  const selectOption = (optionIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = String(optionIndex);
    setAnswers(newAnswers);
  };

  const next = () => {
    if (!currentAnswer) return;
    if (currentIndex + 1 >= total) {
      handleSubmit();
    } else {
      setCurrentIndex((i) => i + 1);
    }
  };

  const handleSubmit = async () => {
    if (answers.length !== total) {
      toast.error("Answer every question before submitting.");
      return;
    }
    setSubmitting(true);
    try {
      // Ensure attempt is started.
      await startQuiz({ quizId });
      const res = await submitQuiz({ quizId, answers });
      setResult({
        score: res.score,
        total: res.total,
        accuracy: res.accuracy,
        xpEarned: res.xpEarned,
      });
      toast.success(`Quiz completed! +${res.xpEarned} XP`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit quiz.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GlassPanel className="p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-white/80 hover:text-indigo-600"
        >
          <ArrowLeft className="size-3.5" />
          Exit quiz
        </button>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px] font-medium",
            SUBJECT_BADGE[quizData.subject] ?? "bg-slate-100 text-slate-500",
          )}
        >
          {quizData.subject}
        </span>
      </div>
      <div className="mt-5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Question {currentIndex + 1} of {total}</span>
          <span className="flex items-center gap-1">
            <Clock className="size-3" />
            {quizData.timeLimitMin} min
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200/70">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-400"
            animate={{ width: `${((currentIndex + 1) / total) * 100}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
      </div>
      <h2 className="mt-6 text-lg font-bold leading-snug text-slate-900">{question.question}</h2>
      <div className="mt-5 flex flex-col gap-2.5">
        {question.options.map((option, i) => (
          <button
            key={i}
            type="button"
            onClick={() => selectOption(i)}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-sm font-medium transition-all",
              currentAnswer === String(i)
                ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-[0_12px_26px_-12px_rgba(99,102,241,0.7)]"
                : "bg-white/85 text-slate-700 ring-1 ring-slate-200/80 hover:ring-indigo-300 hover:shadow-lg",
            )}
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                currentAnswer === String(i) ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500",
              )}
            >
              {String.fromCharCode(65 + i)}
            </span>
            {option}
          </button>
        ))}
      </div>
      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={next}
          disabled={!currentAnswer || submitting}
          className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition-all hover:-translate-y-px disabled:opacity-40 disabled:hover:translate-y-0"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : currentIndex + 1 >= total ? (
            "Submit quiz"
          ) : (
            "Next question"
          )}
          {!submitting && <Play className="size-3.5" />}
        </button>
      </div>
    </GlassPanel>
  );
}

export function Quizzes() {
  const [activeQuizId, setActiveQuizId] = useState<Id<"teacherQuizzes"> | null>(null);
  const classQuizzes = useQuery(api.quizzes.myClassQuizzes);
  const quizHistory = useQuery(api.quizzes.myQuizHistory);
  const [refreshKey, setRefreshKey] = useState(0);

  if (activeQuizId) {
    return (
      <div className="flex flex-col gap-6">
        <ScreenHeader title="Quiz" subtitle="Take your time — Zorbi believes in you." />
        <QuizPlayer
          key={`${activeQuizId}-${refreshKey}`}
          quizId={activeQuizId}
          onExit={() => setActiveQuizId(null)}
          onComplete={() => setRefreshKey((k) => k + 1)}
        />
      </div>
    );
  }

  const loading = classQuizzes === undefined;
  const quizzes = classQuizzes ?? [];
  const history = quizHistory ?? [];

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader
        title="Quizzes"
        subtitle="Test yourself and watch your mastery grow."
      />

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-indigo-400" />
        </div>
      ) : quizzes.length === 0 ? (
        <GlassPanel className="py-12 text-center">
          <Trophy className="mx-auto size-10 text-slate-300" />
          <p className="mt-3 text-sm text-slate-400">
            No quizzes available yet. Your teacher will publish them here.
          </p>
        </GlassPanel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quizzes.map((quiz) => (
            <GlassPanel
              key={quiz._id}
              className="group flex flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Trophy className="size-5" />
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-medium",
                    SUBJECT_BADGE[quiz.subject] ?? "bg-slate-100 text-slate-500",
                  )}
                >
                  {quiz.subject}
                </span>
              </div>
              <h3 className="mt-4 text-[15px] font-bold text-slate-900">{quiz.title}</h3>
              <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-400">
                <span>{quiz.questionCount} questions</span>
                <span className="flex items-center gap-1">
                  <Clock className="size-3" />
                  {quiz.timeLimitMin} min
                </span>
              </div>
              {quiz.status === "not_started" ? (
                <button
                  type="button"
                  onClick={() => setActiveQuizId(quiz._id)}
                  className="mt-5 flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-all hover:-translate-y-px"
                >
                  <Play className="size-3.5" />
                  Start Quiz
                </button>
              ) : (
                <div className="mt-5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <CheckCircle2 className="size-4 text-emerald-500" />
                    <span className="font-semibold text-emerald-600">{quiz.accuracy}%</span>
                    <span className="text-slate-400">· +{quiz.xpEarned} XP</span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">Completed</span>
                </div>
              )}
            </GlassPanel>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <div>
          <ScreenHeader title="History" subtitle="Your recent quiz results." className="mb-4" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.slice(0, 6).map((quiz) => (
              <GlassPanel key={quiz.attemptId} className="flex items-center gap-3.5 p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-semibold text-slate-800">{quiz.title}</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {quiz.subject} · {new Date(quiz.completedAt).toLocaleDateString()}
                  </div>
                </div>
                <span className="text-sm font-bold text-emerald-600">{quiz.accuracy}%</span>
              </GlassPanel>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
