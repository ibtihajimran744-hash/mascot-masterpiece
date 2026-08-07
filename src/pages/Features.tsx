import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  BrainCircuit,
  Flame,
  Globe,
  GraduationCap,
  Library,
  LineChart,
  Medal,
  Radar,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { Link } from "react-router";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { fadeUp, staggerContainer } from "@/lib/motion";

const studentFeatures = [
  {
    icon: BrainCircuit,
    title: "AI Tutor",
    description:
      "Chat with a friendly AI about anything you're learning. It explains concepts clearly, quizzes you, and adapts to how you think.",
    href: "/tutor",
    cta: "Meet your tutor",
  },
  {
    icon: Sparkles,
    title: "Study plans & quizzes",
    description:
      "Turn any topic into quizzes, flashcards or a step-by-step study plan — generated on the spot by your AI companion.",
    href: "/tutor",
    cta: "Try it",
  },
  {
    icon: Zap,
    title: "XP & leveling",
    description:
      "Earn XP for every meaningful study action — reviews, quizzes, and teaching others. Level up as your effort compounds.",
    href: "/leaderboards",
    cta: "See rankings",
  },
  {
    icon: Award,
    title: "Achievements & badges",
    description:
      "Unlock achievements for consistency, mastery, and courage — and show them off on a public profile you control.",
    href: "/leaderboards",
    cta: "Browse badges",
  },
  {
    icon: Flame,
    title: "Study streaks",
    description:
      "A gentle daily rhythm that turns showing up into a habit. Streaks are the single best predictor of exam success.",
    href: "/leaderboards",
    cta: "Check the board",
  },
  {
    icon: Trophy,
    title: "Leaderboards",
    description:
      "Compete globally, nationally, in your city, your school, or your class — weekly and monthly, with live rank changes.",
    href: "/leaderboards",
    cta: "Explore rankings",
  },
  {
    icon: LineChart,
    title: "Academic progress",
    description:
      "Quiet, clear progress tracking across every subject — what you've mastered, what's slipping, and what's next.",
    href: "/tutor",
    cta: "Try it",
  },
  {
    icon: Users,
    title: "Collaborate with classmates",
    description:
      "Share study sets, compare notes, and work through problems together — then see each other on the class board.",
    href: "/leaderboards",
    cta: "Join a class",
  },
];

const schoolFeatures = [
  {
    icon: ShieldCheck,
    title: "Student accounts",
    description:
      "Create and manage accounts for every student in minutes, with age-appropriate privacy controls built in.",
  },
  {
    icon: GraduationCap,
    title: "Teachers & classes",
    description:
      "Organise teachers, classes and timetables. Assign resources and monitor progress per classroom.",
  },
  {
    icon: Library,
    title: "Upload study resources",
    description:
      "Share lesson decks, worksheets and reading lists with the whole school — ready for any class to pick up.",
  },
  {
    icon: BarChart3,
    title: "Analytics dashboard",
    description:
      "A clear view of engagement, XP trends, and subject performance across every cohort.",
  },
  {
    icon: Radar,
    title: "Engagement monitoring",
    description:
      "Spot students who are drifting early, so teachers can step in before motivation fades.",
  },
  {
    icon: Globe,
    title: "National rankings",
    description:
      "Represent your school on nationwide leaderboards and compete in seasonal academic competitions.",
  },
];

export default function Features() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Features"
        title="Everything you need to study smarter."
        description="From a friendly AI tutor to XP, streaks, and school-wide rankings — Achievo turns scattered study sessions into visible, compounding progress."
      >
        <Link to={"/auth"}>
          <Button className="cursor-pointer px-7">
            Start learning free
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </Link>
        <Link to="/pricing">
          <Button variant="outline" className="cursor-pointer px-7">
            View pricing
          </Button>
        </Link>
      </PageHero>

      {/* For students */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          <motion.div variants={fadeUp}>
            <SectionHeading
              eyebrow="For students"
              title="A complete study companion."
              description="Every feature is designed around one idea: the more you show up, the more you see it pay off."
            />
          </motion.div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {studentFeatures.map((feature) => (
              <motion.div
                key={feature.title}
                variants={fadeUp}
                className="group flex flex-col rounded-2xl border border-border/80 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
              >
                <div className="flex size-11 items-center justify-center rounded-xl border border-border/80 bg-muted transition-colors duration-300 group-hover:border-[#7ea2ff]/40">
                  <feature.icon className="size-5 text-foreground transition-colors duration-300 group-hover:text-[#5b7fd4]" />
                </div>
                <h3 className="mt-6 text-base font-semibold tracking-tight">
                  {feature.title}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-6 text-muted-foreground">
                  {feature.description}
                </p>
                <Link
                  to={feature.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground"
                >
                  {feature.cta}
                  <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* AI Tutor highlight band */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="The heart of Achievo"
                title="A companion that explains things your way."
                description="Most study tools leave you to figure things out alone. Achievo's companion answers any question in plain language, quizzes you, and builds study plans around how you learn — whenever you need it."
              />
            </motion.div>
            <motion.div
              variants={fadeUp}
              className="mt-8 flex flex-col gap-3.5 text-sm text-muted-foreground"
            >
              {[
                "Clarity — tough concepts explained in plain language",
                "Practice — quizzes and flashcards on any topic",
                "Plans — study schedules built around your pace",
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
                  Try the AI Tutor
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="grid grid-cols-2 gap-4"
          >
            {[
              { icon: BookOpen, label: "Explain anything", detail: "Any subject, any level" },
              { icon: Sparkles, label: "Quiz me", detail: "Practice on demand" },
              { icon: Zap, label: "Study plans", detail: "Built around your pace" },
              { icon: Flame, label: "Keep me motivated", detail: "Encouragement that sticks" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-border/80 bg-card p-6 transition-transform duration-300 hover:-translate-y-1"
              >
                <item.icon className="size-5 text-[#5b7fd4]" />
                <p className="mt-4 text-sm font-semibold tracking-tight">
                  {item.label}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.detail}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* For schools */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          <motion.div variants={fadeUp}>
            <SectionHeading
              eyebrow="For schools"
              title="Run your school's learning on one platform."
              description="Accounts, classes, resources and analytics — with nationwide rankings and competitions that bring the whole school together."
            />
          </motion.div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {schoolFeatures.map((feature) => (
              <motion.div
                key={feature.title}
                variants={fadeUp}
                className="flex flex-col rounded-2xl border border-border/80 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
              >
                <div className="flex size-11 items-center justify-center rounded-xl border border-border/80 bg-muted">
                  <feature.icon className="size-5 text-foreground" />
                </div>
                <h3 className="mt-6 text-base font-semibold tracking-tight">
                  {feature.title}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-6 text-muted-foreground">
                  {feature.description}
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground opacity-60">
                  <Medal className="size-3.5" />
                  Included in School plan
                </span>
              </motion.div>
            ))}
          </div>
          <motion.div
            variants={fadeUp}
            className="mt-12 flex flex-col items-start gap-4 rounded-2xl border border-border/80 bg-card p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10"
          >
            <div className="max-w-xl">
              <h3 className="text-xl font-bold tracking-tight">
                Bring your school onto Achievo
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                We'll set up your school, onboard your teachers, and help you
                launch rankings and competitions in a week.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <Link to="/contact">
                <Button className="cursor-pointer px-6">Talk to us</Button>
              </Link>
              <Link to="/pricing">
                <Button variant="outline" className="cursor-pointer px-6">
                  School plans
                </Button>
              </Link>
            </div>
          </motion.div>
        </motion.div>
      </section>
    </PageShell>
  );
}
