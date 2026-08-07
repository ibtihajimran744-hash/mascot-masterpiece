import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CalendarClock,
  Check,
  Flame,
  LineChart,
  MessageSquareText,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { Link } from "react-router";
import { BlobMascot } from "@/components/mascot/BlobMascot";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { fadeUp, staggerContainer } from "@/lib/motion";

const steps = [
  {
    step: "01",
    title: "Ask",
    description:
      "Ask anything, the way you'd ask a friend. No prompts, no setup — just a clear, friendly answer the moment you need it.",
    icon: MessageSquareText,
  },
  {
    step: "02",
    title: "Understand",
    description:
      "Explanations tuned to exactly where you are — from a first look to exam-level depth, always in plain language.",
    icon: Sparkles,
  },
  {
    step: "03",
    title: "Practice",
    description:
      "Turn any topic into quizzes and flashcards, then practice until the concept genuinely sticks.",
    icon: Zap,
  },
  {
    step: "04",
    title: "Achieve",
    description:
      "Earn XP, keep streaks and level up — visible progress that compounds into better grades and real confidence.",
    icon: LineChart,
  },
];

const outcomes = [
  {
    icon: BrainCircuit,
    title: "Deeper understanding",
    description:
      "Concepts explained clearly, at your pace, until the lightbulb goes on — not just the answer, but why it works.",
  },
  {
    icon: Zap,
    title: "Practice that sticks",
    description:
      "Quizzes, flashcards and quick-fire questions on any topic, aimed at the exact things you just learned.",
  },
  {
    icon: Target,
    title: "Exam-ready confidence",
    description:
      "Mock questions, pacing tips and last-minute refreshers that make the real exam feel familiar.",
  },
  {
    icon: Flame,
    title: "Motivation that lasts",
    description:
      "Gentle nudges, streak protection and XP for showing up — momentum that carries you through the hard weeks.",
  },
  {
    icon: CalendarClock,
    title: "Plans that fit your life",
    description:
      "A realistic study schedule built around your pace, your deadlines, and everything else you have going on.",
  },
  {
    icon: BookOpen,
    title: "Never stuck alone",
    description:
      "Help at 10pm, on a Sunday, or ten minutes before class — your companion is always there when you need it.",
  },
];

const moments = [
  {
    chip: "10pm",
    title: "You're stuck, and everything else is waiting",
    description:
      "Your homework grinds to a halt on one confusing problem. Ask Achievo and get a plain-English explanation that unblocks the whole page — not just the answer.",
  },
  {
    chip: "7 days",
    title: "The exam is closer than you'd like",
    description:
      "One conversation builds your revision plan, then quizzes you day by day — so you walk into the exam calm and prepared.",
  },
  {
    chip: "Tomorrow",
    title: "Brand-new topic, zero context",
    description:
      "Get a friendly head start: a clear overview, the key terms, and one practice question — so you're never the only one lost in class.",
  },
];

const reasons = [
  "Patient, never judgemental — ask the same thing five times and it explains it five different ways.",
  "Speaks your language — plain words and real examples, no walls of jargon.",
  "Turns effort into visible progress — every session feeds your XP, streaks and levels.",
  "Works alongside your school — supports class topics and shows up on school leaderboards.",
];

export default function Tutor() {
  return (
    <PageShell>
      <PageHero
        eyebrow="AI Tutor"
        title="A tutor built to help you achieve more."
        description="Achievo is a friendly AI companion that explains anything in plain language, quizzes you, plans your study time — and keeps you motivated until the work pays off."
      />

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          <div className="grid gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/60 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <motion.div
                key={step.step}
                variants={fadeUp}
                className="group bg-card p-8 transition-colors duration-300 hover:bg-muted/40"
              >
                <div className="flex items-center justify-between">
                  <step.icon className="size-5 text-[#5b7fd4]" />
                  <span className="eyebrow">{step.step}</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-muted-foreground">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* The Achievo effect — stats */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                align="center"
                eyebrow="The Achievo effect"
                title="What happens when effort meets a great study partner."
                description="Students who study with Achievo report understanding faster, staying consistent longer, and walking into exams with real confidence."
              />
            </motion.div>
            <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/60 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  value: "2.4×",
                  label: "Faster to “I get it”",
                  detail: "Understanding reached in less than half the usual time",
                },
                {
                  value: "91%",
                  label: "Exam confidence",
                  detail: "Feel more prepared walking into the real thing",
                },
                {
                  value: "2.1×",
                  label: "Streak retention",
                  detail: "More likely to keep studying week after week",
                },
                {
                  value: "37%",
                  label: "Less time stuck",
                  detail: "Less staring at notes, more time actually learning",
                },
              ].map((stat) => (
                <motion.div
                  key={stat.label}
                  variants={fadeUp}
                  className="group bg-card p-8 text-left transition-colors duration-300 hover:bg-muted/40"
                >
                  <p className="text-3xl font-bold tracking-tight">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-sm font-medium">{stat.label}</p>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                    {stat.detail}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* How Achievo helps you achieve more */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          <motion.div variants={fadeUp}>
            <SectionHeading
              eyebrow="How it helps"
              title="Six ways Achievo moves your grades forward."
              description="Every feature exists for one reason: to turn the time you already spend studying into better outcomes."
            />
          </motion.div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {outcomes.map((item) => (
              <motion.div
                key={item.title}
                variants={fadeUp}
                className="group flex flex-col rounded-2xl border border-border/80 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
              >
                <div className="flex size-11 items-center justify-center rounded-xl border border-border/80 bg-muted transition-colors duration-300 group-hover:border-[#7ea2ff]/40">
                  <item.icon className="size-5 text-foreground transition-colors duration-300 group-hover:text-[#5b7fd4]" />
                </div>
                <h3 className="mt-6 text-base font-semibold tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-6 text-muted-foreground">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Real moments */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="Where it shows up"
                title="The moments every student knows."
                description="Achievo is built for the real, unglamorous parts of studying — the late nights, the exam weeks, and the days you start behind."
              />
            </motion.div>
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {moments.map((moment) => (
                <motion.div
                  key={moment.title}
                  variants={fadeUp}
                  className="flex flex-col rounded-2xl border border-border/80 bg-card p-8 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
                >
                  <span className="inline-flex w-fit items-center rounded-full border border-border/80 bg-muted px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {moment.chip}
                  </span>
                  <h3 className="mt-6 text-lg font-semibold tracking-tight">
                    {moment.title}
                  </h3>
                  <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">
                    {moment.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Why it works */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="relative mx-auto h-[240px] w-full max-w-[340px] sm:h-[300px]"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-6 bottom-0 top-8 rounded-full bg-[radial-gradient(55%_50%_at_50%_50%,oklch(0.93_0.006_255),transparent_70%)]"
            />
            <BlobMascot className="relative h-full w-full" />
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="Why it works"
                title="The companion your studying was missing."
                description="Most study tools give you content and leave you alone. Achievo stays with you — explaining, quizzing and cheering you on until the results show."
              />
            </motion.div>
            <motion.div
              variants={fadeUp}
              className="mt-8 flex flex-col gap-3.5 text-sm text-muted-foreground"
            >
              {reasons.map((reason) => (
                <p key={reason} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-[#7ea2ff]/40 bg-[#7ea2ff]/10">
                    <Check className="size-3 text-[#5b7fd4]" />
                  </span>
                  {reason}
                </p>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="flex flex-col items-center gap-4 text-center"
          >
            <div className="h-28 w-40">
              <BlobMascot className="h-full w-full" />
            </div>
            <h3 className="max-w-xl text-balance text-2xl font-bold tracking-tight sm:text-3xl">
              Bring the real thing to your whole study year.
            </h3>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              Create a free account and your AI companion goes with you across
              every device, all term long — explaining, quizzing, and keeping
              you moving toward the grades you want.
            </p>
            <Link to="/auth">
              <Button className="cursor-pointer px-7">
                Start achieving more — free
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </PageShell>
  );
}
