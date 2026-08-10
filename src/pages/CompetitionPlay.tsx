import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Loader2,
  Medal,
  Sparkles,
  Timer,
  Trophy,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { BlobLogo } from "@/components/mascot/BlobLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { levelTitle } from "@/lib/competitions";
import type { Doc } from "@/convex/_generated/dataModel";

type Result = {
  status: "completed" | "already_completed";
  score: number;
  total: number;
  accuracy: number;
  rank: number | null;
  xpEarned: number;
  level: number;
  xp: number;
  streak: number;
  achievements: { key: string; label: string; emoji: string; description?: string }[];
};

function formatTime(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatClock(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

const STORAGE_KEY = (id: string) => `zorbi:play:${id}`;

export default function CompetitionPlay() {
  const { id } = useParams();
  const { user } = useAuth();
  const competitionId = id as Doc<"competitions">["_id"];

  const data = useQuery(api.competitions.getForPlay, { competitionId });
  const leaderboard = useQuery(api.competitions.competitionLeaderboard, {
    competitionId,
  });
  const startMutation = useMutation(api.competitions.start);
  const submitMutation = useMutation(api.competitions.submit);

  const [phase, setPhase] = useState<"idle" | "quiz" | "submitting" | "results">("idle");
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const competition = data?.competition ?? null;
  const participation = data?.participation ?? null;
  const questions = data?.questions ?? [];

  const competitionIdString = competitionId.toString();
  const liveClock = useNow(phase === "quiz" && startedAt !== null);

  // Restore an in-progress attempt from local storage (refresh-safe).
  useEffect(() => {
    if (!participation || participation.status === "completed") return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY(competitionIdString));
      if (saved) {
        const parsed = JSON.parse(saved) as {
          answers: (number | null)[];
          currentIndex: number;
          startedAt: number;
        };
        if (Array.isArray(parsed.answers) && typeof parsed.startedAt === "number") {
          setAnswers(parsed.answers);
          setCurrentIndex(parsed.currentIndex ?? 0);
          setStartedAt(parsed.startedAt);
        }
      }
    } catch {
      /* ignore corrupt storage */
    }
  }, [participation, competitionIdString]);

  // If the student already completed this competition, jump straight to results.
  useEffect(() => {
    if (participation?.status === "completed" && participation.score !== undefined) {
      setResult({
        status: "completed",
        score: participation.score,
        total: participation.totalQuestions ?? 0,
        accuracy: participation.accuracy ?? 0,
        rank: participation.rank ?? null,
        xpEarned: participation.xpEarned ?? 0,
        level: user?.level ?? 1,
        xp: user?.xp ?? 0,
        streak: user?.streak ?? 0,
        achievements: [],
      });
      setPhase("results");
    }
  }, [participation, user]);

  const persist = useCallback(
    (nextAnswers: (number | null)[], index: number, started: number | null) => {
      try {
        if (started) {
          localStorage.setItem(
            STORAGE_KEY(competitionIdString),
            JSON.stringify({ answers: nextAnswers, currentIndex: index, startedAt: started }),
          );
        }
      } catch {
        /* storage unavailable */
      }
    },
    [competitionIdString],
  );

  const handleStart = async () => {
    try {
      await startMutation({ competitionId });
      const now = Date.now();
      setStartedAt(now);
      setAnswers(Array(questions.length).fill(null));
      setCurrentIndex(0);
      persist(Array(questions.length).fill(null), 0, now);
      setPhase("quiz");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't start the challenge.");
    }
  };

  const handleSubmit = async (auto = false) => {
    if (phase === "submitting" || startedAt === null) return;
    const unanswered = answers.filter((a) => a === null).length;
    if (unanswered > 0 && !auto) {
      toast.warning(`${unanswered} question${unanswered === 1 ? "" : "s"} unanswered — they'll count as wrong.`);
    }
    setPhase("submitting");
    try {
      const res = await submitMutation({
        competitionId,
        answers: answers.map((a) => (a === null ? -1 : a)),
        timeTakenMs: Date.now() - startedAt,
      });
      setResult(res);
      setPhase("results");
      try {
        localStorage.removeItem(STORAGE_KEY(competitionIdString));
      } catch {
        /* ignore */
      }
    } catch (err) {
      setPhase("quiz");
      toast.error(err instanceof Error ? err.message : "Couldn't submit your answers.");
    }
  };

  const selectAnswer = (index: number) => {
    const next = [...answers];
    next[currentIndex] = index;
    setAnswers(next);
    persist(next, currentIndex, startedAt);
    // Auto-advance unless it's the last question.
    if (currentIndex < questions.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      persist(next, nextIndex, startedAt);
    }
  };

  const goNext = () => {
    if (currentIndex < questions.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      persist(answers, nextIndex, startedAt);
    } else {
      handleSubmit();
    }
  };

  // Timer — auto-submit when time runs out.
  const remainingMs = useMemo(() => {
    if (startedAt === null || !competition) return competition ? competition.durationMin * 60_000 : 0;
    return Math.max(0, competition.durationMin * 60_000 - (liveClock - startedAt));
  }, [startedAt, liveClock, competition]);

  useEffect(() => {
    if (phase === "quiz" && remainingMs === 0 && startedAt !== null) {
      handleSubmit(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingMs, phase, startedAt]);

  if (data === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (!competition) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <BlobLogo className="size-14" />
        <h1 className="mt-6 text-2xl font-bold tracking-tight">Competition not found</h1>
        <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          This competition doesn't exist or was removed by the Zorbi team.
        </p>
        <Link to="/competitions" className="mt-6">
          <Button className="cursor-pointer">Back to competitions</Button>
        </Link>
      </main>
    );
  }

  /* ------------------------------------------------------------ */
  /* Results                                                       */
  /* ------------------------------------------------------------ */
  if (phase === "results" && result) {
    const perfect = result.accuracy === 100;
    const top = leaderboard?.entries ?? [];
    const myEntry = top.find((e) => e.rank === result.rank);
    const myRankInBoard =
      myEntry ?? { rank: result.rank ?? 0, name: "You", score: result.score, xpEarned: result.xpEarned };

    return (
      <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
        <div className="mx-auto w-full max-w-3xl">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to dashboard
          </Link>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="mt-8 overflow-hidden rounded-2xl border border-border/80 bg-card"
          >
            <div className="border-b border-border/70 bg-[#5b7fd4]/5 px-6 py-10 text-center sm:px-10">
              <p className="text-4xl">{perfect ? "🏆" : "🎉"}</p>
              <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                {perfect ? "Perfect score!" : "Challenge complete!"}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">{competition.title}</p>
              <div className="mx-auto mt-8 flex max-w-md items-center justify-center gap-3 sm:gap-5">
                <div className="flex-1 rounded-2xl border border-border/80 bg-background px-4 py-5">
                  <p className="text-3xl font-bold tabular-nums tracking-tight">
                    {result.score}
                    <span className="text-base font-medium text-muted-foreground">/{result.total}</span>
                  </p>
                  <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Score
                  </p>
                </div>
                <div className="flex-1 rounded-2xl border border-border/80 bg-background px-4 py-5">
                  <p className="text-3xl font-bold tabular-nums tracking-tight">{result.accuracy}%</p>
                  <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Accuracy
                  </p>
                </div>
                <div className="flex-1 rounded-2xl border border-border/80 bg-background px-4 py-5">
                  <p className="text-3xl font-bold tabular-nums tracking-tight">
                    {result.rank ? `#${result.rank}` : "—"}
                  </p>
                  <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Rank
                  </p>
                </div>
              </div>

              <div className="mx-auto mt-6 flex max-w-md items-center justify-center gap-4 rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-6 py-4">
                <Zap className="size-5 text-[#4a6fd6]" />
                <p className="text-sm font-semibold tracking-tight">
                  +{result.xpEarned} XP
                </p>
                <span className="text-muted-foreground">·</span>
                <p className="text-sm text-muted-foreground">
                  Level {result.level} · {levelTitle(result.level)} · {result.xp} total XP
                </p>
                <span className="flex items-center gap-1 text-sm font-semibold text-[#ff9d6f]">
                  <Flame className="size-4" />
                  {result.streak}
                </span>
              </div>
            </div>

            <div className="px-6 py-8 sm:px-10">
              {/* Achievements */}
              {result.achievements.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold tracking-tight uppercase text-muted-foreground">
                    Achievements unlocked
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {result.achievements.map((achievement, index) => (
                      <motion.div
                        key={achievement.key}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 + index * 0.15, duration: 0.4 }}
                        className="flex items-center gap-3 rounded-xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 px-4 py-3"
                      >
                        <span className="text-2xl">{achievement.emoji}</span>
                        <div>
                          <p className="text-sm font-semibold tracking-tight">
                            {achievement.label}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {achievement.description}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Leaderboard */}
              <div className="mt-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold tracking-tight uppercase text-muted-foreground">
                    Leaderboard
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    {leaderboard?.totalCompleted ?? 0} finished
                  </span>
                </div>
                <div className="mt-4 space-y-2">
                  {top.slice(0, 5).map((entry) => (
                    <div
                      key={entry.rank}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                        entry.rank === result.rank
                          ? "border-[#5b7fd4]/50 bg-[#5b7fd4]/10"
                          : "border-border/70 bg-muted/20"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex size-7 items-center justify-center rounded-full border border-border/80 bg-background text-xs font-bold">
                          {entry.rank === 1 ? <Crown className="size-3.5 text-[#c9a227]" /> : entry.rank === 2 ? <Medal className="size-3.5 text-[#9aa5b5]" /> : entry.rank === 3 ? <Medal className="size-3.5 text-[#c98d5e]" /> : entry.rank}
                        </span>
                        <span className="font-semibold tracking-tight">
                          {entry.rank === result.rank ? `${entry.name} (you)` : entry.name}
                        </span>
                      </div>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {entry.score}/{entry.total} · {formatTime(entry.timeTakenMs)}
                      </span>
                    </div>
                  ))}
                  {result.rank && result.rank > 5 && (
                    <div className="flex items-center justify-between rounded-xl border border-[#5b7fd4]/50 bg-[#5b7fd4]/10 px-4 py-3 text-sm">
                      <div className="flex items-center gap-3">
                        <span className="flex size-7 items-center justify-center rounded-full border border-border/80 bg-background text-xs font-bold">
                          {result.rank}
                        </span>
                        <span className="font-semibold tracking-tight">You</span>
                      </div>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {result.score}/{result.total}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/leaderboards" className="flex-1">
                  <Button variant="outline" className="w-full cursor-pointer">
                    View leaderboards
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
                <Link to="/dashboard" className="flex-1">
                  <Button className="w-full cursor-pointer">
                    Back to dashboard
                    <Trophy className="ml-2 size-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------ */
  /* Competition not open yet / ended                              */
  /* ------------------------------------------------------------ */
  if (competition.status === "upcoming") {
    const startsIn = Math.max(0, competition.startAt - Date.now());
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
          <Clock className="size-6 text-[#4a6fd6]" />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">{competition.title}</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          This competition starts soon. You've {participation ? "joined" : "not joined"} —{" "}
          {participation ? "come back when it goes live." : "join to lock in your spot."}
        </p>
        <p className="mt-6 rounded-xl border border-border/80 bg-card px-5 py-3 text-sm font-semibold tabular-nums text-muted-foreground">
          Starts in {Math.floor(startsIn / 3600_000)}h{" "}
          {Math.floor((startsIn % 3600_000) / 60_000)}m
        </p>
        <div className="mt-8 flex gap-3">
          <Link to="/competitions">
            <Button variant="outline" className="cursor-pointer">
              Back to competitions
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button className="cursor-pointer">Back to dashboard</Button>
          </Link>
        </div>
      </main>
    );
  }

  if (competition.status === "completed" && !participation) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-muted">
          <Flag2 />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">Competition ended</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          {competition.title} has finished. Head to the leaderboards to see the
          results — and join the next challenge while it's still open.
        </p>
        <div className="mt-8 flex gap-3">
          <Link to="/leaderboards">
            <Button className="cursor-pointer">View leaderboards</Button>
          </Link>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------ */
  /* Intro / start screen                                          */
  /* ------------------------------------------------------------ */
  if (phase === "idle") {
    return (
      <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
        <div className="mx-auto w-full max-w-2xl">
          <Link
            to="/competitions"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            All competitions
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="mt-8 rounded-2xl border border-border/80 bg-card p-7 sm:p-10"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-600">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                Live now
              </span>
              <span className="rounded-full border border-border/80 bg-muted px-3 py-1 text-[11px] font-medium text-muted-foreground">
                {competition.category}
              </span>
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
              {competition.title}
            </h1>
            <p className="mt-3 text-base leading-7 text-muted-foreground">
              {competition.description}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Timer, label: "Duration", value: `${competition.durationMin} min` },
                { icon: Trophy, label: "Questions", value: String(questions.length) },
                { icon: Trophy, label: "Subject", value: competition.subject },
                { icon: Zap, label: "Reward", value: `+${competition.xpReward} XP` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-border/70 bg-muted/30 px-3 py-3.5 text-center">
                  <stat.icon className="mx-auto size-4 text-[#5b7fd4]" />
                  <p className="mt-2 text-sm font-bold tracking-tight">{stat.value}</p>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-7 rounded-xl border border-border/70 bg-muted/30 px-5 py-4 text-sm leading-6 text-muted-foreground">
              <p className="font-semibold text-foreground">Before you start</p>
              <ul className="mt-2 space-y-1.5">
                <li>· {questions.length} questions, one shot at each.</li>
                <li>· The clock starts the moment you begin — it won't wait.</li>
                <li>· Your progress is saved if you accidentally refresh.</li>
                <li>· XP is awarded instantly when you submit.</li>
              </ul>
            </div>

            <Button className="mt-7 w-full cursor-pointer" size="lg" onClick={handleStart}>
              <Sparkles className="mr-2 size-4" />
              Start Challenge
            </Button>
          </motion.div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------ */
  /* Quiz                                                          */
  /* ------------------------------------------------------------ */
  const question = questions[currentIndex];
  const selected = answers[currentIndex];

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8">
      <div className="mx-auto w-full max-w-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              {competition.subject}
            </span>
            <span className="truncate text-sm font-semibold tracking-tight">
              {competition.title}
            </span>
          </div>
          <div
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold tabular-nums ${
              remainingMs < 60_000
                ? "border-red-500/30 bg-red-500/10 text-red-600"
                : "border-border/80 bg-card text-foreground"
            }`}
          >
            <Timer className="size-4" />
            {formatClock(Math.ceil(remainingMs / 1000))}
          </div>
        </div>

        {/* Progress */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold tabular-nums">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="text-muted-foreground">
              {answers.filter((a) => a !== null).length} answered
            </span>
          </div>
          <div className="mt-2 flex gap-1">
            {questions.map((_, index) => (
              <div
                key={index}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  index < currentIndex || (index === currentIndex && selected !== null)
                    ? "bg-[#5b7fd4]"
                    : index === currentIndex
                      ? "bg-[#7ea2ff]/60"
                      : "bg-muted"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Question */}
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, ease: [0.21, 0.47, 0.32, 0.98] }}
          className="mt-8 rounded-2xl border border-border/80 bg-card p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold leading-7 tracking-tight sm:text-xl">
            {question.question}
          </h2>
          <div className="mt-6 grid gap-3">
            {question.options.map((option, optionIndex) => {
              const isSelected = selected === optionIndex;
              return (
                <button
                  key={optionIndex}
                  type="button"
                  onClick={() => selectAnswer(optionIndex)}
                  className={`group flex cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-all duration-200 ${
                    isSelected
                      ? "border-[#5b7fd4] bg-[#5b7fd4]/10"
                      : "border-border/80 bg-background hover:border-[#5b7fd4]/40"
                  }`}
                >
                  <span
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      isSelected
                        ? "border-[#5b7fd4] bg-[#5b7fd4] text-white"
                        : "border-border/80 bg-muted text-muted-foreground group-hover:text-foreground"
                    }`}
                  >
                    {String.fromCharCode(65 + optionIndex)}
                  </span>
                  <span className="text-sm font-medium leading-6 sm:text-base">
                    {option}
                  </span>
                  {isSelected && <CheckCircle2 className="ml-auto size-5 shrink-0 text-[#4a6fd6]" />}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-between gap-4">
          <Button
            variant="ghost"
            className="cursor-pointer text-muted-foreground hover:text-foreground"
            onClick={() => {
              if (currentIndex > 0) {
                const prev = currentIndex - 1;
                setCurrentIndex(prev);
                persist(answers, prev, startedAt);
              }
            }}
            disabled={currentIndex === 0}
          >
            <ArrowLeft className="mr-1.5 size-4" />
            Back
          </Button>
          <p className="hidden text-xs text-muted-foreground sm:block">
            {questions.length - answers.filter((a) => a !== null).length} left to answer
          </p>
          <Button
            className="cursor-pointer"
            onClick={goNext}
            disabled={phase === "submitting"}
          >
            {phase === "submitting" ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Scoring…
              </>
            ) : currentIndex === questions.length - 1 ? (
              "Submit answers"
            ) : (
              <>
                Next
                <ArrowRight className="ml-2 size-4" />
              </>
            )}
          </Button>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <AlertTriangle className="size-3.5" />
          Progress autosaves — closing or refreshing keeps your answers.
        </p>
      </div>
    </main>
  );
}

// Small inline icon to avoid importing Flag (name clash with nothing — keeping local).
function Flag2() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-6 text-muted-foreground">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" x2="4" y1="22" y2="15" />
    </svg>
  );
}
