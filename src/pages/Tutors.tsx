import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { uniqueTutorSubjects, TUTORS } from "@/lib/tutors";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  GraduationCap,
  Loader2,
  Search,
  ShieldCheck,
  Star,
} from "lucide-react";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { useMutation } from "convex/react";

const SUBJECT_OPTIONS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Science",
  "English",
  "Essay Writing",
  "Literature",
  "Computer Science",
  "Programming",
  "Logic",
  "History",
  "Geography",
  "Social Studies",
  "Economics",
  "Business",
  "Statistics",
  "French",
  "Spanish",
  "Languages",
  "Exam Prep",
];

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

const VERIFICATION_LABEL: Record<string, string> = {
  verified: "Verified",
  background_checked: "Background checked",
  new: "New tutor",
};

function formatRate(rate: number): string {
  return `$${rate}/hr`;
}

export default function Tutors() {
  const { isAuthenticated } = useAuth();
  const applyToBeTutor = useMutation(api.tutors.applyToBeTutor);
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState<string | null>(null);

  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [applyName, setApplyName] = useState("");
  const [applySubjects, setApplySubjects] = useState<string[]>([]);
  const [applyRate, setApplyRate] = useState("20");
  const [applyBio, setApplyBio] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TUTORS.filter((tutor) => {
      const matchesSubject =
        !subject || tutor.subjects.includes(subject);
      const matchesQuery =
        !q ||
        tutor.name.toLowerCase().includes(q) ||
        tutor.subjects.some((s) => s.toLowerCase().includes(q)) ||
        tutor.bio.toLowerCase().includes(q);
      return matchesSubject && matchesQuery;
    });
  }, [query, subject]);

  const allSubjects = useMemo(() => uniqueTutorSubjects(), []);

  const handleApply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setApplying(true);
    try {
      await applyToBeTutor({
        name: applyName,
        subjects: applySubjects,
        desiredRateCents: Math.round(parseFloat(applyRate || "0") * 100),
        bio: applyBio,
      });
      setApplied(true);
      toast.success(
        "Application received — we'll review it and get back to you soon.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Your application could not be sent.",
      );
    } finally {
      setApplying(false);
    }
  };

  return (
    <PageShell>
      <PageHero
        eyebrow="Human tutoring"
        title="Learn with a real human tutor."
        description="When your AI tutor isn't enough, book one-on-one sessions with verified independent educators. Browse profiles, pick a rate that works for you, and keep everything inside Zorbi."
      >
        <a href="#tutors-list">
          <Button className="cursor-pointer px-7">
            Find a Tutor
            <Search className="ml-2 size-4" />
          </Button>
        </a>
        <a href="#become-tutor">
          <Button variant="outline" className="cursor-pointer px-7">
            Become a tutor
          </Button>
        </a>
      </PageHero>

      {/* Safety strip */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 sm:px-8 md:flex-row md:items-center md:justify-between">
          <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <ShieldCheck className="size-5 shrink-0 text-[#5b7fd4]" />
            Reviewed tutors · payments stay inside Zorbi · no private contact
            details shared
          </p>
          <p className="text-xs text-muted-foreground">
            Tutors are independent educators, not Zorbi employees.
          </p>
        </div>
      </section>

      {/* Directory */}
      <section id="tutors-list" className="scroll-mt-24">
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-16 sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="The marketplace"
              title={`${TUTORS.length} tutors, ready to help.`}
              description="Every tutor sets their own rate. Filter by subject or search by name to find your match."
            />
            <div className="w-full lg:max-w-xs">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tutors or subjects…"
                  className="h-11 pl-10"
                  aria-label="Search tutors"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {allSubjects.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSubject(subject === s ? null : s)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  subject === s
                    ? "border-foreground bg-foreground text-background"
                    : "border-border/80 bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-40px" }}
            className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-border px-6 py-16 text-center">
                <p className="text-sm font-medium">No tutors match that search.</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Try a different subject or clear the search.
                </p>
              </div>
            ) : (
              filtered.map((tutor) => (
                <motion.div key={tutor.id} variants={fadeUp}>
                  <Link
                    to={`/tutors/${tutor.id}`}
                    className="group flex h-full flex-col rounded-2xl border border-border/80 bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#a8c4ff] to-[#5b7fd4] text-sm font-semibold text-white">
                          {initials(tutor.name)}
                        </span>
                        <div>
                          <p className="text-sm font-semibold tracking-tight group-hover:underline">
                            {tutor.name}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            {tutor.verification === "verified" ? (
                              <BadgeCheck className="size-3.5 text-[#5b7fd4]" />
                            ) : (
                              <Clock className="size-3.5" />
                            )}
                            {VERIFICATION_LABEL[tutor.verification]}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full border border-border/80 bg-muted px-2.5 py-1 text-xs font-semibold text-foreground">
                        {formatRate(tutor.hourlyRate)}
                      </span>
                    </div>

                    <p className="mt-4 text-sm font-medium tracking-tight">
                      {tutor.tagline}
                    </p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-semibold text-foreground">
                        {tutor.rating.toFixed(1)}
                      </span>
                      ({tutor.reviewCount} reviews)
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {tutor.subjects.map((s) => (
                        <span
                          key={s}
                          className="rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          {s}
                        </span>
                      ))}
                    </div>

                    <p className="mt-5 flex items-center gap-1.5 border-t border-border/60 pt-4 text-xs text-muted-foreground">
                      <GraduationCap className="size-3.5" />
                      {tutor.experienceYears} years experience · responds{" "}
                      {tutor.responseTime.toLowerCase()}
                    </p>
                  </Link>
                </motion.div>
              ))
            )}
          </motion.div>

          <p className="mt-10 text-center text-xs leading-5 text-muted-foreground">
            Bookings and payments happen inside Zorbi. Students are never asked
            to share personal contact details — and if anything goes wrong,
            every profile has a report option.
          </p>
        </div>
      </section>

      {/* Become a tutor */}
      <section id="become-tutor" className="scroll-mt-24 border-t border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="grid items-start gap-12 lg:grid-cols-2">
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
            >
              <motion.div variants={fadeUp}>
                <SectionHeading
                  eyebrow="For tutors"
                  title="Teach on Zorbi."
                  description="Independent educators set their own rates, choose their subjects and teach students from around the world — with scheduling, payments and safety handled by Zorbi."
                />
              </motion.div>
              <motion.div variants={fadeUp} className="mt-8 space-y-6">
                {[
                  {
                    step: "01",
                    title: "Apply",
                    text: "Tell us who you are, what you teach and your rate. It takes two minutes.",
                  },
                  {
                    step: "02",
                    title: "Get reviewed",
                    text: "Our team checks your qualifications and background before you're listed.",
                  },
                  {
                    step: "03",
                    title: "Teach & earn",
                    text: "Accept booking requests, run sessions inside Zorbi and track your earnings.",
                  },
                ].map((item) => (
                  <div key={item.step} className="flex gap-4">
                    <span className="text-sm font-bold tracking-tight text-[#5b7fd4]">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-semibold tracking-tight">
                        {item.title}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {item.text}
                      </p>
                    </div>
                  </div>
                ))}
              </motion.div>
              <motion.p
                variants={fadeUp}
                className="mt-8 flex items-start gap-2.5 text-xs leading-5 text-muted-foreground"
              >
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
                Tutors are independent — not Zorbi employees. All communication
                with students stays inside the platform.
              </motion.p>
              <motion.div variants={fadeUp} className="mt-7">
                <Link
                  to="/tutors/workspace"
                  className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background px-4 py-3 text-sm font-medium transition-colors hover:border-foreground/30"
                >
                  <GraduationCap className="size-4 text-[#5b7fd4]" />
                  Already applied? Open your tutor workspace
                  <ArrowRight className="size-4" />
                </Link>
              </motion.div>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className="rounded-2xl border border-border/80 bg-background p-8"
            >
              {!isAuthenticated ? (
                <div className="py-8 text-center">
                  <GraduationCap className="mx-auto size-8 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">
                    Sign in to apply
                  </h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
                    Create a free Zorbi account to submit your tutor
                    application.
                  </p>
                  <Link
                    to="/auth?returnTo=/tutors"
                    className="mt-6 inline-block"
                  >
                    <Button className="cursor-pointer">
                      Create an account
                    </Button>
                  </Link>
                </div>
              ) : applied ? (
                <div className="py-10 text-center">
                  <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#5b7fd4]/10">
                    <BadgeCheck className="size-6 text-[#5b7fd4]" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">
                    Application received
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                    Thanks, {applyName.split(" ")[0] || "tutor"}! Our team will
                    review your application and email you once your profile is
                    live.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleApply} className="space-y-5">
                  <div>
                    <h3 className="text-lg font-semibold tracking-tight">
                      Apply as a tutor
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      You'll set your own rate — no fixed marketplace price.
                    </p>
                  </div>
                  <div>
                    <label htmlFor="tutor-name" className="mb-2 block text-sm font-medium">
                      Full name
                    </label>
                    <Input
                      id="tutor-name"
                      required
                      value={applyName}
                      onChange={(event) => setApplyName(event.target.value)}
                      placeholder="e.g. Jordan Lee"
                      className="h-11"
                    />
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium">Subjects you teach</p>
                    <div className="flex flex-wrap gap-2">
                      {SUBJECT_OPTIONS.map((s) => {
                        const selected = applySubjects.includes(s);
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() =>
                              setApplySubjects((prev) =>
                                selected
                                  ? prev.filter((x) => x !== s)
                                  : [...prev, s],
                              )
                            }
                            className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                              selected
                                ? "border-foreground bg-foreground text-background"
                                : "border-border/80 bg-card text-muted-foreground hover:border-foreground/30"
                            }`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="tutor-rate" className="mb-2 block text-sm font-medium">
                      Your hourly rate (USD)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        $
                      </span>
                      <Input
                        id="tutor-rate"
                        required
                        type="number"
                        min={5}
                        step={1}
                        value={applyRate}
                        onChange={(event) => setApplyRate(event.target.value)}
                        className="h-11 pl-7"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="tutor-bio" className="mb-2 block text-sm font-medium">
                      Short bio (optional)
                    </label>
                    <Textarea
                      id="tutor-bio"
                      value={applyBio}
                      onChange={(event) => setApplyBio(event.target.value)}
                      placeholder="Your experience, teaching style, qualifications…"
                      className="min-h-[100px] resize-y"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full cursor-pointer"
                    disabled={applying || applySubjects.length === 0}
                  >
                    {applying ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Submitting…
                      </>
                    ) : (
                      "Submit application"
                    )}
                  </Button>
                </form>
              )}
            </motion.div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
