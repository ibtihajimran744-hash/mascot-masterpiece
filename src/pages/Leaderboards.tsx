import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Crown,
  Flame,
  Loader2,
  Minus,
  Search,
  SearchX,
  TrendingDown,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "@/hooks/use-auth";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { WaitlistButton } from "@/components/WaitlistButton";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  filterStudents,
  uniqueCities,
  uniqueClasses,
  uniqueCountries,
  WEEKLY_STUDENTS,
  MONTHLY_STUDENTS,
  type LeaderboardScope,
  type Student,
} from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";

const scopes: { value: LeaderboardScope; label: string }[] = [
  { value: "global", label: "Global" },
  { value: "country", label: "Country" },
  { value: "city", label: "City" },
  { value: "school", label: "School" },
  { value: "class", label: "Class" },
];

const avatarGradients = [
  "from-slate-200 to-slate-300",
  "from-slate-100 to-slate-200",
  "from-[#e3eaf7] to-[#c9d8f0]",
  "from-[#edf1f9] to-[#dce6f4]",
  "from-slate-100 to-slate-300",
  "from-[#e6ecf6] to-[#cdd9ee]",
];

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function RankChange({ change }: { change: number }) {
  if (change > 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
        <TrendingUp className="size-3.5" />
        {change}
      </span>
    );
  }
  if (change < 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <TrendingDown className="size-3.5" />
        {Math.abs(change)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
      <Minus className="size-3.5" />
      0
    </span>
  );
}

function Badges({ badges }: { badges: string[] }) {
  return (
    <div className="flex items-center gap-1">
      {badges.slice(0, 3).map((badge) => (
        <span
          key={badge}
          title={badge}
          className="flex size-6 items-center justify-center rounded-full border border-border/80 bg-muted text-[10px]"
        >
          <Award className="size-3 text-muted-foreground" />
        </span>
      ))}
      {badges.length > 3 && (
        <span className="text-[10px] font-medium text-muted-foreground">
          +{badges.length - 3}
        </span>
      )}
    </div>
  );
}

function Podium({ students }: { students: Student[] }) {
  const top = students.slice(0, 3);
  const order = [1, 0, 2]; // 2nd, 1st, 3rd for the classic podium layout
  const medalColors = ["text-[#9aa5b5]", "text-[#e0b64d]", "text-[#c98d5e]"];

  return (
    <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
      {order.map((position) => {
        const student = top[position];
        if (!student) return null;
        const rank = position + 1;
        // Podium layout on sm+: 2nd, 1st, 3rd. On mobile (stacked): 1st, 2nd, 3rd.
        const heights = ["sm:pt-0", "sm:pt-6", "sm:pt-12"];
        const orders = ["order-2 sm:order-none", "order-1 sm:order-none", "order-3 sm:order-none"];
        return (
          <motion.div
            key={student.id}
            variants={fadeUp}
            className={`rounded-2xl border border-border/80 bg-card p-6 text-center transition-transform duration-300 hover:-translate-y-1 ${heights[position]} ${orders[position]}`}
          >
            {rank === 1 && (
              <Crown className="mx-auto size-5 text-[#c9a227]" />
            )}
            <div
              className={`mx-auto mt-3 flex size-14 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold tracking-tight ${
                avatarGradients[position % avatarGradients.length]
              }`}
            >
              {initials(student.name)}
            </div>
            <p className="mt-3 text-sm font-semibold tracking-tight">
              {student.name}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {student.school}
            </p>
            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Trophy className={`size-3.5 ${medalColors[rank - 1]}`} />
                #{rank}
              </span>
              <span className="flex items-center gap-1">
                <Zap className="size-3.5 text-[#7ea2ff]" />
                {student.xp.toLocaleString()}
              </span>
              <span className="flex items-center gap-1">
                <Flame className="size-3.5 text-[#ff9d6f]" />
                {student.streak}
              </span>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Level {student.level} · {student.achievements} achievements ·{" "}
              <RankChange change={student.change} />
            </p>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Live rankings — real XP earned through competitions                */
/* ------------------------------------------------------------------ */

type LiveEntry = {
  rank: number;
  name: string;
  xp: number;
  level: number;
  streak: number;
  schoolName?: string | null;
};

function LiveLeaderboard() {
  const { isAuthenticated, user } = useAuth();
  const [scope, setScope] = useState<"global" | "school" | "class">("global");

  const global = useQuery(api.competitions.globalLeaderboard);
  const school = useQuery(
    api.competitions.schoolLeaderboard,
    isAuthenticated ? undefined : "skip",
  );
  const classBoard = useQuery(
    api.competitions.classLeaderboard,
    isAuthenticated ? undefined : "skip",
  );

  const hasSchool = !!user?.schoolSlug;
  const hasClass = !!user?.className;

  let entries: LiveEntry[] = [];
  let myRank: number | null = null;
  let scopeTitle = "Global";
  let scopeHint =
    "All students ranked by XP earned on Zorbi — no demo data, ever.";

  if (scope === "school" && hasSchool) {
    entries = school?.entries ?? [];
    myRank = school?.myRank ?? null;
    scopeTitle = school?.scope ?? "My school";
    scopeHint = `Students at ${scopeTitle}, ranked by real competition XP.`;
  } else if (scope === "class" && hasClass) {
    entries = classBoard?.entries ?? [];
    myRank = classBoard?.myRank ?? null;
    scopeTitle = classBoard?.scope ?? "My class";
    scopeHint = `Students in ${scopeTitle}, ranked by real competition XP.`;
  } else {
    entries = global?.entries ?? [];
    myRank = global?.myRank ?? null;
  }

  const loading =
    scope === "global"
      ? global === undefined
      : isAuthenticated &&
        (scope === "school" ? school === undefined : classBoard === undefined);

  const tabs = [
    { id: "global" as const, label: "Global", show: true },
    { id: "school" as const, label: "My school", show: hasSchool },
    { id: "class" as const, label: "My class", show: hasClass },
  ].filter((tab) => tab.show);

  return (
    <section className="overflow-hidden rounded-2xl border border-border/80 bg-card">
      <div className="flex flex-col gap-5 border-b border-border/70 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            <p className="eyebrow">Live rankings</p>
          </div>
          <h2 className="mt-2 text-xl font-bold tracking-tight">
            Real XP, earned through competitions
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{scopeHint}</p>
        </div>
        <div className="flex items-center gap-1 self-start rounded-full border border-border/80 bg-muted/40 p-1 sm:self-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-sm transition-colors duration-200 ${
                scope === tab.id
                  ? "bg-foreground font-medium text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center px-6 py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <Trophy className="size-8 text-muted-foreground" />
          <h3 className="mt-4 text-base font-semibold tracking-tight">
            No ranked students yet
            {scope === "global" && !isAuthenticated
              ? " — you could be the first"
              : ""}
          </h3>
          <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
            {scope === "global"
              ? "Complete a competition to earn XP and your name appears here."
              : "Complete a competition and your name appears in your school and class rankings."}
          </p>
          <Link to="/competitions" className="mt-5">
            <Button size="sm" className="cursor-pointer">
              Browse competitions
              <ArrowRight className="ml-1.5 size-3.5" />
            </Button>
          </Link>
        </div>
      ) : (
        <div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-border/70 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  <th className="px-6 py-3.5 font-medium">Rank</th>
                  <th className="px-6 py-3.5 font-medium">Student</th>
                  <th className="px-6 py-3.5 font-medium">Level</th>
                  <th className="px-6 py-3.5 font-medium">XP</th>
                  <th className="px-6 py-3.5 font-medium">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {entries.map((entry) => {
                  const isMe = myRank !== null && entry.rank === myRank;
                  return (
                    <tr
                      key={`${scope}-${entry.rank}`}
                      className={`text-sm transition-colors ${
                        isMe ? "bg-[#5b7fd4]/5" : "hover:bg-muted/40"
                      }`}
                    >
                      <td className="px-6 py-3">
                        <span
                          className={`inline-flex min-w-7 items-center justify-center rounded-md border px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                            entry.rank === 1
                              ? "border-[#c9a227]/30 bg-[#c9a227]/10 text-[#8a6d1d]"
                              : entry.rank <= 3
                                ? "border-border/80 bg-muted text-muted-foreground"
                                : "border-transparent text-muted-foreground"
                          }`}
                        >
                          {entry.rank === 1 ? (
                            <Crown className="size-3 text-[#c9a227]" />
                          ) : (
                            `#${entry.rank}`
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-bold ${
                              avatarGradients[(entry.rank - 1) % avatarGradients.length]
                            }`}
                          >
                            {initials(entry.name)}
                          </span>
                          <div>
                            <p className="flex items-center gap-1.5 text-sm font-semibold tracking-tight">
                              {entry.name}
                              {isMe && (
                                <span className="rounded-full bg-[#5b7fd4]/10 px-2 py-0.5 text-[10px] font-semibold text-[#4a6fd6]">
                                  You
                                </span>
                              )}
                            </p>
                            {entry.schoolName && (
                              <p className="text-xs text-muted-foreground">
                                {entry.schoolName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-sm tabular-nums text-muted-foreground">
                        {entry.level}
                      </td>
                      <td className="px-6 py-3">
                        <span className="flex items-center gap-1 text-sm font-medium tabular-nums">
                          <Zap className="size-3.5 text-[#7ea2ff]" />
                          {entry.xp.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <span className="flex items-center gap-1 text-sm tabular-nums text-muted-foreground">
                          <Flame className="size-3.5 text-[#ff9d6f]" />
                          {entry.streak}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {myRank !== null && myRank > entries.length && (
            <p className="border-t border-border/70 px-6 py-4 text-sm text-muted-foreground">
              You're currently{" "}
              <span className="font-semibold text-foreground">#{myRank}</span>{" "}
              {scopeTitle === "Global"
                ? "globally"
                : `in ${scopeTitle.toLowerCase()}`}{" "}
              — keep competing to break into the top {entries.length}.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export default function Leaderboards() {
  const [scope, setScope] = useState<LeaderboardScope>("global");
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  const [value, setValue] = useState<string>("");
  const [query, setQuery] = useState("");

  const source = period === "weekly" ? WEEKLY_STUDENTS : MONTHLY_STUDENTS;

  const scopeOptions = useMemo(() => {
    if (scope === "country") return uniqueCountries();
    if (scope === "city") return uniqueCities();
    if (scope === "school")
      return [...new Set(source.map((s) => s.school))].sort();
    if (scope === "class") return uniqueClasses(source);
    return [];
  }, [scope, source]);

  const effectiveValue =
    scope === "global" ? "" : value || scopeOptions[0] || "";

  const ranked = useMemo(() => {
    const filtered = filterStudents(source, scope, effectiveValue);
    const q = query.trim().toLowerCase();
    const searched = q
      ? filtered.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.school.toLowerCase().includes(q),
        )
      : filtered;
    return searched.map((student, index) => ({ ...student, rank: index + 1 }));
  }, [source, scope, effectiveValue, query]);

  return (
    <PageShell>
      <PageHero
        eyebrow="Leaderboards"
        title="The world's most motivated students."
        description="Weekly and monthly rankings across the globe, your country, your city, your school — and your class. No sign-in needed to explore; join the waitlist to claim your spot at launch."
      >
        <WaitlistButton
          label="Join the waitlist"
          showArrow
          source="leaderboards-hero"
          className="cursor-pointer px-7"
        />
      </PageHero>

      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        {/* Live rankings (real XP from competitions) */}
        <LiveLeaderboard />

        {/* Demo explorer */}
        <div className="mt-16">
          <SectionHeading
            eyebrow="Community preview"
            title="Explore the leaderboard"
            description="A preview of how global, country, city, school and class rankings look once the community fills in. Your real position updates live above."
          />
        </div>

        {/* Controls */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Scope tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-border/80 bg-card p-1">
            {scopes.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setScope(item.value);
                  setValue("");
                }}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-sm transition-colors duration-200 ${
                  scope === item.value
                    ? "bg-foreground font-medium text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Period toggle */}
          <div className="flex items-center gap-1 rounded-full border border-border/80 bg-card p-1">
            {(["weekly", "monthly"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setPeriod(item)}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-sm capitalize transition-colors duration-200 ${
                  period === item
                    ? "bg-foreground font-medium text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Scope selector + search */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          {scope !== "global" && (
            <Select value={effectiveValue} onValueChange={setValue}>
              <SelectTrigger className="w-full sm:w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {scopeOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search students or schools…"
              className="h-11 pl-10"
              aria-label="Search the leaderboard"
            />
          </div>
          <p className="shrink-0 text-xs text-muted-foreground">
            {ranked.length} ranked{" "}
            {scope === "global" ? "students" : `in ${effectiveValue}`}
          </p>
        </div>

        {/* Podium */}
        {ranked.length >= 3 ? (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="mt-10"
          >
            <Podium students={ranked} />
          </motion.div>
        ) : null}

        {/* Table */}
        {ranked.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mt-8 overflow-hidden rounded-2xl border border-border/80 bg-card"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-border/70 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    <th className="px-5 py-3.5 font-medium">Rank</th>
                    <th className="px-5 py-3.5 font-medium">Student</th>
                    <th className="px-5 py-3.5 font-medium">Level</th>
                    <th className="px-5 py-3.5 font-medium">XP</th>
                    <th className="px-5 py-3.5 font-medium">Streak</th>
                    <th className="px-5 py-3.5 font-medium">Achievements</th>
                    <th className="px-5 py-3.5 font-medium">Badges</th>
                    <th className="px-5 py-3.5 font-medium">Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {ranked.map((student) => (
                    <tr
                      key={student.id}
                      className="transition-colors duration-150 hover:bg-muted/40"
                    >
                      <td className="px-5 py-3.5">
                        <span className="inline-flex min-w-7 items-center justify-center rounded-md border border-border/80 bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums">
                          #{student.rank}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-bold ${
                              avatarGradients[student.rank % avatarGradients.length]
                            }`}
                          >
                            {initials(student.name)}
                          </span>
                          <div>
                            <p className="text-sm font-semibold tracking-tight">
                              {student.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {student.school} · {student.city}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-sm tabular-nums text-muted-foreground">
                        {student.level}
                      </td>
                      <td className="px-5 py-3.5 text-sm font-medium tabular-nums">
                        {student.xp.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 text-sm tabular-nums text-muted-foreground">
                          <Flame className="size-3.5 text-[#ff9d6f]" />
                          {student.streak}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-sm tabular-nums text-muted-foreground">
                        {student.achievements}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badges badges={student.badges} />
                      </td>
                      <td className="px-5 py-3.5">
                        <RankChange change={student.change} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        ) : (
          <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-16 text-center">
            <SearchX className="size-8 text-muted-foreground" />
            <h2 className="mt-5 text-lg font-semibold tracking-tight">
              No students found
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Try a different search, scope, or period.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-6 cursor-pointer text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground"
            >
              Clear search
            </button>
          </div>
        )}

        {/* Footer note */}
        <div className="mt-12 flex flex-col items-center gap-4 rounded-2xl border border-border/80 bg-card p-8 text-center sm:p-10">
          <h3 className="text-xl font-bold tracking-tight">
            This is a public view — your name could be up here.
          </h3>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            Join the waitlist, and when Zorbi launches you'll see exactly
            where you rank in your class, school, city and country.
          </p>
          <WaitlistButton
            label="Join the waitlist"
            showArrow
            source="leaderboards-cta"
            className="cursor-pointer px-7"
          />
        </div>
      </section>
    </PageShell>
  );
}
