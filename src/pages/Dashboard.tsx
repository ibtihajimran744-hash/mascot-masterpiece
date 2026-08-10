import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Clock,
  Flame,
  GraduationCap,
  Loader2,
  LogOut,
  Rocket,
  School,
  Settings,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { BlobLogo } from "@/components/mascot/BlobLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { questLabel } from "@/lib/onboarding";
import { levelTitle, xpProgress } from "@/lib/competitions";
import {
  LESSON_STATUS_META,
  lessonDisplayStatus,
  subjectEmoji,
} from "@/lib/academics";
import type { Doc } from "@/convex/_generated/dataModel";

const statusLabel: Record<Doc<"purchases">["status"], string> = {
  demo: "Demo order",
  pending: "Pending",
  paid: "Confirmed",
};

const bookingStatusLabel: Record<Doc<"tutorBookings">["status"], string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

function formatAmount(amount: number, currency: string): string {
  const value = (amount / 100).toLocaleString("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: amount % 100 === 0 ? 0 : 2,
  });
  return value;
}

function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function firstWord(name?: string): string {
  return name?.split(" ")[0] ?? "there";
}

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const overview = useQuery(api.home.studentOverview);
  const studentToday = useQuery(api.academics.studentToday);
  const published = useQuery(api.competitions.listPublished);
  const participations = useQuery(api.competitions.myParticipations);
  const joinCompetition = useMutation(api.competitions.join);
  const purchases = useQuery(api.purchases.listMyPurchases);
  const bookings = useQuery(api.tutors.listMyBookings);
  const cancelBooking = useMutation(api.tutors.cancelBooking);

  const [showLibrary, setShowLibrary] = useState(false);

  useEffect(() => {
    if (searchParams.get("purchase") === "success") {
      toast.success("Order placed — welcome to your learning library.");
      searchParams.delete("purchase");
      navigate("/dashboard", { replace: true });
    }
  }, [searchParams, navigate]);

  // Onboarding gate — students who haven't completed onboarding are sent to
  // the wizard. A returning user who already completed it never sees it again.
  if (user && !user.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  // Role-based home: teachers and school admins get their own portals.
  // The role was set once during onboarding and is never asked again.
  if (user?.onboardingRole === "teacher") {
    return <Navigate to="/tutors/workspace" replace />;
  }
  if (user?.onboardingRole === "school_admin") {
    return <Navigate to="/school/admin" replace />;
  }

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const handleCancel = async (bookingId: string) => {
    try {
      await cancelBooking({ bookingId: bookingId as Doc<"tutorBookings">["_id"] });
      toast.success("Booking cancelled.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "The booking could not be cancelled.",
      );
    }
  };

  const handleJoin = async (competitionId: string) => {
    try {
      await joinCompetition({
        competitionId: competitionId as Doc<"competitions">["_id"],
      });
      toast.success("You're in — let's go!");
      navigate(`/competitions/${competitionId}/play`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't join right now.");
    }
  };

  const joinedIds = useMemo(
    () =>
      new Set(
        (participations ?? []).map((p) => p.participation.competitionId.toString()),
      ),
    [participations],
  );

  // Personalized recommendations: live/upcoming competitions matching the
  // student's subjects first, then soonest.
  const recommended = useMemo(() => {
    if (!published) return [];
    const subjects = user?.primarySubjects?.length
      ? user.primarySubjects
      : (user?.subjects ?? []);
    const open = published.filter(
      (c) =>
        (c.status === "live" || c.status === "upcoming") &&
        !joinedIds.has(c._id.toString()),
    );
    return [...open]
      .sort((a, b) => {
        const aMatch = subjects.includes(a.subject) ? 1 : 0;
        const bMatch = subjects.includes(b.subject) ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
        return a.startAt - b.startAt;
      })
      .slice(0, 4);
  }, [published, joinedIds, user]);

  const progress = xpProgress(overview?.xp ?? 0);
  const loading = overview === undefined || published === undefined;

  const missionDone = overview?.mission.done ?? 0;
  const missionTarget = overview?.mission.target ?? 2;

  const quizLink = studentToday?.ok && studentToday.todaysQuiz
    ? `/quiz/${studentToday.todaysQuiz._id}`
    : "/dashboard";

  const quickActions = [
    { icon: BrainCircuit, label: "AI Tutor", to: "/tutor" },
    { icon: Swords, label: "Competitions", to: "/competitions" },
    { icon: ClipboardList, label: "Daily Quiz", to: quizLink },
    { icon: BookOpen, label: "Learning", to: "/catalog" },
    { icon: School, label: "My School", to: user?.schoolSlug ? `/schools/${user.schoolSlug}` : "/schools" },
    { icon: Trophy, label: "Leaderboards", to: "/leaderboards" },
  ];

  const todaysQuiz = studentToday?.ok && studentToday.todaysQuiz
    ? studentToday.todaysQuiz
    : null;
  const quizCompleted = todaysQuiz?.attempt?.status === "completed";

  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        {/* Header */}
        <header className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <BlobLogo className="size-12 shrink-0" />
            <div>
              <p className="eyebrow">Student home</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Welcome back, {firstWord(user?.name)} 👋
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                {missionDone > 0
                  ? `Mission progress: ${missionDone}/${missionTarget} today. Keep it up!`
                  : "Something to do, something to win, something to achieve — all right here."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {user?.initialQuest && (
              <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-4 py-2 text-sm font-medium text-muted-foreground">
                <Target className="size-4 text-[#5b7fd4]" />
                Quest: {questLabel(user.initialQuest)}
              </span>
            )}
            <Link to="/account">
              <Button
                type="button"
                variant="outline"
                className="cursor-pointer gap-2"
              >
                <Settings className="size-4" />
                Settings
              </Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              className="cursor-pointer gap-2"
              onClick={handleSignOut}
            >
              <LogOut className="size-4" />
              Sign out
            </Button>
          </div>
        </header>

        {loading ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Level / XP / streak stats */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-border/80 bg-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Level {progress.level}
                  </p>
                  <span className="flex size-9 items-center justify-center rounded-xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 text-sm font-bold text-[#4a6fd6]">
                    {progress.level}
                  </span>
                </div>
                <p className="mt-3 text-lg font-bold tracking-tight">
                  {levelTitle(progress.level)}
                </p>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress.pct}%` }}
                    transition={{ duration: 0.9, ease: [0.21, 0.47, 0.32, 0.98] }}
                    className="h-full rounded-full bg-[#7ea2ff]"
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {progress.intoLevel} / {progress.levelSpan} XP to level{" "}
                  {progress.level + 1}
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Total XP
                  </p>
                  <Zap className="size-4 text-[#7ea2ff]" />
                </div>
                <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums">
                  {overview?.xp.toLocaleString() ?? 0}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {overview?.completedCount ?? 0} competition
                  {(overview?.completedCount ?? 0) === 1 ? "" : "s"} completed
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Streak
                  </p>
                  <Flame className={`size-4 ${(overview?.streak ?? 0) > 0 ? "text-[#ff9d6f]" : "text-muted-foreground"}`} />
                </div>
                <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums">
                  {overview?.streak ?? 0}
                  <span className="ml-1 text-base font-medium text-muted-foreground">
                    {overview?.streak === 1 ? "day" : "days"}
                  </span>
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {overview?.streak ? "Complete a challenge today to keep it alive." : "Complete one challenge today to start one."}
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Global rank
                  </p>
                  <Trophy className="size-4 text-[#c9a227]" />
                </div>
                <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums">
                  {overview?.globalRank ? `#${overview.globalRank}` : "—"}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {overview?.globalRank
                    ? "Climb the leaderboard — one challenge at a time."
                    : "Earn your first XP to join the leaderboard."}
                </p>
              </div>
            </section>

            {/* Today's mission */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
              className="relative overflow-hidden rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 p-6 sm:p-8"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-[#7ea2ff]/10 blur-2xl"
              />
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-background">
                    <Sparkles className="size-5 text-[#4a6fd6]" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4a6fd6]">
                      Today's Mission
                    </p>
                    <h2 className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl">
                      {overview?.mission.title}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {overview?.mission.detail}
                    </p>
                  </div>
                </div>
                <div className="w-full max-w-sm">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold tabular-nums">
                      {missionDone}/{missionTarget} done
                    </span>
                    <span className="text-muted-foreground">
                      {missionDone >= missionTarget ? "Complete! 🎉" : "Challenges completed today"}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#5b7fd4]/15">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (missionDone / Math.max(1, missionTarget)) * 100)}%` }}
                      transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
                      className="h-full rounded-full bg-[#5b7fd4]"
                    />
                  </div>
                  <Link to="/competitions" className="mt-4 block">
                    <Button className="w-full cursor-pointer">
                      Continue mission
                      <ArrowRight className="ml-2 size-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.section>

            {/* Today at school + daily quiz */}
            <section className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
              {/* Today at school */}
              <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CalendarDays className="size-4 text-[#5b7fd4]" />
                    <h2 className="text-base font-semibold tracking-tight">
                      {studentToday?.ok && studentToday.hasSchool
                        ? `Today at ${studentToday.school.name}`
                        : "Today at School"}
                    </h2>
                  </div>
                  {studentToday?.ok && studentToday.hasSchool && studentToday.klass && (
                    <span className="rounded-full border border-border/80 bg-muted px-3 py-1 text-[11px] font-semibold text-muted-foreground">
                      {studentToday.klass.grade} · {studentToday.klass.name}
                    </span>
                  )}
                </div>

                {studentToday === undefined ? (
                  <div className="mt-6 flex items-center justify-center py-10">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                ) : !studentToday.ok || !studentToday.hasSchool ? (
                  <div className="mt-5 rounded-2xl border border-dashed border-border px-5 py-8 text-center">
                    <p className="text-2xl">🏫</p>
                    <p className="mt-3 text-sm font-semibold tracking-tight">
                      Is your school on Zorbi?
                    </p>
                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-muted-foreground">
                      Once your school joins, your daily lessons, quizzes and
                      class rank will appear here.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                      <Link to="/schools">
                        <Button size="sm" className="cursor-pointer">
                          Find My School
                        </Button>
                      </Link>
                      <Link to="/affiliate">
                        <Button size="sm" variant="outline" className="cursor-pointer">
                          Invite My School
                        </Button>
                      </Link>
                    </div>
                  </div>
                ) : studentToday.todaysLessons.length === 0 ? (
                  <div className="mt-5 rounded-2xl border border-dashed border-border px-5 py-8 text-center">
                    <p className="text-2xl">🌤️</p>
                    <p className="mt-3 text-sm font-semibold tracking-tight">
                      No lessons scheduled today
                    </p>
                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-muted-foreground">
                      Your school hasn't scheduled learning for today yet —
                      check back after your teachers update the plan.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {studentToday.todaysLessons.map((lesson) => {
                      const display = lessonDisplayStatus(lesson.status, lesson.scheduledAt);
                      const meta = LESSON_STATUS_META[display];
                      return (
                        <li
                          key={lesson._id}
                          className="rounded-2xl border border-border/70 bg-muted/20 p-4 transition-colors duration-300 hover:border-[#5b7fd4]/30"
                        >
                          <div className="flex items-start gap-3.5">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-background text-lg">
                              {subjectEmoji(lesson.subject)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold tracking-tight">
                                  {lesson.subject}
                                </p>
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.chip}`}
                                >
                                  <span className={`size-1.5 rounded-full ${meta.dot}`} />
                                  {meta.label}
                                </span>
                              </div>
                              <p className="mt-1 truncate text-sm text-foreground/90">
                                {lesson.topic}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {lesson.chapter}
                                {lesson.teacherName ? ` · ${lesson.teacherName}` : ""}
                              </p>
                            </div>
                            {lesson.quizStatus === "published" && lesson.quizId && (
                              <Link
                                to={`/quiz/${lesson.quizId}`}
                                className="shrink-0"
                              >
                                <Button size="sm" variant="outline" className="cursor-pointer">
                                  Quiz
                                </Button>
                              </Link>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Today's quiz */}
              <div className="relative overflow-hidden rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 p-6 sm:p-7">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-[#7ea2ff]/10 blur-2xl"
                />
                <div className="flex items-center gap-2.5">
                  <ClipboardList className="size-4 text-[#4a6fd6]" />
                  <h2 className="text-base font-semibold tracking-tight">
                    Today's Quiz
                  </h2>
                </div>
                {studentToday === undefined ? (
                  <div className="mt-6 flex items-center justify-center py-10">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                ) : !todaysQuiz ? (
                  <div className="mt-5 rounded-2xl border border-dashed border-border px-5 py-8 text-center">
                    <p className="text-2xl">📝</p>
                    <p className="mt-3 text-sm font-semibold tracking-tight">
                      No quiz published yet
                    </p>
                    <p className="mx-auto mt-1.5 max-w-xs text-xs leading-5 text-muted-foreground">
                      When your teacher publishes a quiz for today's lessons,
                      it'll show up here ready to go.
                    </p>
                  </div>
                ) : quizCompleted ? (
                  <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-7 text-center">
                    <p className="text-2xl">🎉</p>
                    <p className="mt-2 text-sm font-semibold tracking-tight">
                      Quiz complete!
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {todaysQuiz.attempt?.accuracy}% · +
                      {todaysQuiz.attempt?.xpEarned} XP earned
                    </p>
                    <Link to={`/quiz/${todaysQuiz._id}`} className="mt-5 block">
                      <Button variant="outline" size="sm" className="cursor-pointer">
                        View results
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="mt-5">
                    <p className="text-lg font-bold tracking-tight">
                      {todaysQuiz.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {todaysQuiz.subject}
                    </p>
                    <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <ClipboardList className="size-3.5" />
                        {todaysQuiz.questionCount} questions
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="size-3.5" />
                        {todaysQuiz.timeLimitMin} min
                      </span>
                      <span className="flex items-center gap-1.5 font-semibold text-[#4a6fd6]">
                        <Zap className="size-3.5" />
                        +{todaysQuiz.xpCompletion} XP
                      </span>
                    </div>
                    <Link to={`/quiz/${todaysQuiz._id}`} className="mt-5 block">
                      <Button className="w-full cursor-pointer">
                        Start Quiz
                        <ArrowRight className="ml-2 size-4" />
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </section>

            {/* Quick actions */}
            <section>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {quickActions.map((action) => (
                  <Link
                    key={action.label}
                    to={action.to}
                    className="group flex flex-col items-center gap-2.5 rounded-2xl border border-border/80 bg-card px-4 py-5 text-center transition-all duration-300 hover:-translate-y-0.5 hover:border-[#5b7fd4]/40"
                  >
                    <span className="flex size-10 items-center justify-center rounded-xl border border-border/80 bg-muted transition-colors duration-300 group-hover:border-transparent group-hover:bg-[#5b7fd4]/10">
                      <action.icon className="size-4 text-[#5b7fd4]" />
                    </span>
                    <span className="text-xs font-semibold tracking-tight">
                      {action.label}
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {/* Main grid: competitions + school/rank/achievements */}
            <section className="grid gap-6 lg:grid-cols-3">
              {/* Recommended competitions */}
              <div className="lg:col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight">
                      🏆 Compete on Zorbi
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Challenge yourself. Climb the leaderboard. Earn XP.
                    </p>
                  </div>
                  <Link
                    to="/competitions"
                    className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#4a6fd6] transition-opacity hover:opacity-70"
                  >
                    All competitions
                    <ArrowRight className="size-4" />
                  </Link>
                </div>

                {recommended.length === 0 ? (
                  <div className="mt-5 flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
                    <Swords className="size-8 text-muted-foreground" />
                    <h3 className="mt-5 text-lg font-semibold tracking-tight">
                      No competitions yet
                    </h3>
                    <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                      New challenges are coming soon — the Zorbi team is
                      preparing fresh battles.
                    </p>
                    <Link to="/competitions" className="mt-6">
                      <Button variant="outline" className="cursor-pointer">
                        Browse competitions
                        <ArrowRight className="ml-2 size-4" />
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    {recommended.map((competition, index) => (
                      <motion.div
                        key={competition._id}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.06, duration: 0.5 }}
                        className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-5 transition-colors duration-300 hover:border-[#5b7fd4]/40 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-4">
                          <span
                            className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border text-base ${
                              competition.status === "live"
                                ? "border-emerald-500/30 bg-emerald-500/10"
                                : "border-[#5b7fd4]/30 bg-[#5b7fd4]/10"
                            }`}
                          >
                            {competition.subject === "Mathematics" ? "📐" : competition.subject === "Physics" ? "🔬" : competition.subject === "Computer Science" ? "💻" : competition.subject === "Chemistry" ? "🧪" : competition.subject === "English" ? "📖" : "🧠"}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold tracking-tight">
                                {competition.title}
                              </h3>
                              {competition.status === "live" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">
                                  <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                                  Live
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {competition.subject} · {competition.difficulty} ·{" "}
                              {formatDuration(competition.durationMin)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 pl-14 sm:pl-0">
                          <div className="text-right">
                            <p className="flex items-center justify-end gap-1 text-sm font-semibold tabular-nums">
                              <Users className="size-3.5 text-muted-foreground" />
                              {competition.participantCount}
                            </p>
                            <p className="mt-0.5 flex items-center justify-end gap-1 text-xs font-semibold text-[#4a6fd6]">
                              <Zap className="size-3.5" />+{competition.xpReward} XP
                            </p>
                          </div>
                          <Button
                            className="shrink-0 cursor-pointer"
                            size="sm"
                            onClick={() => handleJoin(competition._id)}
                          >
                            Join
                            <ArrowRight className="ml-1.5 size-3.5" />
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right column */}
              <div className="flex flex-col gap-6">
                {/* School */}
                <section className="rounded-2xl border border-border/80 bg-card p-6">
                  <div className="flex items-center gap-2.5">
                    <School className="size-4 text-[#5b7fd4]" />
                    <h2 className="text-sm font-semibold tracking-tight uppercase text-muted-foreground">
                      Your School
                    </h2>
                  </div>
                  {overview?.school ? (
                    <>
                      <p className="mt-4 text-lg font-bold tracking-tight">
                        {overview.school.name}
                      </p>
                      {overview.school.className && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {overview.school.className}
                        </p>
                      )}
                      <div className="mt-5 space-y-3">
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-sm">
                          <span className="text-muted-foreground">School rank</span>
                          <span className="font-bold tabular-nums">
                            {overview.schoolRank ? `#${overview.schoolRank}` : "—"}
                          </span>
                        </div>
                        {overview.classRank && (
                          <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-sm">
                            <span className="text-muted-foreground">Class rank</span>
                            <span className="font-bold tabular-nums">
                              #{overview.classRank}
                            </span>
                          </div>
                        )}
                      </div>
                      <Link
                        to={`/schools/${overview.school.slug}`}
                        className="mt-5 block"
                      >
                        <Button variant="outline" className="w-full cursor-pointer">
                          View School
                          <ArrowRight className="ml-2 size-4" />
                        </Button>
                      </Link>
                    </>
                  ) : (
                    <>
                      <p className="mt-4 text-base font-semibold tracking-tight">
                        Is your school on Zorbi?
                      </p>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        Learn for free through a partner school — or bring yours
                        to Zorbi and earn 30% of qualifying payments.
                      </p>
                      <div className="mt-5 flex flex-col gap-2.5">
                        <Link to="/schools" className="block">
                          <Button className="w-full cursor-pointer">
                            Find My School
                          </Button>
                        </Link>
                        <Link to="/affiliate" className="block">
                          <Button variant="outline" className="w-full cursor-pointer">
                            Invite My School
                          </Button>
                        </Link>
                      </div>
                    </>
                  )}
                </section>

                {/* Achievements */}
                <section className="rounded-2xl border border-border/80 bg-card p-6">
                  <div className="flex items-center gap-2.5">
                    <Award className="size-4 text-[#5b7fd4]" />
                    <h2 className="text-sm font-semibold tracking-tight uppercase text-muted-foreground">
                      Recent achievements
                    </h2>
                  </div>
                  {(overview?.achievements ?? []).length === 0 ? (
                    <div className="mt-4 text-center">
                      <p className="text-3xl">🏆</p>
                      <p className="mt-3 text-sm font-semibold tracking-tight">
                        Your first achievement is waiting.
                      </p>
                      <Link to="/competitions" className="mt-4 inline-block">
                        <Button size="sm" variant="outline" className="cursor-pointer">
                          Start a Challenge
                          <ArrowRight className="ml-1.5 size-3.5" />
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-2.5">
                      {(overview?.achievements ?? []).map((achievement) => (
                        <li
                          key={achievement._id}
                          className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5"
                        >
                          <span className="text-xl">{achievement.emoji}</span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold tracking-tight">
                              {achievement.label}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {achievement.description}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </section>

            {/* My competitions */}
            <section>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold tracking-tight">
                  My competitions
                </h2>
                {(participations?.length ?? 0) > 0 && (
                  <span className="rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                    {participations?.length} joined
                  </span>
                )}
              </div>
              {participations === undefined ? (
                <div className="mt-4 flex min-h-[16vh] items-center justify-center">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
              ) : (participations?.length ?? 0) === 0 ? (
                <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
                  <Rocket className="size-8 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">
                    Nothing joined yet
                  </h3>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                    Join a live or upcoming competition above — every challenge
                    earns XP and counts toward your streak.
                  </p>
                  <Link to="/competitions" className="mt-6">
                    <Button className="cursor-pointer">
                      Browse competitions
                      <ArrowRight className="ml-2 size-4" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {(participations ?? []).map(({ participation, competition }) => (
                    <div
                      key={participation._id}
                      className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <span
                          className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border text-base ${
                            participation.status === "completed"
                              ? "border-emerald-500/30 bg-emerald-500/10"
                              : competition.status === "live"
                                ? "border-[#5b7fd4]/30 bg-[#5b7fd4]/10"
                                : "border-border/80 bg-muted"
                          }`}
                        >
                          {participation.status === "completed" ? "✅" : "⏳"}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold tracking-tight">
                              {competition.title}
                            </h3>
                            {participation.status === "completed" ? (
                              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">
                                Completed
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#5b7fd4]/10 px-2 py-0.5 text-[11px] font-semibold text-[#4a6fd6]">
                                Joined · {competition.status === "live" ? "Live now" : "Upcoming"}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {competition.subject} · {competition.difficulty} ·{" "}
                            {formatDuration(competition.durationMin)} · +
                            {competition.xpReward} XP
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-5 pl-14 sm:pl-0">
                        {participation.status === "completed" ? (
                          <div className="text-right text-sm">
                            <p className="font-bold tabular-nums">
                              {participation.score}/{participation.totalQuestions}
                            </p>
                            <p className="mt-0.5 flex items-center justify-end gap-1 text-xs font-semibold text-[#4a6fd6]">
                              <Zap className="size-3.5" />
                              +{participation.xpEarned} XP
                            </p>
                          </div>
                        ) : (
                          <div className="text-right text-xs text-muted-foreground">
                            {competition.status === "live" ? (
                              <p className="flex items-center gap-1 font-medium text-emerald-600">
                                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                                Open now
                              </p>
                            ) : (
                              <p>Starts {new Date(competition.startAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                            )}
                          </div>
                        )}
                        <Link to={`/competitions/${competition._id}/play`}>
                          <Button variant="outline" size="sm" className="cursor-pointer">
                            {participation.status === "completed" ? "View results" : "Enter"}
                            <ArrowRight className="ml-1.5 size-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Library & sessions (kept, compact) */}
            {(purchases !== undefined || bookings !== undefined) && (
              <section className="rounded-2xl border border-border/80 bg-card">
                <button
                  type="button"
                  onClick={() => setShowLibrary((s) => !s)}
                  className="flex w-full cursor-pointer items-center justify-between px-6 py-5 text-left"
                >
                  <div>
                    <h2 className="text-base font-semibold tracking-tight">
                      My library & tutoring sessions
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Courses, memberships and tutor bookings
                    </p>
                  </div>
                  <ChevronDown
                    className={`size-5 text-muted-foreground transition-transform duration-300 ${showLibrary ? "rotate-180" : ""}`}
                  />
                </button>
                {showLibrary && (
                  <div className="space-y-6 border-t border-border/70 px-6 py-6">
                    {purchases != null && purchases.length > 0 && (
                      <ul className="space-y-3">
                        {purchases.map((purchase) => (
                          <li
                            key={purchase._id}
                            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted">
                                <BookOpen className="size-4 text-muted-foreground" />
                              </span>
                              <div>
                                <p className="text-sm font-semibold tracking-tight">
                                  {purchase.productName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {statusLabel[purchase.status]} ·{" "}
                                  {formatAmount(purchase.amount, purchase.currency)}
                                </p>
                              </div>
                            </div>
                            <Link to={`/catalog/${purchase.productSlug}`}>
                              <Button variant="outline" size="sm" className="cursor-pointer">
                                View
                              </Button>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    {bookings != null && bookings.length > 0 && (
                      <ul className="space-y-3">
                        {bookings.map((booking) => (
                          <li
                            key={booking._id}
                            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted">
                                <GraduationCap className="size-4 text-muted-foreground" />
                              </span>
                              <div>
                                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold tracking-tight">
                                  {booking.tutorName}
                                  <span className="rounded-full border border-border/80 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    {bookingStatusLabel[booking.status]}
                                  </span>
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {booking.subject} · {booking.durationMin} min ·{" "}
                                  {new Date(booking.scheduledAt).toLocaleString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    hour: "numeric",
                                    minute: "2-digit",
                                  })}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-semibold tabular-nums">
                                {formatAmount(booking.priceCents, "usd")}
                              </span>
                              {(booking.status === "requested" || booking.status === "confirmed") && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="cursor-pointer"
                                  onClick={() => handleCancel(booking._id)}
                                >
                                  Cancel
                                </Button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    {(purchases == null || purchases.length === 0) &&
                      (bookings == null || bookings.length === 0) && (
                        <p className="py-4 text-center text-sm text-muted-foreground">
                          Nothing here yet — explore the catalog or book a tutor
                          when the marketplace launches.
                        </p>
                      )}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
