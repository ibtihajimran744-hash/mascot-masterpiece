import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  MessageSquareText,
  Send,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FAQS } from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";

const inquiryCards = [
  {
    icon: GraduationCap,
    title: "Student support",
    description:
      "Questions about your account, streaks, or your AI tutor? We'll help you get back to studying.",
    email: "support@achievo.example",
    action: "Email support",
  },
  {
    icon: Building2,
    title: "Schools & districts",
    description:
      "Ready to bring Achievo to your school? A member of our schools team will reach out within a day.",
    email: "schools@achievo.example",
    action: "Talk to sales",
  },
  {
    icon: MessageSquareText,
    title: "Press & partnerships",
    description:
      "Stories, research collaborations, or integration partnerships — we'd love to hear from you.",
    email: "press@achievo.example",
    action: "Email the team",
  },
];

export default function Contact() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setSent(true);
      toast.success("Message sent — we'll reply within one business day.");
      event.currentTarget.reset();
      window.setTimeout(() => setSent(false), 4000);
    }, 900);
  };

  return (
    <PageShell>
      <PageHero
        eyebrow="Contact"
        title="We'd love to hear from you."
        description="Questions about your account, your school, or a partnership — send a message and a real human will reply within one business day."
      />

      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Form */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="rounded-2xl border border-border/80 bg-card p-8 sm:p-10"
          >
            <h2 className="text-xl font-bold tracking-tight">Send a message</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Fill in the form and we'll get back to you quickly.
            </p>
            <form onSubmit={handleSubmit} className="mt-8 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="mb-2 block text-sm font-medium">
                  Name
                </label>
                <Input id="contact-name" name="name" required placeholder="Your name" className="h-11" />
              </div>
              <div>
                <label htmlFor="contact-email" className="mb-2 block text-sm font-medium">
                  Email
                </label>
                <Input id="contact-email" name="email" type="email" required placeholder="you@example.com" className="h-11" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="contact-subject" className="mb-2 block text-sm font-medium">
                  Subject
                </label>
                <Input
                  id="contact-subject"
                  name="subject"
                  required
                  placeholder="What is this about?"
                  className="h-11"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="contact-message" className="mb-2 block text-sm font-medium">
                  Message
                </label>
                <Textarea
                  id="contact-message"
                  name="message"
                  required
                  placeholder="Tell us everything…"
                  className="min-h-[140px] resize-y"
                />
              </div>
              <div className="flex items-center gap-4 sm:col-span-2">
                <Button type="submit" className="cursor-pointer px-7" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Sending…
                    </>
                  ) : (
                    <>
                      Send message
                      <Send className="ml-2 size-4" />
                    </>
                  )}
                </Button>
                {sent && (
                  <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-600">
                    <CheckCircle2 className="size-4" />
                    Sent
                  </span>
                )}
              </div>
            </form>
          </motion.div>

          {/* Inquiry cards + office */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="flex flex-col gap-5"
          >
            {inquiryCards.map((card) => (
              <motion.div
                key={card.title}
                variants={fadeUp}
                className="rounded-2xl border border-border/80 bg-card p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted">
                    <card.icon className="size-5 text-foreground" />
                  </div>
                  <a
                    href={`mailto:${card.email}`}
                    className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-foreground transition-opacity hover:opacity-70"
                  >
                    {card.action}
                    <ArrowRight className="size-3.5" />
                  </a>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {card.description}
                </p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Mail className="size-3.5" />
                  {card.email}
                </p>
              </motion.div>
            ))}

            <motion.div
              variants={fadeUp}
              className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0 text-[#5b7fd4]" />
                Remote-first · Working worldwide
              </p>
              <p className="flex items-center gap-2">
                <Clock className="size-4 shrink-0 text-[#5b7fd4]" />
                Replies within 1 business day
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border/70 bg-card/40">
        <div className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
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
                title="Quick answers first."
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
          </motion.div>
        </div>
      </section>
    </PageShell>
  );
}
