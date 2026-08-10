import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BrainCircuit,
  Clock,
  Flag,
  Loader2,
  Swords,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { WaitlistDialog } from "@/components/WaitlistDialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { fadeUp, staggerContainer } from "@/lib/motion";
import type { Doc } from "@/convex/_generated/dataModel";

type Competition = Doc<"competitions"> & {
  status: "upcoming" | "live" | "completed" | "draft" | "cancelled";
  participantCount: number;
};

function useCountdown(target: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, target - now);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
    done: diff === 0,
  };
}

function CountdownTimer({ target }: { target: number }) {
  const { days, hours, minutes, seconds, done } = useCountdown(target);
  if (done) {
    return (
      <span className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
        <Flag className="size-4" /> Ended
      </span>
    );
  }
  const units = [
    { value: days, label: "days" },
    { value: hours, label: "hrs" },
    { value: minutes, label: "min" },
    { value: seconds, label: "sec" },
  ];
  return (
    <div className="flex items-center gap-1.5">
      {units.map((unit, index) => (
        <div key={unit.label} className="flex items-center gap-1.5">
          <div className="flex min-w-[40px] flex-col items-center rounded-lg border border-border/80 bg-muted/50 px-1.5 py-1 sm:min-w-[44px] sm:px-2">
            <span className="text-base font-bold tabular-nums tracking-tight">
              {String(unit.value).padStart(2, "0")}
            </span>
            <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {unit.label}
            </span>
          </div>
          {index < units.length - 1 && (
            <span className="text-sm font-semibold text-muted-foreground/50">:</span>
          )}
        </div>
      ))}
    </div>
  );
}

function subjectEmoji(subject: string): string {
  if (subject === "Mathematics") return "📐";
  if (subject === "Physics") return "🔬";
  if (subject === "Computer Science") return "💻";
  if (subject === "Chemistry") return "🧪";
  if (subject === "English") return "📖";
  return "🧠";
}

function CompetitionCard({
  competition,
  isJoined,
  onJoin,
}: {
  competition: Competition;
  isJoined: boolean;
  onJoin: (id: string) => void;
}) {
  const isLive = competition.status === "live";
  const isUpcoming = competition.status === "upcoming";
  const target =
    competition.startAt + (isLive ? (competition.endAt - competition.startAt) : 0);

  return (
    <motion.article
      variants={fadeUp}
      className="flex flex-col rounded-2xl border border-border/80 bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#5b7fd4]/40"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium ${
            isLive
              ? "bg-emerald-500/10 text-emerald-600"
              : isUpcoming
                ? "bg-[#7ea2ff]/10 text-[#5b7fd4]"
                : "bg-muted text-muted-foreground"
          }`}
        >
          {isLive && <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />}
          {competition.status}
          {isLive ? " now" : ""}
        </span>
        <span className="text-xs text-muted-foreground">{competition.category}</span>
      </div>

      <div className="mt-4 flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted text-lg">
          {subjectEmoji(competition.subject)}
        </span>
        <div>
          <h3 className="text-lg font-bold tracking-tight">{competition.title}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {competition.subject} · {competition.difficulty}
          </p>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">
        {competition.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Users className="size-3.5" />
          {competition.participantCount} joined
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="size-3.5" />
          {competition.durationMin} min
        </span>
        <span className="flex items-center gap-1.5 font-semibold text-[#4a6fd6]">
          <Zap className="size-3.5" />
          +{competition.xpReward} XP
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-medium">
          <Clock className="size-4 text-[#5b7fd4]" />
          {isLive ? "Ends in" : isUpcoming ? "Starts in" : "Ended"}
        </span>
        {isLive || isUpcoming ? (
          <CountdownTimer target={target} />
        ) : (
          <span className="text-sm font-semibold text-muted-foreground">
            Results locked in
          </span>
        )}
      </div>

      <div className="mt-5 flex-1" />
      {isLive || isUpcoming ? (
        <Button
          className="w-full cursor-pointer"
          onClick={() => onJoin(competition._id)}
          disabled={isJoined}
        >
          {isJoined
            ? "Already joined"
            : isLive
              ? "Join & play now"
              : "Join competition"}
          {!isJoined && <ArrowRight className="ml-2 size-4" />}
        </Button>
      ) : (
        <Button variant="outline" className="w-full cursor-pointer" asChild>
          <Link to={`/leaderboards`}>
            View leaderboards
            <ArrowRight className="ml-2 size-4" />
          </Link>
        </Button>
      )}
    </motion.article>
  );
}

export default function Competitions() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const published = useQuery(api.competitions.listPublished);
  const participations = useQuery(api.competitions.myParticipations);
  const joinCompetition = useMutation(api.competitions.join);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [waitlistOpen, setWaitlistOpen] = useState(false);

  const joinedIds = useMemo(
    () =>
      new Set(
        (participations ?? []).map((p) => p.participation.competitionId.toString()),
      ),
    [participations],
  );

  const handleJoin = async (competitionId: string) => {
    if (!isAuthenticated) {
      setWaitlistOpen(true);
      return;
    }
    setJoiningId(competitionId);
    try {
      await joinCompetition({
        competitionId: competitionId as Doc<"competitions">["_id"],
      });
      toast.success("You're in! The challenge is waiting.");
      navigate(`/competitions/${competitionId}/play`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't join right now.");
    } finally {
      setJoiningId(null);
    }
  };

  const live = (published ?? []).filter((c) => c.status === "live");
  const upcoming = (published ?? []).filter((c) => c.status === "upcoming");
  const completed = (published ?? []).filter((c) => c.status === "completed");

  const EmptyTab = ({ tab }: { tab: "live" | "upcoming" | "completed" }) => (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-16 text-center">
      <Swords className="size-8 text-muted-foreground" />
      <h3 className="mt-5 text-lg font-semibold tracking-tight">
        {tab === "live"
          ? "No live competitions right now"
          : tab === "upcoming"
            ? "Nothing on the calendar yet"
            : "No results to show yet"}
      </h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
        {tab === "live"
          ? "The next battle starts soon. Check back, or warm up with the AI Tutor."
          : "New challenges are coming soon — the Zorbi team is preparing fresh battles."}
      </p>
      <Link to="/tutor" className="mt-6">
        <Button variant="outline" className="cursor-pointer">
          Practice with AI Tutor
          <ArrowRight className="ml-2 size-4" />
        </Button>
      </Link>
    </div>
  );

  return (
    <PageShell>
      <PageHero
        eyebrow="Competitions"
        title="Compete. Climb. Earn XP."
        description="Live and upcoming academic challenges with countdowns, XP rewards and real leaderboards. Jump in, beat the clock, and watch your rank rise."
      >
        <Link to="/dashboard">
          <Button className="cursor-pointer px-7">
            Go to my home
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </Link>
        <Link to="/leaderboards">
          <Button variant="outline" className="cursor-pointer px-7">
            Browse leaderboards
          </Button>
        </Link>
      </PageHero>

      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        {published === undefined ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="All challenges"
                title="Pick your battle."
                description="Live competitions are open right now. Upcoming ones you can join today and enter the moment they start."
              />
            </motion.div>

            <motion.div variants={fadeUp} className="mt-10">
              <Tabs defaultValue="live">
                <TabsList className="h-auto w-full justify-start gap-1 rounded-full border border-border/80 bg-card p-1 sm:w-auto">
                  <TabsTrigger value="live" className="flex-1 cursor-pointer rounded-full data-[state=active]:bg-foreground data-[state=active]:text-background sm:flex-none sm:px-5">
                    Live {live.length > 0 && <span className="ml-1.5 rounded-full bg-emerald-500/15 px-1.5 text-[11px] font-semibold text-emerald-600">{live.length}</span>}
                  </TabsTrigger>
                  <TabsTrigger value="upcoming" className="flex-1 cursor-pointer rounded-full data-[state=active]:bg-foreground data-[state=active]:text-background sm:flex-none sm:px-5">
                    Upcoming {upcoming.length > 0 && <span className="ml-1.5 rounded-full bg-[#7ea2ff]/15 px-1.5 text-[11px] font-semibold text-[#5b7fd4]">{upcoming.length}</span>}
                  </TabsTrigger>
                  <TabsTrigger value="completed" className="flex-1 cursor-pointer rounded-full data-[state=active]:bg-foreground data-[state=active]:text-background sm:flex-none sm:px-5">
                    Completed {completed.length > 0 && <span className="ml-1.5 rounded-full bg-muted px-1.5 text-[11px] font-semibold text-muted-foreground">{completed.length}</span>}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="live" className="mt-8">
                  {live.length === 0 ? (
                    <EmptyTab tab="live" />
                  ) : (
                    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                      {live.map((competition) => (
                        <CompetitionCard
                          key={competition._id}
                          competition={competition}
                          isJoined={joinedIds.has(competition._id.toString())}
                          onJoin={handleJoin}
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="upcoming" className="mt-8">
                  {upcoming.length === 0 ? (
                    <EmptyTab tab="upcoming" />
                  ) : (
                    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                      {upcoming.map((competition) => (
                        <CompetitionCard
                          key={competition._id}
                          competition={competition}
                          isJoined={joinedIds.has(competition._id.toString())}
                          onJoin={handleJoin}
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="completed" className="mt-8">
                  {completed.length === 0 ? (
                    <EmptyTab tab="completed" />
                  ) : (
                    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                      {completed.map((competition) => (
                        <CompetitionCard
                          key={competition._id}
                          competition={competition}
                          isJoined={joinedIds.has(competition._id.toString())}
                          onJoin={handleJoin}
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </motion.div>

            {/* Footer CTA */}
            <motion.div
              variants={fadeUp}
              className="mt-16 flex flex-col items-center gap-4 rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 p-8 text-center sm:p-10"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-background">
                <BrainCircuit className="size-5 text-[#4a6fd6]" />
              </span>
              <h3 className="text-xl font-bold tracking-tight">
                Want to practice before you compete?
              </h3>
              <p className="max-w-md text-sm leading-6 text-muted-foreground">
                Your AI Tutor is always available — instant explanations,
                quizzes and daily reviews between competitions.
              </p>
              <Link to="/tutor">
                <Button className="cursor-pointer px-7">
                  Practice with AI Tutor
                  <Trophy className="ml-2 size-4" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        )}
      </section>

      <WaitlistDialog
        open={waitlistOpen}
        onOpenChange={setWaitlistOpen}
        source="competitions"
        title="Join the waitlist to compete"
        description="Competitions open when Zorbi launches. Join the waitlist and we'll let you know the moment you can jump in."
      />
    </PageShell>
  );
}
