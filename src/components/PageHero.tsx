import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { fadeUp, staggerContainer } from "@/lib/motion";

/** Consistent hero block for interior pages: eyebrow, title, description, CTAs. */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
  align = "center",
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  align?: "center" | "left";
}) {
  const centered = align === "center";
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(55%_50%_at_50%_30%,oklch(0.94_0.004_255),transparent_70%)]"
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className={`relative mx-auto max-w-6xl px-5 pb-16 pt-20 sm:px-8 sm:pt-28 ${
          centered ? "text-center" : ""
        }`}
      >
        <motion.p variants={fadeUp} className="eyebrow">
          {eyebrow}
        </motion.p>
        <motion.h1
          variants={fadeUp}
          className={`mt-5 max-w-3xl text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl ${
            centered ? "mx-auto" : ""
          }`}
        >
          {title}
        </motion.h1>
        {description && (
          <motion.p
            variants={fadeUp}
            className={`mt-6 max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg ${
              centered ? "mx-auto" : ""
            }`}
          >
            {description}
          </motion.p>
        )}
        {children && (
          <motion.div
            variants={fadeUp}
            className={`mt-9 flex flex-col items-center gap-3 sm:flex-row ${
              centered ? "justify-center" : ""
            }`}
          >
            {children}
          </motion.div>
        )}
      </motion.div>
    </section>
  );
}

/** Small eyebrow + heading block used above sections. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
}) {
  const centered = align === "center";
  return (
    <div className={centered ? "text-center" : ""}>
      <p className="eyebrow">{eyebrow}</p>
      <h2
        className={`mt-4 max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl ${
          centered ? "mx-auto" : ""
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-5 max-w-xl text-pretty text-base leading-7 text-muted-foreground ${
            centered ? "mx-auto" : ""
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
