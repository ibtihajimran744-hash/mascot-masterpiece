import { motion } from "framer-motion";
import { ArrowLeft, Bell, Check, Sparkles, Construction, GraduationCap } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { BlobMascot } from "@/components/mascot/BlobMascot";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

const whatToExpect = [
  {
    title: "Explains any topic, your way",
    description:
      "From a first look to exam-level depth — plain words, real examples, no walls of jargon.",
  },
  {
    title: "Knows what you're studying right now",
    description:
      "Connected to your school's curriculum, your class and this week's lessons — so help is always on-topic.",
  },
  {
    title: "Quizzes and practice that stick",
    description:
      "Turn any topic into quick-fire questions that feed your XP, streaks and school rankings.",
  },
  {
    title: "Plans built around your life",
    description:
      "Realistic study schedules for exams, deadlines and everything else you have going on.",
  },
];

export default function Tutor() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const waitlist = useQuery(api.aiTutor.waitlistStatus);
  const register = useMutation(api.aiTutor.registerWaitlist);

  const registered = isAuthenticated && waitlist?.registered;

  async function handleNotifyMe() {
    if (!isAuthenticated) {
      navigate("/auth?returnTo=/tutor");
      return;
    }
    try {
      const result = await register();
      toast.success(
        result.registered
          ? "You're on the list! We'll email you the moment Zorbi AI Tutor is ready."
          : "You're already on the list — we'll let you know when it's ready!",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong.");
    }
  }

  return (
    <PageShell>
      {/* Hero — coming soon */}
      <section className="relative mx-auto max-w-6xl px-5 pb-16 pt-20 sm:px-8 sm:pt-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
          className="flex flex-col items-center text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-amber-600">
            <Construction className="size-3.5" />
            Coming soon
          </span>
          <h1 className="mt-6 max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-6xl">
            🚧 Zorbi AI Tutor is{" "}
            <span className="bg-gradient-to-r from-[#5b7fd4] to-[#8fa8e8] bg-clip-text text-transparent">
              on its way
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-balance text-base leading-7 text-muted-foreground sm:text-lg">
            We're building something special to make your learning experience
            even smarter. You'll be notified when it's ready.
          </p>

          <div className="relative mt-10 flex h-56 w-full max-w-sm items-center justify-center sm:h-64">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-8 bottom-2 top-10 rounded-full bg-[radial-gradient(55%_50%_at_50%_50%,oklch(0.93_0.006_255),transparent_70%)]"
            />
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="relative h-full w-full"
            >
              <BlobMascot className="h-full w-full" />
            </motion.div>
          </div>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="cursor-pointer px-8"
              onClick={handleNotifyMe}
              disabled={Boolean(registered)}
            >
              {registered ? (
                <>
                  <Check className="mr-2 size-4" />
                  You're on the list
                </>
              ) : (
                <>
                  <Bell className="mr-2 size-4" />
                  Notify Me
                </>
              )}
            </Button>
            <Button size="lg" variant="outline" className="cursor-pointer px-8" asChild>
              <Link to="/dashboard">
                <ArrowLeft className="mr-2 size-4" />
                Back to Learning
              </Link>
            </Button>
          </div>

          {registered && (
            <p className="mt-3 text-xs text-muted-foreground">
              We'll email you the moment Zorbi AI Tutor launches.
            </p>
          )}
        </motion.div>
      </section>

      {/* What to expect */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
            className="flex flex-col items-center text-center"
          >
            <span className="eyebrow">While you wait</span>
            <h2 className="mt-4 max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              What the AI Tutor will bring.
            </h2>
          </motion.div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {whatToExpect.map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                className="group flex flex-col rounded-2xl border border-border/80 bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#7ea2ff]/40 hover:shadow-lg hover:shadow-foreground/5"
              >
                <div className="flex size-10 items-center justify-center rounded-xl border border-border/80 bg-muted">
                  <Sparkles className="size-4 text-[#5b7fd4]" />
                </div>
                <h3 className="mt-5 text-sm font-semibold tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* In the meantime */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid items-center gap-10 rounded-3xl border border-border/80 bg-card/60 p-8 sm:p-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="eyebrow">In the meantime</span>
            <h2 className="mt-4 max-w-md text-balance text-2xl font-bold tracking-tight sm:text-3xl">
              Keep learning with what Zorbi does today.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground">
              Your daily quizzes, XP, streaks and competitions are all live
              right now — and they'll all feed straight into your AI Tutor the
              day it arrives.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button className="cursor-pointer" asChild>
                <Link to="/dashboard">
                  <GraduationCap className="mr-2 size-4" />
                  Go to Today's Learning
                </Link>
              </Button>
              <Button variant="outline" className="cursor-pointer" asChild>
                <Link to="/competitions">Browse competitions</Link>
              </Button>
            </div>
          </div>
          <div className="relative mx-auto h-44 w-full max-w-[240px]">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-6 bottom-0 top-6 rounded-full bg-[radial-gradient(55%_50%_at_50%_50%,oklch(0.93_0.006_255),transparent_70%)]"
            />
            <BlobMascot className="relative h-full w-full" />
          </div>
        </div>
      </section>
    </PageShell>
  );
}
