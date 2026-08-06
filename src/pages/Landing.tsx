import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { BlobMascot } from "@/components/mascot/BlobMascot";
import { ProductCard } from "@/components/ProductCard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { PRODUCTS } from "@/lib/catalog";

const fadeUp = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.21, 0.47, 0.32, 0.98] as const },
  },
};

const features = [
  {
    index: "01",
    title: "Guides",
    description:
      "Structured study plans that break any subject into clear, achievable steps — so you always know what to do next.",
  },
  {
    index: "02",
    title: "Motivates",
    description:
      "Gentle encouragement, timely reminders, and a steady rhythm that keep momentum going when motivation dips.",
  },
  {
    index: "03",
    title: "Measures",
    description:
      "Quiet, clear progress tracking that shows how far you've come — and exactly what to focus on tomorrow.",
  },
];

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const featured = PRODUCTS.filter((product) => product.featured).slice(0, 3);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(60%_55%_at_50%_38%,oklch(0.93_0.004_84),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-5 pb-8 pt-20 text-center sm:px-8 sm:pt-28">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="eyebrow"
          >
            Achievo — your AI study companion
          </motion.p>
          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.08 }}
            className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl"
          >
            Your friendly AI companion for learning smarter.
          </motion.h1>
          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.16 }}
            className="mx-auto mt-6 max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg"
          >
            Achievo guides, motivates, and supports you at every step — from
            the first note to the final exam. A calm, focused way to learn.
          </motion.p>
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.24 }}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link to="/catalog">
              <Button size="lg" className="cursor-pointer px-7">
                Browse the catalog
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>
            <Link to={isAuthenticated ? "/dashboard" : "/auth"}>
              <Button
                size="lg"
                variant="outline"
                className="cursor-pointer px-7"
              >
                {isAuthenticated ? "Open my learning" : "Sign in"}
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.35, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="mx-auto mt-6 h-[300px] w-full max-w-[420px] sm:mt-8 sm:h-[420px] sm:max-w-[560px]"
          >
            <BlobMascot className="h-full w-full" />
          </motion.div>
        </div>
      </section>

      {/* How Achievo helps */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
        <div className="max-w-xl">
          <p className="eyebrow">How Achievo helps</p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            A study companion, not another app to ignore.
          </h2>
        </div>
        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/60 sm:grid-cols-3">
          {features.map((feature, i) => (
            <motion.div
              key={feature.index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="bg-card p-8"
            >
              <span className="eyebrow">{feature.index}</span>
              <h3 className="mt-6 text-lg font-semibold tracking-tight">
                {feature.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured catalog */}
      <section className="border-t border-border/70">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow">Featured programs</p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Start with a program, stay with the companion.
              </h2>
            </div>
            <Link
              to="/catalog"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground"
            >
              View full catalog
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((product, index) => (
              <ProductCard key={product.slug} product={product} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* Membership band */}
      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8 sm:pb-32">
        <div className="flex flex-col gap-10 rounded-2xl border border-border/80 bg-card p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow">Membership</p>
            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              The Achievo Companion
            </h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base">
              A personal AI study buddy for every subject, every semester.
              Adaptive plans, daily encouragement, and clear progress reviews —
              for $12 a month. Cancel anytime.
            </p>
          </div>
          <div className="flex flex-col items-start gap-4 lg:items-end">
            <p className="text-3xl font-bold tracking-tight">
              $12<span className="text-base font-medium text-muted-foreground">/mo</span>
            </p>
            <Link to="/catalog/achievo-companion">
              <Button className="cursor-pointer px-7">
                Start membership
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-border/70">
        <div className="mx-auto max-w-6xl px-5 py-24 text-center sm:px-8 sm:py-32">
          <h2 className="mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-5xl">
            Start learning smarter today.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-pretty text-base leading-7 text-muted-foreground">
            Join Achievo and give every study session a little more clarity,
            calm, and momentum.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/catalog">
              <Button size="lg" className="cursor-pointer px-7">
                Browse the catalog
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>
            <Link to={isAuthenticated ? "/dashboard" : "/auth"}>
              <Button size="lg" variant="outline" className="cursor-pointer px-7">
                {isAuthenticated ? "Open my learning" : "Create an account"}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
