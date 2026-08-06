import { motion } from "framer-motion";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { Link } from "react-router";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { FAQS, PRICING_PLANS } from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";

export default function Pricing() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Pricing"
        title="Simple plans. Serious outcomes."
        description="Free for every student who wants to start. Affordable for schools of every size. Flexible for institutions with big ambitions."
      >
        <Link to="/auth">
          <Button className="cursor-pointer px-7">
            Start free today
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </Link>
      </PageHero>

      {/* Plans */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid gap-5 md:grid-cols-2 xl:grid-cols-4"
        >
          {PRICING_PLANS.map((plan) => (
            <motion.div
              key={plan.name}
              variants={fadeUp}
              className={`relative flex flex-col rounded-2xl border p-7 transition-all duration-300 hover:-translate-y-1 ${
                plan.highlighted
                  ? "border-foreground/30 bg-foreground text-background shadow-xl shadow-foreground/15"
                  : "border-border/80 bg-card hover:border-foreground/25"
              }`}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-[#7ea2ff] px-3 py-1 text-[11px] font-semibold text-white">
                  <Sparkles className="size-3" />
                  Most popular
                </span>
              )}
              <p className="text-sm font-semibold tracking-tight">{plan.name}</p>
              <p className={`mt-1 text-xs ${plan.highlighted ? "text-background/70" : "text-muted-foreground"}`}>
                {plan.audience}
              </p>
              <div className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight">
                  {plan.price}
                </span>
                <span
                  className={`text-xs ${plan.highlighted ? "text-background/70" : "text-muted-foreground"}`}
                >
                  {plan.period}
                </span>
              </div>
              <p
                className={`mt-3 text-xs leading-5 ${
                  plan.highlighted ? "text-background/80" : "text-muted-foreground"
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

              <Link to={plan.href} className="mt-8">
                <Button
                  className={`w-full cursor-pointer ${
                    plan.highlighted
                      ? "bg-background text-foreground hover:bg-background/90"
                      : ""
                  }`}
                >
                  {plan.cta}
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
          All plans include student data privacy protections. Schools can switch
          or cancel anytime — no lock-in.
        </motion.p>
      </section>

      {/* Comparison note */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="For schools & districts"
                title="Pricing that scales with your roll."
                description="The School plan starts at $4 per student per month and drops as you grow. Enterprise plans are tailored to multi-campus districts and national programmes."
              />
            </motion.div>
            <motion.div variants={fadeUp} className="mt-8 flex flex-col gap-3.5 text-sm text-muted-foreground">
              {[
                "Volume pricing as your roll grows",
                "Free teacher accounts — always",
                "White-glove onboarding in under a week",
                "Annual billing discounts up to 20%",
              ].map((item) => (
                <p key={item} className="flex items-start gap-3">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#7ea2ff]" />
                  {item}
                </p>
              ))}
            </motion.div>
            <motion.div variants={fadeUp} className="mt-9">
              <Link to="/contact">
                <Button className="cursor-pointer px-7">
                  Talk to the schools team
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="grid grid-cols-2 gap-4"
          >
            {[
              { value: "$4", label: "per student / month", detail: "School plan, drops with volume" },
              { value: "10k", label: "free teacher seats", detail: "Included in every school plan" },
              { value: "20%", label: "annual discount", detail: "Pay yearly, save big" },
              { value: "5 days", label: "to full launch", detail: "Onboarding with a success manager" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-border/80 bg-card p-6"
              >
                <p className="text-3xl font-bold tracking-tight">{stat.value}</p>
                <p className="mt-1 text-sm font-medium">{stat.label}</p>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  {stat.detail}
                </p>
              </div>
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
          <motion.p variants={fadeUp} className="mt-10 text-center text-sm text-muted-foreground">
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
