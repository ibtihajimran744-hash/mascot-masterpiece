import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  GraduationCap,
  Handshake,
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
import { AFFILIATE_COMMISSION_RATE, PLANS, formatCommissionRate } from "@/lib/plans";
import { TUTORS } from "@/lib/tutors";

function planHref(plan: (typeof PLANS)[number]): string {
  if (plan.action === "checkout" && plan.productSlug) {
    return `/catalog/${plan.productSlug}`;
  }
  if (plan.action === "auth") return "/auth";
  return "/contact";
}

export default function Pricing() {
  const studentPlans = PLANS.filter((plan) =>
    ["Student", "Zorbi Student"].includes(plan.name),
  );
  const schoolPlans = PLANS.filter((plan) =>
    ["School", "Enterprise"].includes(plan.name),
  );

  return (
    <PageShell>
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
          className="relative mx-auto max-w-6xl px-5 pb-16 pt-20 text-center sm:px-8 sm:pt-28"
        >
          <motion.p variants={fadeUp} className="eyebrow">
            Pricing
          </motion.p>
          <motion.h1
            variants={fadeUp}
            className="mx-auto mt-5 max-w-3xl text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
          >
            Choose how you want to learn.
          </motion.h1>
          <motion.p
            variants={fadeUp}
            className="mx-auto mt-6 max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg"
          >
            Zorbi brings together AI-powered learning, complete solutions for
            schools, and one-on-one guidance from real human tutors — so you
            can pick the way that fits you best.
          </motion.p>
          <motion.div
            variants={fadeUp}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <a href="#students">
              <Button size="lg" className="w-full cursor-pointer sm:w-auto">
                For Students
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </a>
            <a href="#schools">
              <Button
                size="lg"
                variant="outline"
                className="w-full cursor-pointer sm:w-auto"
              >
                For Schools
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </a>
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
              title="Your AI study companion, from free to unstoppable."
              description="Start free and upgrade when you're ready for the full experience — advanced AI tutoring, complete progress tracking and access to human tutors."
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
                {plan.highlighted && (
                  <span className="absolute -top-3 left-8 inline-flex items-center gap-1 rounded-full bg-[#7ea2ff] px-3 py-1 text-[11px] font-semibold text-white">
                    <Sparkles className="size-3" />
                    Most popular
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
          <motion.p
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-8 text-center text-sm text-muted-foreground"
          >
            Cancel anytime. Your XP, streaks and progress are yours to keep.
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
                  title="One plan for your whole school community."
                  description="Schools buy access for their students — not a stack of individual subscriptions. Register your school, get an admin account, create student accounts, upload resources and track progress across every class."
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
                className="mt-9 flex flex-col gap-3 sm:flex-row"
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
                  className="flex flex-col rounded-2xl border border-border/80 bg-background p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/25 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
                >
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
                title="AI when you need it. A tutor when you want a person."
                description="Your AI tutor is there the instant you need help. For deeper, one-on-one guidance, browse verified human tutors — independent educators who set their own rates and teach through Zorbi."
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
                  text: "Instant explanations, quizzes and daily reviews — included with your Zorbi plan.",
                },
                {
                  icon: GraduationCap,
                  title: "Human tutors",
                  text: "Personalised one-on-one sessions, bookable and payable entirely inside Zorbi.",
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
              <Link to="/tutors">
                <Button className="w-full cursor-pointer sm:w-auto">
                  Find a Tutor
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
                Tutors are independent educators, not Zorbi employees. Every
                tutor is reviewed before joining, all contact and payment stays
                inside Zorbi, and students can report any problem — contact
                details are never shared publicly.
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
            {[
              {
                value: `${TUTORS.length}`,
                label: "tutors in the marketplace",
                detail: "Maths, sciences, languages, writing and more",
              },
              {
                value: "4.8★",
                label: "average tutor rating",
                detail: "Reviewed by real students after each session",
              },
              {
                value: "Own rate",
                label: "tutors set their price",
                detail: "From $18/hr — see each tutor's rate up front",
              },
              {
                value: "100%",
                label: "bookings & payments in Zorbi",
                detail: "No private contact information required",
              },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                variants={fadeUp}
                className="rounded-2xl border border-border/80 bg-card p-6"
              >
                <p className="text-3xl font-bold tracking-tight">{stat.value}</p>
                <p className="mt-1 text-sm font-medium">{stat.label}</p>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  {stat.detail}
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
                Invite students, schools and learners to Zorbi and earn{" "}
                {formatCommissionRate()} from qualifying payments made through
                your referral — whether they buy a student plan or bring their
                whole school.
              </p>
              <ul className="mt-8 space-y-3.5">
                {[
                  "Get a unique referral link the moment you join",
                  `Earn ${formatCommissionRate()} of every qualifying payment — student or school`,
                  "Clicks, signups and commissions tracked automatically",
                  "Commission is paid from real Zorbi purchases — never from you or your referrals' money",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm">
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
                    <span className="text-muted-foreground">{item}</span>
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
                scheme.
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
                  {formatCommissionRate()} commission
                </span>
              </div>
              <div className="mt-5 rounded-xl border border-dashed border-border/80 bg-muted/50 px-4 py-3 text-sm">
                <span className="text-muted-foreground">zorbi.site/join?ref=</span>
                <span className="font-semibold tracking-wide">ABC123</span>
              </div>
              <dl className="mt-6 space-y-4 text-sm">
                {[
                  { label: "Link clicks", value: "128" },
                  { label: "Signups", value: "14" },
                  { label: "Qualifying purchases", value: "6" },
                  { label: "Commission earned", value: "$21.60" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between"
                  >
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="font-semibold tracking-tight">{row.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-xs leading-5 text-muted-foreground">
                Example: a referred student buys Zorbi Student at $5/month — you
                earn ${(5 * AFFILIATE_COMMISSION_RATE).toFixed(2)}. A referred
                school's qualifying purchase earns 30% too. The dashboard
                updates automatically.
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
              {FAQS.map((faq, index) => (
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
    </PageShell>
  );
}
