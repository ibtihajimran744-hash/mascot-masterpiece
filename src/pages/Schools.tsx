import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Flame,
  GraduationCap,
  MapPin,
  Search,
  SearchX,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { PageHero } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { SchoolMonogram } from "@/components/SchoolMonogram";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SCHOOLS } from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";

export default function Schools() {
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("all");
  const [city, setCity] = useState("all");
  const [board, setBoard] = useState("all");
  const [type, setType] = useState("all");

  const countries = useMemo(
    () => [...new Set(SCHOOLS.map((s) => s.country))].sort(),
    [],
  );
  const cities = useMemo(
    () => [...new Set(SCHOOLS.map((s) => s.city))].sort(),
    [],
  );
  const boards = useMemo(
    () => [...new Set(SCHOOLS.map((s) => s.board))].sort(),
    [],
  );
  const types = useMemo(
    () => [...new Set(SCHOOLS.map((s) => s.type))].sort(),
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SCHOOLS.filter((school) => {
      if (country !== "all" && school.country !== country) return false;
      if (city !== "all" && school.city !== city) return false;
      if (board !== "all" && school.board !== board) return false;
      if (type !== "all" && school.type !== type) return false;
      if (!q) return true;
      return [school.name, school.city, school.country, school.board, school.type]
        .join(" ")
        .toLowerCase()
        .includes(q);
    }).sort((a, b) => a.nationalRank - b.nationalRank);
  }, [query, country, city, board, type]);

  const activeFilters =
    country !== "all" || city !== "all" || board !== "all" || type !== "all" || query;

  return (
    <PageShell>
      <PageHero
        eyebrow="Schools directory"
        title="Discover the schools learning with Achievo."
        description="Explore public school profiles — stats, achievements, competitions and featured students — and find the schools leading their cities, countries and boards."
      >
        <Link to="/contact">
          <Button className="cursor-pointer px-7">
            List your school
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </Link>
      </PageHero>

      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        {/* Search + filters */}
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search schools by name, city or country…"
              className="h-12 pl-10"
              aria-label="Search schools"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger>
                <SelectValue placeholder="Country" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All countries</SelectItem>
                {countries.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={city} onValueChange={setCity}>
              <SelectTrigger>
                <SelectValue placeholder="City" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All cities</SelectItem>
                {cities.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={board} onValueChange={setBoard}>
              <SelectTrigger>
                <SelectValue placeholder="Board" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All boards</SelectItem>
                {boards.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue placeholder="Institution type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {types.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {filtered.length > 0 ? (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.map((school, index) => (
              <motion.div key={school.slug} variants={fadeUp}>
                <Link
                  to={`/schools/${school.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-border/80 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
                >
                  <div className="flex items-start justify-between">
                    <SchoolMonogram name={school.name} index={index} />
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                      <Trophy className="size-3 text-[#c9a227]" />
                      #{school.nationalRank} national
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold leading-snug tracking-tight transition-colors group-hover:text-foreground">
                    {school.name}
                  </h3>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="size-3" />
                    {school.city}, {school.country}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {school.board} · {school.type}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border/70 bg-border/60">
                    <div className="bg-card p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-medium">
                        <Users className="size-3.5 text-muted-foreground" />
                        {school.students.toLocaleString()} students
                      </p>
                    </div>
                    <div className="bg-card p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-medium">
                        <GraduationCap className="size-3.5 text-muted-foreground" />
                        {school.teachers} teachers
                      </p>
                    </div>
                    <div className="bg-card p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-medium">
                        <Zap className="size-3.5 text-[#7ea2ff]" />
                        {school.xp.toLocaleString()} XP
                      </p>
                    </div>
                    <div className="bg-card p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-medium">
                        <Flame className="size-3.5 text-[#ff9d6f]" />
                        {school.avgStreak}-day avg streak
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {school.achievements.slice(0, 2).map((achievement) => (
                      <span
                        key={achievement}
                        className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                      >
                        <Award className="size-3" />
                        {achievement}
                      </span>
                    ))}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-border/70 pt-4">
                    <span className="text-xs text-muted-foreground">
                      Joined {school.joinedYear}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-foreground">
                      View profile
                      <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="mt-14 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-20 text-center">
            <SearchX className="size-8 text-muted-foreground" />
            <h2 className="mt-5 text-lg font-semibold tracking-tight">
              No schools match those filters
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Try widening your search, or clear the filters to see every
              school on Achievo.
            </p>
            {activeFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCountry("all");
                  setCity("all");
                  setBoard("all");
                  setType("all");
                }}
                className="mt-6 cursor-pointer text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </section>
    </PageShell>
  );
}
