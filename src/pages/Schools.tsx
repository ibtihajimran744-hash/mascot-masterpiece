import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Building2,
  Globe,
  MapPin,
  Search,
  SearchX,
  Shield,
  Trophy,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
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

export default function Schools() {
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("all");
  const [city, setCity] = useState("all");

  const schools = useQuery(api.schoolNetwork.listPublicSchools, {
    search: query || undefined,
    country: country !== "all" ? country : undefined,
    city: city !== "all" ? city : undefined,
  });

  const countries = useMemo(
    () => (schools ? [...new Set(schools.map((s) => s.country))].sort() : []),
    [schools],
  );
  const cities = useMemo(
    () =>
      schools
        ? [...new Set(schools.map((s) => s.city).filter((c): c is string => !!c))].sort()
        : [],
    [schools],
  );

  const activeFilters = country !== "all" || city !== "all" || !!query;

  return (
    <PageShell>
      <PageHero
        eyebrow="School Network"
        title="Discover schools learning with Zorbi."
        description="Browse verified school profiles, see challenge activity, and find institutions building the future of academic engagement."
      >
        <Link to="/contact">
          <Button className="cursor-pointer px-7">
            Bring Zorbi to your school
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
              placeholder="Search schools by name, city or country..."
              className="h-12 pl-10"
              aria-label="Search schools"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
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
          </div>
        </div>

        {schools === undefined ? (
          <div className="mt-14 flex flex-col items-center py-20">
            <div className="size-8 animate-spin rounded-full border-2 border-muted border-t-foreground" />
            <p className="mt-4 text-sm text-muted-foreground">Loading schools...</p>
          </div>
        ) : schools.length > 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {schools.map((school, index) => (
              <motion.div
                key={school._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Link
                  to={`/schools/${school.slug ?? ""}`}
                  className="group flex h-full flex-col rounded-2xl border border-border/80 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
                >
                  <div className="flex items-start justify-between">
                    <SchoolMonogram
                      name={school.name}
                      index={index}
                    />
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6c3aef]/20 bg-[#6c3aef]/5 px-2.5 py-1 text-[11px] font-medium text-[#6c3aef]">
                      <Shield className="size-3" />
                      Verified
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold leading-snug tracking-tight transition-colors group-hover:text-foreground">
                    {school.name}
                  </h3>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="size-3" />
                    {school.city ? `${school.city}, ` : ""}{school.country}
                  </p>
                  {school.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {school.description}
                    </p>
                  )}

                  <div className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border/70 bg-border/60">
                    <div className="bg-card p-3.5 text-center">
                      <p className="text-lg font-bold tabular-nums">
                        {school.challengesCompleted}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Challenges
                      </p>
                    </div>
                    <div className="bg-card p-3.5 text-center">
                      <p className="text-lg font-bold tabular-nums">
                        {school.challengesWon}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Wins
                      </p>
                    </div>
                    <div className="bg-card p-3.5 text-center">
                      <p className="text-lg font-bold tabular-nums">
                        {school.totalChallengePoints.toLocaleString()}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Points
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-4">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="size-3" />
                      {school.participatingStudents} students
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
            <Building2 className="size-8 text-muted-foreground" />
            <h2 className="mt-5 text-lg font-semibold tracking-tight">
              {activeFilters ? "No schools match those filters" : "The School Network is opening soon"}
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              {activeFilters
                ? "Try widening your search or clear the filters."
                : "We're onboarding verified schools to the Zorbi School Network. Schools can challenge each other, track engagement, and build their academic reputation."}
            </p>
            {activeFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCountry("all");
                  setCity("all");
                }}
                className="mt-6 cursor-pointer text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground"
              >
                Clear all filters
              </button>
            ) : (
              <Link to="/contact" className="mt-6">
                <Button className="cursor-pointer px-6">
                  Bring Zorbi to your school
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
            )}
          </div>
        )}
      </section>
    </PageShell>
  );
}
