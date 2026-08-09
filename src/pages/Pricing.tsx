import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Check,
  GraduationCap,
  Handshake,
  Link2,
  Rocket,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { Link } from "react-router";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { FAQS } from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { PLANS, formatCommissionRate } from "@/lib/plans";

function planHref(plan: (typeof PLANS)[number]): string {
  if (plan.action === "auth") return "/auth";
  return "/contact";
}

const LAUNCH_FAQS = [
  {
    question: "When can I start using Zorbi?",
    answer:
      "Zorbi is currently preparing for launch, so the pricing and features on this page are the planned launch offering — nothing is billed yet. Join the waitlist and we'll let you know the moment your Zorbi experience is ready. Schools and affiliates can register their interest today.",
  },
];

const EARLY_BENEFITS = [
  {
    icon: Rocket,
    title: "Be there from day one",
    text: "Waitlist members get first access when Zorbi launches.",
  },
  {
    icon: BellRing,
    title: "Get notified when Zorbi launches",
    text: "We'll email you the moment your Zorbi experience is ready.",
  },
  {
    icon: ShieldCheck,
    title: "Lock in your place before launch",
    text: "Free to join, no commitment — you can leave anytime.",
  },
];

const TUTOR_COMING = [
  {
    icon: UserRound,
    title: "Browse tutors",
    text: "Compare profiles, subjects, qualifications and rates side by side.",
  },
  {
    icon: Link2,
    title: "Compare rates",
    text: "Every tutor sets their own hourly price, shown up front.",
  },
  {
    icon: ShieldCheck,
    title: "Verified educators",
    text: "Every tutor is reviewed before joining the marketplace.",
  },
  {
    icon: GraduationCap,
    title: "Book & pay in Zorbi",
    text: "Sessions are scheduled and paid entirely inside Zorbi.",
  },
];

export default function Pricing() {
  const studentPlans = PLANS.filter((plan) =>
    ["Student", "Zorbi Student"].includes(plan.name),
  );
  const schoolPlans = PLANS.filter((plan) =>
    ["School", "Enterprise"].includes(plan.name),
  );

  return (
    <PageShell>
      {/* Pre-launch banner */}
      <section className="border-b border-[#5b7fd4]/20 bg-[#5b7fd4]/5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-3 text-center sm:flex-row sm:px-8 sm:text-left">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Rocket className="size-4 shrink-0 text-[#5b7fd4]" />
            <span>
              <span className="font-semibold text-foreground">
                Zorbi is launching soon.
              </span>{" "}
              Join the waitlist to be among the first to experience Zorbi.
            </span>
          </p>
          <Link
            to="/auth"
            className="shrink-0 text-sm font-semibold text-[#4a6fd6] transition-opacity hover:opacity-70"
          >
            Join the Waitlist →
          </Link>
        </div>
      </section>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(55%_50%_at_50%_30%,oklch(0.94_0.004_255),transparent_70%)]"
        />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="relative mx-auto max-w-6xl px-5 pb-16 pt-16 text-center sm:px-8 sm:pt-24"
        >
          <motion.p variants={fadeUp} className="eyebrow">
            Pricing · Pre-launch
          </motion.p>
          <motion.h1
            variants={fadeUp}
            className="mx-auto mt-5 max-w-3xl text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
          >
            Your AI study companion is almost here.
          </motion.h1>
          <motion.p
            variants={fadeUp}
            className="mx-auto mt-6 max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg"
          >
            Zorbi is currently preparing for launch. Join the waitlist and
            we'll let you know when your Zorbi experience is ready — from your
            AI tutor to human tutoring and complete solutions for schools.
          </motion.p>
          <motion.div
            variants={fadeUp}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link to="/auth">
              <Button size="lg" className="w-full cursor-pointer sm:w-auto">
                Join the Waitlist
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>
            <a href="#schools" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full cursor-pointer sm:w-auto"
              >
                For Schools
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </a>
            <a href="#students" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="ghost"
                className="w-full cursor-pointer sm:w-auto"
              >
                For Students
              </Button>
            </a>
          </motion.div>
          <motion.div
            variants={fadeUp}
            className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-[#5b7fd4]" />
              Planned pricing shown
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[#5b7fd4]" />
              No payments until launch
            </span>
            <span className="flex items-center gap-1.5">
              <BellRing className="size-3.5 text-[#5b7fd4]" />
              Be there from day one
            </span>
          </motion.div>
        </motion.div>
      </section>

      {/* Individual student pricing */}
      <section id="students" className="scroll-mt-24">
        <div className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
          >
            <SectionHeading
              eyebrow="For students"
              title="Your AI study companion — coming at launch."
              description="Zorbi is currently preparing for launch. Join the waitlist and we'll let you know when your Zorbi experience is ready — your XP, streaks, progress and human tutors will all be waiting."
            />
          </motion.div>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="mt-10 grid gap-5 md:grid-cols-2"
          >
            {studentPlans.map((plan) => (
              <motion.div
                key={plan.name}
                variants={fadeUp}
                className={`relative flex flex-col rounded-2xl border p-8 transition-all duration-300 hover:-translate-y-1 ${
                  plan.highlighted
                    ? "border-foreground/30 bg-foreground text-background shadow-xl shadow-foreground/15"
                    : "border-border/80 bg-card hover:border-foreground/25"
                }`}
              >
                {plan.badge && (
                  <span
                    className={`absolute -top-3 left-8 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                      plan.highlighted
                        ? "bg-[#7ea2ff] text-white"
                        : "border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 text-[#4a6fd6]"
                    }`}
                  >
                    <Sparkles className="size-3" />
                    {plan.highlighted
                      ? `Most popular · ${plan.badge}`
                      : plan.badge}
                  </span>
                )}
                <div className="flex items-center gap-3">
                  <span
                    className={`flex size-10 items-center justify-center rounded-xl border ${
                      plan.highlighted
                        ? "border-background/20 bg-background/10"
                        : "border-border/80 bg-muted"
                    }`}
                  >
                    <UserRound className="size-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold tracking-tight">
                      {plan.name}
                    </p>
                    <p
                      className={`text-xs ${
                        plan.highlighted
                          ? "text-background/70"
                          : "text-muted-foreground"
                      }`}
                    >
                      {plan.audience}
                    </p>
                  </div>
                </div>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">
                    {plan.price}
                  </span>
                  <span
                    className={`text-xs ${
                      plan.highlighted
                        ? "text-background/70"
                        : "text-muted-foreground"
                    }`}
                  >
                    {plan.period}
                  </span>
                </div>
                <p
                  className={`mt-3 text-xs leading-5 ${
                    plan.highlighted
                      ? "text-background/80"
                      : "text-muted-foreground"
                  }`}
                >
                  {plan.description}
                </p>
                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm">
                      <Check
                        className={`mt-0.5 size-4 shrink-0 ${
                          plan.highlighted ? "text-[#a8c4ff]" : "text-[#5b7fd4]"
                        }`}
                      />
                      <span className={plan.highlighted ? "text-background/90" : ""}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link to={planHref(plan)} className="mt-8">
                  <Button
                    className={`w-full cursor-pointer ${
                      plan.highlighted
                        ? "bg-background text-foreground hover:bg-background/90"
                        : ""
                    }`}
                  >
                    {plan.cta}
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
              </motion.div>
            ))}
          </motion.div>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-10 grid gap-4 sm:grid-cols-3"
          >
            {EARLY_BENEFITS.map((benefit) => (
              <motion.div
                key={benefit.title}
                variants={fadeUp}
                className="flex items-start gap-3 rounded-2xl border border-border/80 bg-card p-5"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
                  <benefit.icon className="size-4 text-[#5b7fd4]" />
                </span>
                <div>
                  <p className="text-sm font-semibold tracking-tight">
                    {benefit.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {benefit.text}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>
          <motion.p
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-8 text-center text-sm text-muted-foreground"
          >
            No payments or subscriptions until Zorbi launches — joining the
            waitlist is free, and you can leave anytime.
          </motion.p>
        </div>
      </section>

      {/* School pricing */}
      <section
        id="schools"
        className="scroll-mt-24 border-y border-border/70 bg-card/40"
      >
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
            >
              <motion.div variants={fadeUp}>
                <SectionHeading
                  eyebrow="For schools & institutions"
                  title="Bring Zorbi to your whole school community."
                  description="Schools buy access for their students — not a stack of individual subscriptions. Register your interest today to join the early partner program, and we'll contact you regarding Zorbi's launch."
                />
              </motion.div>
              <motion.div
                variants={fadeUp}
                className="mt-8 flex flex-col gap-3.5 text-sm text-muted-foreground"
              >
                {[
                  "School admin account and dashboard",
                  "Create and manage accounts for students and teachers",
                  "Upload study resources your students can access",
                  "Public school profile and nationwide rankings",
                  "Volume pricing drops as your roll grows",
                  "Free teacher accounts — always",
                ].map((item) => (
                  <p key={item} className="flex items-start gap-3">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#7ea2ff]" />
                    {item}
                  </p>
                ))}
              </motion.div>
              <motion.div
                variants={fadeUp}
                className="mt-8 flex items-start gap-3 rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 p-5"
              >
                <Rocket className="mt-0.5 size-5 shrink-0 text-[#5b7fd4]" />
                <p className="text-xs leading-5 text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    Join the early partner program.
                  </span>{" "}
                  Schools can express interest in partnering with Zorbi now and
                  be among the first to launch with us. No payments until
                  Zorbi launches.
                </p>
              </motion.div>
              <motion.div
                variants={fadeUp}
                className="mt-8 flex flex-col gap-3 sm:flex-row"
              >
                <Link to="/contact">
                  <Button className="w-full cursor-pointer sm:w-auto">
                    Partner With Zorbi
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
                <Link to="/schools">
                  <Button
                    variant="outline"
                    className="w-full cursor-pointer sm:w-auto"
                  >
                    Explore schools
                  </Button>
                </Link>
              </motion.div>
            </motion.div>

            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className="grid gap-5"
            >
              {schoolPlans.map((plan) => (
                <motion.div
                  key={plan.name}
                  variants={fadeUp}
                  className="relative flex flex-col rounded-2xl border border-border/80 bg-background p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/25 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
                >
                  {plan.badge && (
                    <span className="absolute -top-3 left-8 inline-flex items-center gap-1 rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-3 py-1 text-[11px] font-semibold text-[#4a6fd6]">
                      <Sparkles className="size-3" />
                      {plan.badge}
                    </span>
                  )}
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl border border-border/80 bg-muted">
                        <Users className="size-5" />
                      </span>
                      <div>
                        <p className="text-base font-semibold tracking-tight">
                          {plan.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {plan.audience}
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 max-w-md text-xs leading-5 text-muted-foreground">
                      {plan.description}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center justify-between gap-6 sm:mt-0 sm:flex-col sm:items-end sm:justify-center">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold tracking-tight">
                        {plan.price}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {plan.period}
                      </span>
                    </div>
                    <Link to={planHref(plan)}>
                      <Button variant="outline" className="cursor-pointer">
                        {plan.cta}
                        <ArrowRight className="ml-2 size-4" />
                      </Button>
                    </Link>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Human tutoring */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="Learn with a human tutor"
                title="Human tutoring is coming to Zorbi."
                description="Zorbi will combine instant AI assistance with personalized one-on-one guidance from real human tutors. When the tutoring marketplace launches, students will be able to browse tutors, compare profiles and rates, and book sessions directly through Zorbi."
              />
            </motion.div>
            <motion.div
              variants={fadeUp}
              className="mt-8 grid gap-3.5 sm:grid-cols-2"
            >
              {[
                {
                  icon: Sparkles,
                  title: "AI Tutor",
                  text: "Instant explanations, quizzes and daily reviews — included with your Zorbi plan at launch.",
                },
                {
                  icon: GraduationCap,
                  title: "Human tutors",
                  text: "Personalized one-on-one sessions, bookable and payable entirely inside Zorbi — coming at launch.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-border/80 bg-card p-5"
                >
                  <item.icon className="size-5 text-[#5b7fd4]" />
                  <p className="mt-3 text-sm font-semibold tracking-tight">
                    {item.title}
                  </p>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                    {item.text}
                  </p>
                </div>
              ))}
            </motion.div>
            <motion.div
              variants={fadeUp}
              className="mt-8 flex flex-col gap-3 sm:flex-row"
            >
              <Link to="/auth">
                <Button className="w-full cursor-pointer sm:w-auto">
                  Join the Waitlist
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
              <Link to="/tutors">
                <Button variant="outline" className="w-full cursor-pointer sm:w-auto">
                  Become a tutor
                </Button>
              </Link>
            </motion.div>
            <motion.div
              variants={fadeUp}
              className="mt-8 flex items-start gap-3 rounded-2xl border border-border/80 bg-card p-5"
            >
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#5b7fd4]" />
              <p className="text-xs leading-5 text-muted-foreground">
                Tutors will be independent educators, not Zorbi employees. All
                contact, scheduling and payment stays inside Zorbi, and every
                tutor is reviewed before joining. We'll share full details when
                the marketplace launches.
              </p>
            </motion.div>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="grid gap-5"
          >
            <motion.div
              variants={fadeUp}
              className="flex items-center justify-between rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 px-5 py-4"
            >
              <p className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                <Rocket className="size-4 text-[#5b7fd4]" />
                What's coming at launch
              </p>
              <span className="rounded-full border border-[#5b7fd4]/30 bg-background px-3 py-1 text-[11px] font-semibold text-[#4a6fd6]">
                Planned feature
              </span>
            </motion.div>
            {TUTOR_COMING.map((item) => (
              <motion.div
                key={item.title}
                variants={fadeUp}
                className="rounded-2xl border border-border/80 bg-card p-6"
              >
                <item.icon className="size-5 text-[#5b7fd4]" />
                <p className="mt-3 text-sm font-semibold tracking-tight">
                  {item.title}
                </p>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  {item.text}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Affiliate program */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
            >
              <p className="eyebrow">Zorbi Affiliate Program</p>
              <h2 className="mt-4 max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                Share Zorbi. Earn {formatCommissionRate()}.
              </h2>
              <p className="mt-5 max-w-xl text-pretty text-base leading-7 text-muted-foreground">
                Eligible users can join the Zorbi Affiliate Program and receive
                a unique referral link. When someone signs up through your link
                and later makes a qualifying purchase after launch, you earn{" "}
                {formatCommissionRate()} of that qualifying payment — from
                individual students and schools.
              </p>
              <ul className="mt-8 space-y-3.5">
                {[
                  "Join before launch and reserve your unique referral link — zorbi.site/join?ref=YOURCODE",
                  `Earn ${formatCommissionRate()} of every qualifying purchase made through your link after launch — student or school`,
                  "A referred student on the planned $5/month plan earns you $1.50 per qualifying payment; school purchases earn 30% too",
                  "Build your referral network before launch and be ready to earn when Zorbi goes live.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm">
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
                    <span className="leading-6 text-muted-foreground">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link to="/affiliate">
                  <Button className="w-full cursor-pointer sm:w-auto">
                    Become an Affiliate
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
                <Link to="/affiliate">
                  <Button variant="outline" className="w-full cursor-pointer sm:w-auto">
                    How it works
                  </Button>
                </Link>
              </div>
              <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
                <Handshake className="size-4 text-[#5b7fd4]" />
                A referral program — not an investment, MLM or multi-level
                scheme. No one can earn before launch.
              </p>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className="rounded-2xl border border-border/80 bg-background p-8"
            >
              <div className="flex items-center justify-between border-b border-border/70 pb-5">
                <p className="text-sm font-semibold tracking-tight">
                  Referral preview
                </p>
                <span className="rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-3 py-1 text-[11px] font-semibold text-[#4a6fd6]">
                  Launch feature
                </span>
              </div>
              <div className="mt-5 rounded-xl border border-dashed border-border/80 bg-muted/50 px-4 py-3 text-sm">
                <span className="text-muted-foreground">zorbi.site/join?ref=</span>
                <span className="font-semibold tracking-wide">ABC123</span>
              </div>
              <dl className="mt-6 space-y-4 text-sm">
                {[
                  { label: "Referred student plan ($5/mo)", value: "+$1.50 / month" },
                  { label: "Referred school plan", value: "+30% of payment" },
                  { label: "Commissions", value: "Begin at launch" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4"
                  >
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="text-right font-semibold tracking-tight">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                <Link2 className="mt-0.5 size-3.5 shrink-0 text-[#5b7fd4]" />
                Affiliate tracking and payouts activate when Zorbi launches.
                Register your interest now to be first in line.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
        >
          <motion.div variants={fadeUp}>
            <SectionHeading
              align="center"
              eyebrow="FAQ"
              title="Questions, answered."
            />
          </motion.div>
          <motion.div variants={fadeUp} className="mt-10">
            <Accordion type="single" collapsible className="space-y-3">
              {[...LAUNCH_FAQS, ...FAQS].map((faq, index) => (
                <AccordionItem
                  key={faq.question}
                  value={`faq-${index}`}
                  className="rounded-xl border border-border/80 bg-card px-5"
                >
                  <AccordionTrigger className="py-4 text-left text-sm font-semibold tracking-tight hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 text-sm leading-7 text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
          <motion.p
            variants={fadeUp}
            className="mt-10 text-center text-sm text-muted-foreground"
          >
            Still curious?{" "}
            <Link
              to="/contact"
              className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-70"
            >
              Contact us
            </Link>{" "}
            — we answer within a day.
          </motion.p>
        </motion.div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-border/70">
        <div className="mx-auto max-w-6xl px-5 py-20 text-center sm:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mx-auto max-w-2xl"
          >
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
              <Rocket className="size-6 text-[#5b7fd4]" />
            </span>
            <h2 className="mt-6 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              Be there from day one.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-pretty text-base leading-7 text-muted-foreground">
              Join the early Zorbi community and get notified the moment we
              launch. Your AI study companion is almost ready.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/auth">
                <Button size="lg" className="w-full cursor-pointer sm:w-auto">
                  Join the Waitlist
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full cursor-pointer sm:w-auto"
                >
                  Partner With Zorbi
                </Button>
              </Link>
            </div>
            <p className="mt-5 text-xs text-muted-foreground">
              {`Free to join · planned pricing: Zorbi Student $5/month · Schools $4/student/month · Affiliates earn ${formatCommissionRate()}`}
            </p>
          </motion.div>
        </div>
      </section>
    </PageShell>
  );
}
