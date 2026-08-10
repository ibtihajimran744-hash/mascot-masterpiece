import { motion } from "framer-motion";
import {
  ArrowRight,
  Compass,
  Heart,
  Lightbulb,
  Repeat,
} from "lucide-react";
import { Link } from "react-router";
import { BlobMascot } from "@/components/mascot/BlobMascot";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { WaitlistButton } from "@/components/WaitlistButton";
import { fadeUp, staggerContainer } from "@/lib/motion";

const values = [
  {
    icon: Lightbulb,
    title: "Clarity",
    description:
      "Every feature should make the next step obvious. If a student doesn't know what to do next, we haven't finished.",
  },
  {
    icon: Compass,
    title: "Curiosity",
    description:
      "We build for the question that starts with “why”. Learning should feel like discovery, not compliance.",
  },
  {
    icon: Heart,
    title: "Care",
    description:
      "Streaks are encouragement, never guilt. Progress is celebrated quietly, and every student is met where they are.",
  },
  {
    icon: Repeat,
    title: "Consistency",
    description:
      "Small, regular effort beats heroic cramming. We design everything — from XP to reviews — around the compounding power of showing up.",
  },
];

const milestones = [
  {
    year: "2023",
    title: "The idea",
    description:
      "Zorbi began as a study-coaching prototype: an AI that could talk with students like a patient, knowledgeable friend — answering any question, at any hour.",
  },
  {
    year: "2024",
    title: "The companion",
    description:
      "The AI Companion launched — adaptive study plans, daily encouragement, and progress reviews that students actually kept using.",
  },
  {
    year: "2025",
    title: "The community",
    description:
      "XP, streaks and achievements arrived, and students started forming study circles. Schools began asking for accounts and analytics.",
  },
  {
    year: "2026",
    title: "The ecosystem",
    description:
      "Public leaderboards, school profiles, and live competitions make learning visible, social, and genuinely rewarding at every level.",
  },
];

const stats = [
  { value: "1.2M+", label: "students learning with Zorbi" },
  { value: "2,400+", label: "schools on the platform" },
  { value: "30", label: "countries, and growing" },
  { value: "340M", label: "XP earned by the community" },
];

export default function About() {
  return (
    <PageShell>
      <PageHero
        eyebrow="About Zorbi"
        title="Making learning engaging, personalized, and rewarding."
        description="Zorbi is an AI-powered learning ecosystem for students, schools, and educators. We believe the student who shows up every day beats the one who crams — and we build software that makes showing up feel good."
      />

      {/* Mascot + mission */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="mx-auto h-[280px] w-full max-w-[380px] sm:h-[360px]"
          >
            <BlobMascot className="h-full w-full" />
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="Our mission"
                title="Every student deserves a study partner who never gives up on them."
              />
            </motion.div>
            <motion.div
              variants={fadeUp}
              className="mt-6 space-y-5 text-[15px] leading-7 text-muted-foreground"
            >
              <p>
                Most students don't lack ability — they lack a system. Notes
                scattered across apps, motivation that peaks and crashes, and no
                clear picture of whether they're actually improving.
              </p>
              <p>
                Zorbi gives every student one calm, intelligent companion:
                always ready to explain, quiz and encourage, tuned to their
                own pace, and connected to their school and classmates. We
                turn effort into XP, consistency into streaks, and learning
                into something students genuinely want to come back to.
              </p>
              <p>
                For schools, that same energy becomes a measurable, nationwide
                culture of learning — with analytics, rankings, and
                competitions that bring the whole community together.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/60 lg:grid-cols-4"
        >
          {stats.map((stat) => (
            <motion.div key={stat.label} variants={fadeUp} className="bg-card p-8 text-center">
              <p className="text-4xl font-bold tracking-tight">{stat.value}</p>
              <p className="mx-auto mt-2 max-w-[200px] text-sm leading-6 text-muted-foreground">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Values */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
        >
          <motion.div variants={fadeUp}>
            <SectionHeading
              align="center"
              eyebrow="What we believe"
              title="Four values, one product."
            />
          </motion.div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value) => (
              <motion.div
                key={value.title}
                variants={fadeUp}
                className="rounded-2xl border border-border/80 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25"
              >
                <div className="flex size-11 items-center justify-center rounded-xl border border-border/80 bg-muted">
                  <value.icon className="size-5 text-foreground" />
                </div>
                <h3 className="mt-6 text-base font-semibold tracking-tight">
                  {value.title}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-muted-foreground">
                  {value.description}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Story */}
      <section className="border-t border-border/70 bg-card/40">
        <div className="mx-auto max-w-4xl px-5 py-20 sm:px-8 sm:py-28">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                align="center"
                eyebrow="Our story"
                title="From a study-coaching prototype to a global learning ecosystem."
              />
            </motion.div>
            <div className="relative mt-14 space-y-10 before:absolute before:left-[13px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-border sm:ml-2">
              {milestones.map((milestone) => (
                <motion.div
                  key={milestone.year}
                  variants={fadeUp}
                  className="relative pl-12"
                >
                  <span className="absolute left-0 top-1 flex size-7 items-center justify-center rounded-full border border-border/80 bg-card text-[10px] font-bold">
                    {milestone.year.slice(2)}
                  </span>
                  <p className="eyebrow">{milestone.year}</p>
                  <h3 className="mt-2 text-lg font-semibold tracking-tight">
                    {milestone.title}
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
                    {milestone.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20 text-center sm:px-8 sm:py-28">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
        >
          <motion.h2
            variants={fadeUp}
            className="mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-5xl"
          >
            Come learn with us.
          </motion.h2>
          <motion.p
            variants={fadeUp}
            className="mx-auto mt-5 max-w-md text-pretty text-base leading-7 text-muted-foreground"
          >
            Whether you're a student starting out or a school building a culture
            of learning, Zorbi is ready when you are.
          </motion.p>
          <motion.div
            variants={fadeUp}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <WaitlistButton
              label="Join the waitlist"
              showArrow
              size="lg"
              source="about"
              className="cursor-pointer px-7"
            />
            <Link to="/contact">
              <Button size="lg" variant="outline" className="cursor-pointer px-7">
                Get in touch
              </Button>
            </Link>
          </motion.div>
        </motion.div>
      </section>
    </PageShell>
  );
}
