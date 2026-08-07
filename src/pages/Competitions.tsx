import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Crown,
  Flag,
  Medal,
  Timer,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { COMPETITIONS, type Competition } from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";

interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

function useCountdown(target: number): Countdown {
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
    <div className="flex items-center gap-2">
      {units.map((unit, index) => (
        <div key={unit.label} className="flex items-center gap-2">
          <div className="flex min-w-[42px] flex-col items-center rounded-lg border border-border/80 bg-muted/50 px-2 py-1.5 sm:min-w-[46px] sm:px-2.5">
            <span className="text-base font-bold tabular-nums tracking-tight sm:text-lg">
              {String(unit.value).padStart(2, "0")}
            </span>
            <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {unit.label}
            </span>
          </div>
          {index < units.length - 1 && (
            <span className="text-sm font-semibold text-muted-foreground/50">
              :
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function CompetitionCard({
  competition,
  index,
}: {
  competition: Competition;
  index: number;
}) {
  const target = useMemo(() => Date.now() + competition.timeMs, [competition.timeMs]);
  const isLive = competition.status === "Live";
  const isUpcoming = competition.status === "Upcoming";
  const isFinished = competition.status === "Finished";
  const maxScore = Math.max(...competition.teams.map((team) => team.score), 1);
  const winner = isLive || isFinished ? competition.teams[0] : undefined;

  return (
    <motion.article
      variants={fadeUp}
      className="flex flex-col rounded-2xl border border-border/80 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-foreground/5 sm:p-8"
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
          {isLive && " now"}
        </span>
        <span className="text-xs text-muted-foreground">
          {competition.scope} · {competition.region}
        </span>
      </div>

      <h3 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
        {competition.name}
      </h3>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Users className="size-3.5" />
          {competition.participants} participants
        </span>
        <span className="flex items-center gap-1.5">
          <Zap className="size-3.5 text-[#7ea2ff]" />
          {competition.teams
            .reduce((sum, team) => sum + team.xp, 0)
            .toLocaleString()}{" "}
          XP earned
        </span>
      </div>

      {/* Countdown */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-medium">
          <Clock className="size-4 text-[#5b7fd4]" />
          {isLive ? "Ends in" : isUpcoming ? "Starts in" : "Result"}
        </span>
        {isFinished ? (
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            <Crown className="size-4 text-[#c9a227]" />
            {competition.winner}
          </span>
        ) : (
          <CountdownTimer target={target} />
        )}
      </div>

      {/* Teams */}
      <div className="mt-6 space-y-4">
        {competition.teams.map((team, teamIndex) => {
          const isLeader = teamIndex === 0 && !isUpcoming;
          const pct = Math.round((team.score / maxScore) * 100);
          return (
            <div key={team.name}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  {isLeader && isLive ? (
                    <Crown className="size-3.5 shrink-0 text-[#c9a227]" />
                  ) : null}
                  {isLeader && isFinished ? (
                    <Medal className="size-3.5 shrink-0 text-[#c9a227]" />
                  ) : null}
                  <span className="truncate font-medium">{team.name}</span>
                  {team.slug && (
                    <Link
                      to={`/schools/${team.slug}`}
                      className="hidden shrink-0 text-xs text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground sm:inline"
                    >
                      profile
                    </Link>
                  )}
                </span>
                <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                  {isUpcoming ? "—" : `${team.score.toLocaleString()} pts`}
                  {!isUpcoming && team.xp > 0 && (
                    <span className="ml-2 text-[#7ea2ff]">
                      +{team.xp.toLocaleString()} XP
                    </span>
                  )}
                </span>
              </div>
              {!isUpcoming && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${Math.max(pct, 4)}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1, ease: [0.21, 0.47, 0.32, 0.98], delay: 0.15 * teamIndex }}
                    className={`h-full rounded-full ${
                      teamIndex === 0
                        ? "bg-[#7ea2ff]"
                        : "bg-[#c4d3f0]"
                    }`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Reward */}
      <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
        <Trophy className="mt-0.5 size-4 shrink-0 text-[#c9a227]" />
        <p className="text-xs leading-5 text-muted-foreground">
          <span className="font-medium text-foreground">Reward: </span>
          {competition.reward}
        </p>
      </div>

      {isLive && (
        <Link to="/auth" className="mt-6">
          <Button className="w-full cursor-pointer">
            Join this competition
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </Link>
      )}
    </motion.article>
  );
}

export default function Competitions() {
  const live = COMPETITIONS.filter((c) => c.status === "Live");
  const upcoming = COMPETITIONS.filter((c) => c.status === "Upcoming");
  const finished = COMPETITIONS.filter((c) => c.status === "Finished");

  return (
    <PageShell>
      <PageHero
        eyebrow="Competitions"
        title="School vs school. Live, right now."
        description="Academic competitions with live scores, countdowns, and real rewards. Watch schools and classes battle for national glory — or jump in yourself."
      >
        <Link to="/leaderboards">
          <Button variant="outline" className="cursor-pointer px-7">
            Browse leaderboards
          </Button>
        </Link>
      </PageHero>

      {/* Live */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
        >
          <motion.div variants={fadeUp}>
            <SectionHeading
              eyebrow="Live now"
              title="Happening this minute."
              description="Scores update every second. The leader's crown marks the school to beat."
            />
          </motion.div>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {live.map((competition, index) => (
              <CompetitionCard key={competition.slug} competition={competition} index={index} />
            ))}
          </div>
        </motion.div>
      </section>

      {/* Upcoming */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="Coming up"
                title="Mark your calendar."
                description="Registrations open soon — schools are already signing up their best teams."
              />
            </motion.div>
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {upcoming.map((competition, index) => (
                <CompetitionCard key={competition.slug} competition={competition} index={index} />
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Finished */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
        >
          <motion.div variants={fadeUp}>
            <SectionHeading
              eyebrow="Recent results"
              title="Last season's champions."
            />
          </motion.div>
          <div className="mt-12">
            {finished.map((competition, index) => (
              <CompetitionCard key={competition.slug} competition={competition} index={index} />
            ))}
          </div>
        </motion.div>
      </section>
    </PageShell>
  );
}
