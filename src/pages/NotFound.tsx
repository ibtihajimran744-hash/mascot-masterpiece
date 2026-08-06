import { motion } from "framer-motion";
import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageShell>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
        className="mx-auto flex min-h-[70vh] max-w-6xl flex-col items-center justify-center px-5 py-24 text-center sm:px-8"
      >
        <span className="flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-card">
          <Compass className="size-6 text-muted-foreground" />
        </span>
        <p className="eyebrow mt-8">404</p>
        <h1 className="mt-4 text-balance text-4xl font-bold tracking-tight sm:text-5xl">
          This page wandered off to study.
        </h1>
        <p className="mt-5 max-w-md text-pretty text-base leading-7 text-muted-foreground">
          The page you're looking for doesn't exist or has moved. Let's get you
          back to learning.
        </p>
        <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
          <Link to="/">
            <Button className="cursor-pointer px-7">
              <ArrowLeft className="mr-2 size-4" />
              Back home
            </Button>
          </Link>
          <Link to="/features">
            <Button variant="outline" className="cursor-pointer px-7">
              Explore features
            </Button>
          </Link>
        </div>
      </motion.div>
    </PageShell>
  );
}
