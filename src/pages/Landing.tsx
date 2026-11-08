import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Flame,
  LineChart,
  MessageSquareText,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { Link } from "react-router";
import { api } from "@/convex/_generated/api";
import { BlobMascot } from "@/components/mascot/BlobMascot";
import { PageShell } from "@/components/PageShell";
import { SectionHeading } from "@/components/PageHero";
import { Button } from "@/components/ui/button";
import { WaitlistButton } from "@/components/WaitlistButton";
import { SCHOOLS, TESTIMONIALS } from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";

const pillars = [
  {
    icon: BrainCircuit,
    title: "Guides",
    description:
      "Adaptive study plans that break any subject into clear, achievable steps — so you always know what to do next.",
  },
  {
    icon: Sparkles,
    title: "Motivates",
    description:
      "Gentle encouragement, daily check-ins, and a steady rhythm that keep momentum going when motivation dips.",
  },
  {
    icon: LineChart,
    title: "Measures",
    description:
      "Quiet, clear progress tracking that shows how far you've come — and exactly what to focus on tomorrow.",
  },
];

const gamification = [
  {
    icon: Zap,
    value: "48k",
    label: "XP earned daily",
    detail: "For every review, quiz, and study session",
  },
  {
    icon: Trophy,
    value: "12",
    label: "Levels unlocked",
    detail: "Each milestone unlocks new achievements",
  },
  {
    icon: Flame,
    value: "92%",
    label: "Streak retention",
    detail: "Of weekly users keep a streak past day seven",
  },
  {
    icon: BarChart3,
    value: "2,400+",
    label: "Schools ranked",
    detail: "Across global, national and city leaderboards",
  },
];

const chatBubbles = [
  {
    from: "user" as const,
    text: "Can you explain photosynthesis in plain English?",
  },
  {
    from: "tutor" as const,
    text: "Sure! Plants use sunlight, water and CO₂ to make sugar — their food — and oxygen. Think of it as the plant's kitchen: light is the power source, chlorophyll is the chef, and the sugar is the meal it stores for later.",
  },
  {
    from: "user" as const,
    text: "Now quiz me on it.",
  },
  {
    from: "tutor" as const,
    text: "Ready — first one: “What are the three ingredients of photosynthesis, and what two things come out?” Take a guess and I'll grade it.",
  },
];

const schoolNames = SCHOOLS.map((school) => school.name);

export default function Landing() {
  const blogPosts = useQuery(api.blog.listPublished);

  return (
    <PageShell>
      {/* ------------------------------------------------------------ */}
      {/* Hero                                                          */}
      {/* ------------------------------------------------------------ */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(55%_50%_at_50%_34%,oklch(0.94_0.004_255),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-5 pb-14 pt-20 text-center sm:px-8 sm:pt-28">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-4 py-1.5 backdrop-blur"
          >
            <span className="size-1.5 rounded-full bg-[#7ea2ff]" />
            <span className="text-xs font-medium text-muted-foreground">
              New — live academic competitions are open
            </span>
            <Link
              to="/competitions"
              className="text-xs font-semibold text-foreground transition-opacity hover:opacity-70"
            >
              Watch now
            </Link>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.08 }}
            className="mx-auto mt-8 max-w-3xl text-balance text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl"
          >
            Learning, made{" "}
            <span className="text-muted-foreground">friendly</span>.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.16 }}
            className="mx-auto mt-6 max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg"
          >
            Zorbi is your AI study companion — launching soon. Chat with a
            friendly AI about anything you're learning, earn XP, keep streaks,
            and grow alongside your school and classmates. Join the waitlist
            and be first in.
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.24 }}
            className="mt-9"
          >
            <div className="flex flex-col items-center gap-3">
              <WaitlistButton
                source="landing-hero"
                size="lg"
                className="h-12 cursor-pointer px-10 text-base font-semibold"
                showArrow
              />
              <div className="flex items-center gap-3">
                <Link
                  to="/game-demo"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary/90"
                >
                  Try the AI Game Demo <ArrowRight className="size-3.5" />
                </Link>
                <span className="text-muted-foreground/40">|</span>
                <Link
                  to="/features"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Explore features
                  <ArrowRight className="size-3.5" />
                </Link>
                <span className="text-muted-foreground/40">|</span>
                <Link
                  to="/founding-schools"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Founding Schools
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Mascot + floating chips */}
          <div className="relative mx-auto mt-10 h-[300px] w-full max-w-[440px] sm:mt-14 sm:h-[430px] sm:max-w-[600px]">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.35, ease: [0.21, 0.47, 0.32, 0.98] }}
              className="h-full w-full"
            >
              <BlobMascot className="h-full w-full" />
            </motion.div>

            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute left-0 top-8 hidden rounded-2xl border border-border/70 bg-card/90 px-4 py-3 text-left shadow-sm backdrop-blur sm:block"
            >
              <p className="flex items-center gap-1.5 text-xs font-semibold">
                <Zap className="size-3.5 text-[#7ea2ff]" /> +120 XP today
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Quiz Master · Chapter 5 review
              </p>
            </motion.div>

            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.6,
              }}
              className="absolute right-0 top-24 hidden rounded-2xl border border-border/70 bg-card/90 px-4 py-3 text-left shadow-sm backdrop-blur sm:block"
            >
              <p className="flex items-center gap-1.5 text-xs font-semibold">
                <Flame className="size-3.5 text-[#ff9d6f]" /> 12-day streak
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Top 5% of your class
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Trusted-by marquee                                            */}
      {/* ------------------------------------------------------------ */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          <p className="text-center text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
            Trusted by 2,400+ schools in 30 countries
          </p>
          <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
            <div className="animate-marquee flex w-max items-center gap-14 pr-14">
              {[...schoolNames, ...schoolNames].map((name, index) => (
                <span
                  key={`${name}-${index}`}
                  className="whitespace-nowrap text-sm font-medium text-muted-foreground/70"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Why Zorbi                                                    */}
      {/* ------------------------------------------------------------ */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          <motion.div variants={fadeUp} className="max-w-xl">
            <SectionHeading
              eyebrow="Why Zorbi"
              title="A study companion, not another app to ignore."
              description="Most study apps hand you a library and leave. Zorbi stays — guiding each session, celebrating progress, and keeping you accountable without ever being pushy."
            />
          </motion.div>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/60 sm:grid-cols-3">
            {pillars.map((pillar, index) => (
              <motion.div
                key={pillar.title}
                variants={fadeUp}
                className="group bg-card p-8 transition-colors duration-300 hover:bg-muted/40"
              >
                <div className="flex size-11 items-center justify-center rounded-xl border border-border/80 bg-muted transition-transform duration-300 group-hover:-translate-y-0.5">
                  <pillar.icon className="size-5 text-foreground" />
                </div>
                <p className="mt-7 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-2 text-lg font-semibold tracking-tight">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {pillar.description}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* AI Tutor spotlight                                             */}
      {/* ------------------------------------------------------------ */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-2">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="AI Tutor"
                title="An AI tutor that explains things your way."
                description="Ask anything, in plain language. Zorbi breaks down tough concepts, quizzes you, and adapts to how you learn — no setup required."
              />
            </motion.div>
            <motion.div
              variants={fadeUp}
              className="mt-8 flex flex-col gap-3.5 text-sm text-muted-foreground"
            >
              {[
                "Friendly, clear answers to any question",
                "Practice questions and quizzes on any topic",
                "Study plans and memory tips that stick",
              ].map((item) => (
                <p key={item} className="flex items-start gap-3">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#7ea2ff]" />
                  {item}
                </p>
              ))}
            </motion.div>
            <motion.div variants={fadeUp} className="mt-9">
              <Link to="/tutor">
                <Button className="cursor-pointer px-7">
                  Meet your tutor
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>

          {/* Chat preview */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="relative"
          >
            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xl shadow-foreground/5">
              <div className="flex items-center gap-2 border-b border-border/70 px-5 py-3.5">
                <span className="flex size-8 items-center justify-center rounded-full bg-muted">
                  <BrainCircuit className="size-4 text-foreground" />
                </span>
                <div>
                  <p className="text-sm font-semibold tracking-tight">
                    Zorbi
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Always here when you need it
                  </p>
                </div>
                <span className="ml-auto flex items-center gap-1.5 rounded-full border border-border/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Online
                </span>
              </div>
              <div className="flex flex-col gap-3.5 px-5 py-6">
                {chatBubbles.map((bubble, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.15 + index * 0.18 }}
                    className={
                      bubble.from === "user"
                        ? "self-end max-w-[85%] rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-sm leading-6 text-background"
                        : "self-start max-w-[88%] rounded-2xl rounded-bl-md border border-border/70 bg-muted/60 px-4 py-2.5 text-sm leading-6 text-foreground"
                    }
                  >
                    {bubble.text}
                  </motion.div>
                ))}
              </div>
              <div className="border-t border-border/70 px-5 py-3.5">
                <p className="text-sm text-muted-foreground">
                  Ask your tutor anything…
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Gamification                                                   */}
      {/* ------------------------------------------------------------ */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="text-center"
        >
          <motion.div variants={fadeUp}>
            <SectionHeading
              align="center"
              eyebrow="Earn. Level. Compete."
              title="Every study session counts toward something."
              description="XP, levels, achievements, streaks and leaderboards turn effort into progress you can see — and a little healthy competition with your school."
            />
          </motion.div>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/60 sm:grid-cols-2 lg:grid-cols-4">
            {gamification.map((stat) => (
              <motion.div
                key={stat.label}
                variants={fadeUp}
                className="group bg-card p-8 text-left transition-colors duration-300 hover:bg-muted/40"
              >
                <stat.icon className="size-5 text-muted-foreground transition-colors duration-300 group-hover:text-[#7ea2ff]" />
                <p className="mt-6 text-3xl font-bold tracking-tight">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm font-medium">{stat.label}</p>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  {stat.detail}
                </p>
              </motion.div>
            ))}
          </div>
          <motion.div variants={fadeUp} className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link to="/leaderboards">
              <Button variant="outline" className="cursor-pointer px-7">
                Explore leaderboards
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>
            <Link to="/competitions">
              <Button variant="ghost" className="cursor-pointer px-7 text-muted-foreground hover:text-foreground">
                See live competitions
              </Button>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* For schools                                                    */}
      {/* ------------------------------------------------------------ */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="order-2 lg:order-1"
          >
            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xl shadow-foreground/5">
              <div className="border-b border-border/70 px-5 py-3.5">
                <p className="text-sm font-semibold tracking-tight">
                  School analytics
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Meridian School of Science · This term
                </p>
              </div>
              <div className="space-y-5 p-6">
                {[
                  { label: "Average engagement", value: 87, school: "Meridian", others: 62 },
                  { label: "Students with active streaks", value: 71, school: "Meridian", others: 48 },
                  { label: "Weekly XP per student", value: 64, school: "Meridian", others: 39 },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium">{row.label}</span>
                      <span className="text-muted-foreground">
                        {row.value}% vs {row.others}% national average
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${row.value}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 1, ease: [0.21, 0.47, 0.32, 0.98] }}
                          className="h-full rounded-full bg-[#7ea2ff]"
                        />
                      </div>
                      <span className="w-8 text-right text-[11px] font-semibold tabular-nums">
                        {row.value}%
                      </span>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-border/70 pt-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Trophy className="size-3.5 text-[#7ea2ff]" />
                    National rank #1
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MessageSquareText className="size-3.5" />
                    312 active study sets this week
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            className="order-1 lg:order-2"
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="For schools"
                title="Your whole school, learning together."
                description="Create student accounts, manage teachers and classes, upload resources, and watch engagement rise across every cohort — with nationwide rankings to prove it."
              />
            </motion.div>
            <motion.div
              variants={fadeUp}
              className="mt-8 flex flex-col gap-3.5 text-sm text-muted-foreground"
            >
              {[
                "Analytics dashboard for engagement and progress",
                "Class and teacher management in minutes",
                "Nationwide school rankings and live competitions",
              ].map((item) => (
                <p key={item} className="flex items-start gap-3">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#7ea2ff]" />
                  {item}
                </p>
              ))}
            </motion.div>
            <motion.div variants={fadeUp} className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/founding-schools">
                <Button className="cursor-pointer px-7">
                  Become a Founding School
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
              <Link to="/schools">
                <Button
                  variant="outline"
                  className="cursor-pointer px-7"
                >
                  Explore schools
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Testimonials                                                   */}
      {/* ------------------------------------------------------------ */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          <motion.div variants={fadeUp}>
            <SectionHeading
              align="center"
              eyebrow="Loved by students & teachers"
              title="Momentum is contagious."
            />
          </motion.div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((testimonial) => (
              <motion.figure
                key={testimonial.name}
                variants={fadeUp}
                className="flex flex-col rounded-2xl border border-border/80 bg-card p-8"
              >
                <blockquote className="flex-1 text-[15px] leading-7 text-foreground">
                  “{testimonial.quote}”
                </blockquote>
                <figcaption className="mt-7 border-t border-border/70 pt-5">
                  <p className="text-sm font-semibold tracking-tight">
                    {testimonial.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {testimonial.role}
                  </p>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Pricing teaser                                                 */}
      {/* ------------------------------------------------------------ */}
      <section className="border-t border-border/70">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                align="center"
                eyebrow="Pricing"
                title="Free to start. Powerful to grow."
                description="A free plan for every student, a Zorbi Student plan that unlocks the full experience, and flexible plans for schools and institutions."
              />
            </motion.div>
            <div className="mx-auto mt-14 grid max-w-4xl gap-5 md:grid-cols-3">
              {[
                {
                  name: "Student",
                  price: "$0",
                  period: "forever",
                  note: "Daily tutor chats, streaks and public rankings",
                },
                {
                  name: "Zorbi Student",
                  price: "$5",
                  period: "/month",
                  note: "Advanced AI tutoring, plus every feature",
                  highlighted: true,
                },
                {
                  name: "School",
                  price: "$4",
                  period: "/student/mo",
                  note: "Accounts, analytics and national rankings",
                },
              ].map((plan) => (
                <motion.div
                  key={plan.name}
                  variants={fadeUp}
                  className={`flex flex-col rounded-2xl border p-7 transition-transform duration-300 hover:-translate-y-1 ${
                    plan.highlighted
                      ? "border-foreground/30 bg-foreground text-background shadow-xl shadow-foreground/10"
                      : "border-border/80 bg-card"
                  }`}
                >
                  <p className="text-sm font-semibold tracking-tight">
                    {plan.name}
                  </p>
                  <p className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-bold tracking-tight">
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
                  </p>
                  <p
                    className={`mt-3 text-xs leading-5 ${
                      plan.highlighted ? "text-background/80" : "text-muted-foreground"
                    }`}
                  >
                    {plan.note}
                  </p>
                  <div className="mt-6 flex-1" />
                  {plan.name === "Student" ? (
                    <WaitlistButton
                      label="Join the waitlist"
                      className="w-full cursor-pointer"
                    />
                  ) : (
                    <Link to={plan.name === "School" ? "/pricing" : "/catalog/zorbi-companion"}>
                      <Button
                        className={`w-full cursor-pointer ${
                          plan.highlighted
                            ? "bg-background text-foreground hover:bg-background/90"
                            : ""
                        }`}
                      >
                        {plan.name === "School" ? "View plans" : "Get Zorbi"}
                      </Button>
                    </Link>
                  )}
                </motion.div>
              ))}
            </div>
            <motion.p variants={fadeUp} className="mt-8 text-center text-sm text-muted-foreground">
              Schools and institutions —{" "}
              <Link
                to="/pricing"
                className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-70"
              >
                see all plans
              </Link>
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Blog teaser                                                    */}
      {/* ------------------------------------------------------------ */}
      <section className="border-t border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <motion.div
              variants={fadeUp}
              className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
            >
              <SectionHeading
                eyebrow="From the blog"
                title="Learn how to learn."
              />
              <Link
                to="/blog"
                className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-foreground"
              >
                All articles
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {(blogPosts ?? []).slice(0, 3).map((post) => (
                <motion.article key={post.slug} variants={fadeUp}>
                  <Link
                    to={`/blog/${post.slug}`}
                    className="group flex h-full flex-col rounded-2xl border border-border/80 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
                  >
                    <div
                      className="h-24 rounded-xl"
                      style={{
                        background: `linear-gradient(135deg, ${post.accent}33, ${post.accent}14)`,
                      }}
                    />
                    <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                      {post.category}
                    </p>
                    <h3 className="mt-3 text-lg font-semibold leading-snug tracking-tight transition-colors group-hover:text-foreground">
                      {post.title}
                    </h3>
                    <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">
                      {post.excerpt}
                    </p>
                    <p className="mt-6 text-xs text-muted-foreground">
                      {post.readTime}
                      {post.publishedAt !== undefined
                        ? ` · ${new Date(post.publishedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}`
                        : ""}
                    </p>
                  </Link>
                </motion.article>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Final CTA                                                      */}
      {/* ------------------------------------------------------------ */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[380px] bg-[radial-gradient(55%_60%_at_50%_100%,oklch(0.93_0.006_255),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-5 py-28 text-center sm:px-8 sm:py-36">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="mx-auto h-[180px] w-full max-w-[260px] sm:h-[220px]"
          >
            <BlobMascot className="h-full w-full" />
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-5xl"
          >
            Your friendly study partner is waiting.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.18 }}
            className="mx-auto mt-5 max-w-md text-pretty text-base leading-7 text-muted-foreground"
          >
            Join 1.2 million students who study smarter, earn more, and never
            study alone.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.26 }}
            className="mt-9 flex flex-col items-center gap-4"
          >
            <WaitlistButton
              source="landing-final"
              size="lg"
              className="h-12 cursor-pointer px-10 text-base font-semibold"
              showArrow
            />
            <Link to="/pricing">
              <Button size="lg" variant="outline" className="cursor-pointer px-7">
                See pricing
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </PageShell>
  );
}
