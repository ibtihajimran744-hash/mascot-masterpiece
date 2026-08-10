import { Fragment, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  BellRing,
  Check,
  GraduationCap,
  Handshake,
  Link2,
  Megaphone,
  Percent,
  Rocket,
  School as SchoolIcon,
  ShieldCheck,
  Sparkles,
  Trophy,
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
import { WaitlistButton } from "@/components/WaitlistButton";
import { WaitlistDialog } from "@/components/WaitlistDialog";
import { FAQS } from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";
import {
  formatCommissionRate,
  SCHOOL_PLANS,
  STUDENT_PLANS,
  type Plan,
} from "@/lib/plans";

function planHref(plan: Plan): string {
  switch (plan.action) {
    case "auth":
      return "/auth";
    case "contact":
      return "/contact";
    case "schools":
      return "/schools";
    case "affiliate":
      return "/affiliate";
  }
}

const PRICING_FAQS = [
  {
    question: "When can I start using Zorbi?",
    answer:
      "Zorbi is currently preparing for launch, so the pricing and features on this page are the planned launch offering — nothing is billed yet. Join the waitlist and we'll let you know the moment your Zorbi experience is ready. Schools and affiliates can register their interest today.",
  },
  {
    question: "My school is on Zorbi. Do I still pay $5/month?",
    answer:
      "No. If your school is a Zorbi partner, your access is covered by your school — you use Zorbi for free, with the school's learning environment, resources and rankings. The $5/month plan is only for students joining individually, without a Zorbi-affiliated school.",
  },
  {
    question: "How do I get Zorbi through my school?",
    answer:
      "Check the schools directory to see whether your school is already on Zorbi. If it is, sign up and connect through your school at launch. If it isn't, you can become a Zorbi Affiliate and share your unique referral link with your school administration.",
  },
  {
    question: "How does bringing my school to Zorbi work?",
    answer:
      "You join the Zorbi Affiliate Program and get a unique referral link. You share it with your school. If your school signs up through your link and becomes a qualifying paying Zorbi customer, you get Zorbi access through your school for free and earn 30% of qualifying recurring payments, per the affiliate terms.",
  },
  {
    question: "Can I earn affiliate commissions before launch?",
    answer:
      "Not yet — no one can earn before Zorbi launches. Affiliate registration and referral links are being prepared for launch, and commissions begin only when qualifying payments start flowing.",
  },
  {
    question: "What does $4/student/month mean for my school?",
    answer:
      "The school plan is planned at $4 per student per month. The school pays for its students, so students don't need individual $5/month subscriptions — the school's single plan covers everyone.",
  },
];

const STEPS = [
  {
    num: "01",
    question: "Your school is already on Zorbi?",
    path: ["Join through your school", "Your Zorbi access is FREE"],
    cta: "Find Your School",
    href: "/schools",
    highlight: false,
  },
  {
    num: "02",
    question: "Your school isn't on Zorbi yet?",
    path: [
      "Become a Zorbi Affiliate",
      "Get your unique referral link or code",
      "Share it with your school",
    ],
    cta: "Become an Affiliate",
    href: "/affiliate",
    highlight: false,
  },
  {
    num: "03",
    question: "Your school joins through your link?",
    path: [
      "You get Zorbi through your school for FREE",
      "You earn 30% of qualifying recurring school payments",
    ],
    cta: "Become an Affiliate",
    href: "/affiliate",
    highlight: true,
  },
];

function StudentOptionCard({ plan }: { plan: Plan }) {
  const highlighted = Boolean(plan.highlighted);
  return (
    <motion.div
      variants={fadeUp}
      className={`relative flex flex-col rounded-2xl border p-8 transition-all duration-300 hover:-translate-y-1 ${
        highlighted
          ? "border-[#5b7fd4]/50 bg-[#5b7fd4]/5 shadow-xl shadow-[#5b7fd4]/10"
          : "border-border/80 bg-card hover:border-foreground/25"
      }`}
    >
      {plan.badge && (
        <span
          className={`absolute -top-3 left-8 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
            highlighted
              ? "bg-[#5b7fd4] text-white"
              : "border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 text-[#4a6fd6]"
          }`}
        >
          <Sparkles className="size-3" />
          {plan.badge}
        </span>
      )}
      <div className="flex items-center gap-3">
        <span
          className={`flex size-10 items-center justify-center rounded-xl border ${
            highlighted
              ? "border-[#5b7fd4]/40 bg-[#5b7fd4]/15"
              : "border-border/80 bg-muted"
          }`}
        >
          {plan.name === "Individual" ? (
            <UserRound className="size-5" />
          ) : plan.name === "Through Your School" ? (
            <GraduationCap className="size-5 text-[#4a6fd6]" />
          ) : (
            <Megaphone className="size-5" />
          )}
        </span>
        <div>
          <p className="text-sm font-semibold tracking-tight">{plan.name}</p>
          <p className="text-xs text-muted-foreground">{plan.audience}</p>
        </div>
      </div>
      {plan.label && (
        <span
          className={`mt-5 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
            highlighted
              ? "bg-[#5b7fd4]/15 text-[#4a6fd6]"
              : "bg-muted text-muted-foreground"
          }`}
        >
          {plan.label}
        </span>
      )}
      <div className="mt-5 flex items-baseline gap-1">
        <span className="text-4xl font-bold tracking-tight">{plan.price}</span>
        <span className="text-xs text-muted-foreground">{plan.period}</span>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        {plan.description}
      </p>
      <ul className="mt-6 flex-1 space-y-3">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm">
            <Check
              className={`mt-0.5 size-4 shrink-0 ${
                highlighted ? "text-[#4a6fd6]" : "text-[#5b7fd4]"
              }`}
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      {plan.action === "auth" ? (
        <WaitlistButton
          label={plan.cta}
          showArrow
          source="pricing-individual-card"
          className="mt-8 w-full cursor-pointer"
        />
      ) : (
        <Link to={planHref(plan)} className="mt-8">
          <Button
            className={`w-full cursor-pointer ${
              highlighted ? "bg-[#4a6fd6] text-white hover:bg-[#4a6fd6]/90" : ""
            }`}
          >
            {plan.cta}
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </Link>
      )}
      {plan.footnote && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          {plan.footnote}
        </p>
      )}
    </motion.div>
  );
}

export default function Pricing() {
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const schoolPlan = SCHOOL_PLANS.find((plan) => plan.name === "School");
  const enterprisePlan = SCHOOL_PLANS.find((plan) => plan.name === "Enterprise");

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
          <WaitlistButton
            label="Join the Waitlist"
            variant="link"
            source="pricing-banner"
            className="shrink-0 px-0 text-sm font-semibold text-[#4a6fd6] no-underline hover:no-underline hover:opacity-70"
          />
        </div>
      </section>

      {/* Hero — choose your route */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(55%_50%_at_50%_30%,oklch(0.94_0.004_255),transparent_70%)]"
        />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="relative mx-auto max-w-6xl px-5 pb-16 pt-16 text-center sm:px-8 sm:pt-24"
        >
          <motion.p variants={fadeUp} className="eyebrow">
            Student pricing · Pre-launch
          </motion.p>
          <motion.h1
            variants={fadeUp}
            className="mx-auto mt-5 max-w-3xl text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
          >
            Learn for $0 — if your school is on Zorbi.
          </motion.h1>
          <motion.p
            variants={fadeUp}
            className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg"
          >
            Join individually for $5/month, or get Zorbi through your school
            for free. If your school isn't on Zorbi yet, bring them in and
            earn {formatCommissionRate()} of their qualifying monthly payments.
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mx-auto mt-10 grid max-w-3xl gap-3 text-left sm:grid-cols-2"
          >
            <button
              type="button"
              onClick={() => setWaitlistOpen(true)}
              className="group w-full cursor-pointer text-left"
            >
              <div className="flex h-full items-center justify-between gap-4 rounded-2xl border border-foreground/15 bg-card p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/40 hover:shadow-lg hover:shadow-foreground/5">
                <div>
                  <p className="text-base font-semibold tracking-tight">
                    Join Individually
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#4a6fd6]">
                    $5/month
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    The full Zorbi Student experience
                  </p>
                </div>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border/80 bg-muted transition-colors duration-300 group-hover:border-transparent group-hover:bg-[#4a6fd6] group-hover:text-white">
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </button>
            <Link to="/schools" className="group">
              <div className="flex h-full items-center justify-between gap-4 rounded-2xl border border-[#5b7fd4]/40 bg-[#5b7fd4]/5 p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#5b7fd4] hover:shadow-lg hover:shadow-[#5b7fd4]/10">
                <div>
                  <p className="text-base font-semibold tracking-tight">
                    Join Through My School
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#4a6fd6]">FREE</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    If your school is on Zorbi
                  </p>
                </div>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#5b7fd4]/40 bg-[#5b7fd4]/10 text-[#4a6fd6] transition-colors duration-300 group-hover:bg-[#4a6fd6] group-hover:text-white">
                  <Check className="size-4" />
                </span>
              </div>
            </Link>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-8 flex flex-col items-center gap-2"
          >
            <p className="text-xs font-medium text-muted-foreground">
              School not on Zorbi?
            </p>
            <Link
              to="/affiliate"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#4a6fd6] transition-opacity hover:opacity-70"
            >
              Bring Zorbi to My School
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-[#5b7fd4]" />
              Planned launch pricing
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

      {/* Three student options */}
      <section id="students" className="scroll-mt-24">
        <div className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
          >
            <SectionHeading
              eyebrow="Three ways to use Zorbi"
              title="Pick your route. Understand it in 10 seconds."
              description="Join on your own, use Zorbi free through a partner school, or bring your school to Zorbi and earn 30% of qualifying payments. You never pay for both individual access and school access."
            />
          </motion.div>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="mt-12 grid gap-5 lg:grid-cols-3"
          >
            {STUDENT_PLANS.map((plan) => (
              <StudentOptionCard key={plan.name} plan={plan} />
            ))}
          </motion.div>
        </div>
      </section>

      {/* 3-step flow */}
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
                eyebrow="How it works"
                title="Your school is the key to free Zorbi."
                description="Follow the steps that match your situation — most students land on a FREE route."
              />
            </motion.div>
            <motion.div
              variants={staggerContainer}
              className="mt-12 grid items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr]"
            >
              {STEPS.map((step, index) => (
                <Fragment key={step.num}>
                  {index > 0 && (
                    <div
                      aria-hidden
                      className="flex items-center justify-center py-1 lg:px-1"
                    >
                      <ArrowDown className="size-5 text-[#7ea2ff] lg:hidden" />
                      <ArrowRight className="hidden size-5 text-[#7ea2ff] lg:block" />
                    </div>
                  )}
                  <motion.div
                    variants={fadeUp}
                    className={`relative flex flex-col rounded-2xl border p-7 ${
                      step.highlight
                        ? "border-[#5b7fd4]/50 bg-[#5b7fd4]/5"
                        : "border-border/80 bg-background"
                    }`}
                  >
                    {step.highlight && (
                      <span className="absolute -top-3 left-7 inline-flex items-center gap-1 rounded-full bg-[#5b7fd4] px-3 py-1 text-[11px] font-semibold text-white">
                        <Rocket className="size-3" />
                        Core message
                      </span>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold tracking-tight text-muted-foreground/50">
                        STEP {step.num}
                      </span>
                      <span
                        className={`flex size-8 items-center justify-center rounded-full text-xs font-bold ${
                          step.highlight
                            ? "bg-[#5b7fd4] text-white"
                            : "border border-border/80 bg-muted text-muted-foreground"
                        }`}
                      >
                        {step.num}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-semibold leading-snug tracking-tight">
                      {step.question}
                    </h3>
                    <ul className="mt-5 flex-1 space-y-3">
                      {step.path.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm leading-6"
                        >
                          <ArrowRight
                            className={`mt-1 size-3.5 shrink-0 ${
                              step.highlight
                                ? "text-[#4a6fd6]"
                                : "text-[#7ea2ff]"
                            }`}
                          />
                          <span className="text-muted-foreground">{item}</span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to={step.href}
                      className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4a6fd6] transition-opacity hover:opacity-70"
                    >
                      {step.cta}
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </motion.div>
                </Fragment>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Affiliate — bring your school */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
          >
            <motion.div variants={fadeUp}>
              <p className="eyebrow">Zorbi Affiliate Program</p>
              <h2 className="mt-4 max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                Bring your school. Learn for free. Earn {formatCommissionRate()}.
              </h2>
              <p className="mt-5 max-w-xl text-pretty text-base leading-7 text-muted-foreground">
                Your school isn't on Zorbi yet? You can help bring it to
                Zorbi. Join the Zorbi Affiliate Program, get your unique
                referral link, and send it to your school administration.
              </p>
              <p className="mt-4 max-w-xl text-pretty text-base leading-7 text-muted-foreground">
                If your school joins through your referral and becomes a
                qualifying paying school customer, you get Zorbi access
                through your school for free — and earn{" "}
                {formatCommissionRate()} of qualifying recurring payments,
                while the applicable referral relationship remains eligible
                under the affiliate terms.
              </p>
              <ul className="mt-8 space-y-3.5">
                {[
                  "Unique referral link or code, reserved before launch",
                  "School referral tracking handled automatically by Zorbi",
                  `FREE Zorbi access once your school becomes a qualifying customer`,
                  `Recurring ${formatCommissionRate()} commission on qualifying school payments — not on non-qualifying payments`,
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
                  <Button
                    variant="outline"
                    className="w-full cursor-pointer sm:w-auto"
                  >
                    How it works
                  </Button>
                </Link>
              </div>
              <p className="mt-6 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                <Handshake className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
                A referral program — not an investment, MLM or multi-level
                scheme. No one can earn before Zorbi launches. Commissions
                begin when qualifying payments start flowing.
              </p>
            </motion.div>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="rounded-2xl border border-border/80 bg-card p-8"
          >
            <div className="flex items-center justify-between border-b border-border/70 pb-5">
              <p className="text-sm font-semibold tracking-tight">
                The math, in one example
              </p>
              <span className="rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-3 py-1 text-[11px] font-semibold text-[#4a6fd6]">
                {formatCommissionRate()} commission
              </span>
            </div>
            <div className="mt-6 space-y-3 rounded-xl border border-border/80 bg-background p-5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">
                  Your school pays Zorbi
                </span>
                <span className="font-semibold tracking-tight">
                  $500/month
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-3">
                <span className="text-muted-foreground">
                  Your {formatCommissionRate()} affiliate commission
                </span>
                <span className="flex items-center gap-1.5 font-bold tracking-tight text-[#4a6fd6]">
                  <Percent className="size-4" />
                  $150/month
                </span>
              </div>
            </div>
            <dl className="mt-6 space-y-4 text-sm">
              {[
                { label: "Referral link", value: "zorbi.site/join?ref=YOURCODE" },
                { label: "Your Zorbi access", value: "FREE through your school" },
                { label: "Commission begins", value: "At launch" },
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
              Build your referral network before launch and be ready to earn
              when Zorbi goes live. Commissions apply to qualifying payments
              only.
            </p>
          </motion.div>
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
                  title="The school pays. Students learn free."
                  description="Zorbi's school plan is planned at $4 per student per month — the school pays for its students, so students don't need to purchase individual $5/month subscriptions. Register your interest today to join the early partner program, and we'll contact you regarding Zorbi's launch."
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
                  "School leaderboards and competitions",
                  "Analytics and engagement tracking",
                  "AI learning tools for every student",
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
              {schoolPlan && (
                <motion.div
                  variants={fadeUp}
                  className="relative flex flex-col rounded-2xl border border-[#5b7fd4]/30 bg-background p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#5b7fd4]/60"
                >
                  {schoolPlan.badge && (
                    <span className="absolute -top-3 left-8 inline-flex items-center gap-1 rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-3 py-1 text-[11px] font-semibold text-[#4a6fd6]">
                      <Sparkles className="size-3" />
                      {schoolPlan.badge}
                    </span>
                  )}
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl border border-border/80 bg-muted">
                      <SchoolIcon className="size-5" />
                    </span>
                    <div>
                      <p className="text-base font-semibold tracking-tight">
                        {schoolPlan.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {schoolPlan.audience}
                      </p>
                    </div>
                  </div>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-3xl font-bold tracking-tight">
                      {schoolPlan.price}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {schoolPlan.period}
                    </span>
                  </div>
                  <p className="mt-3 max-w-md text-xs leading-5 text-muted-foreground">
                    {schoolPlan.description}
                  </p>
                  <ul className="mt-6 space-y-3">
                    {schoolPlan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-sm"
                      >
                        <Check className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to={planHref(schoolPlan)} className="mt-8">
                    <Button className="w-full cursor-pointer">
                      {schoolPlan.cta}
                      <ArrowRight className="ml-2 size-4" />
                    </Button>
                  </Link>
                  <p className="mt-3 text-center text-xs text-muted-foreground">
                    No payments until Zorbi launches.
                  </p>
                </motion.div>
              )}
              {enterprisePlan && (
                <motion.div
                  variants={fadeUp}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-dashed border-border/80 bg-card px-6 py-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-xl border border-border/80 bg-muted">
                      <Users className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold tracking-tight">
                        {enterprisePlan.name} — districts & multi-campus
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {enterprisePlan.description}
                      </p>
                    </div>
                  </div>
                  <Link to="/contact">
                    <Button variant="outline" className="shrink-0 cursor-pointer">
                      {enterprisePlan.cta}
                    </Button>
                  </Link>
                </motion.div>
              )}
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
                  title: "AI when you need instant help",
                  text: "AI Tutor explanations, quizzes and daily reviews — included with your Zorbi plan at launch.",
                },
                {
                  icon: GraduationCap,
                  title: "A human when you want one-on-one",
                  text: "Personalized sessions with real tutors, bookable and payable inside Zorbi — coming at launch.",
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
              <WaitlistButton
                label="Join the Waitlist"
                showArrow
                source="pricing-tutor"
              />
              <Link to="/tutors">
                <Button
                  variant="outline"
                  className="w-full cursor-pointer sm:w-auto"
                >
                  Become a tutor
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
            {[
              {
                icon: UserRound,
                title: "Browse tutors",
                text: "Compare profiles, subjects, qualifications and rates side by side.",
              },
              {
                icon: Trophy,
                title: "Verified educators",
                text: "Every tutor is reviewed before joining the marketplace.",
              },
              {
                icon: Link2,
                title: "Book & pay in Zorbi",
                text: "Sessions are scheduled and paid entirely inside Zorbi at launch.",
              },
            ].map((item) => (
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
              {[...PRICING_FAQS, ...FAQS].map((faq, index) => (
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
              launch. Learn for $0 through your school — or join individually
              at $5/month.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <WaitlistButton
                label="Join the Waitlist"
                showArrow
                size="lg"
                source="pricing-closing"
              />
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
              {`Free to join · planned pricing: individual $5/month · through your school $0 · schools $4/student/month · affiliates earn ${formatCommissionRate()}`}
            </p>
          </motion.div>
        </div>
      </section>

      <WaitlistDialog
        open={waitlistOpen}
        onOpenChange={setWaitlistOpen}
        source="pricing"
      />
    </PageShell>
  );
}
