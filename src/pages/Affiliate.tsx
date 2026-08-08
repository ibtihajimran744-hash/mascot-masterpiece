import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { formatCommissionRate } from "@/lib/plans";
import { AffiliateStats } from "@/components/AffiliateStats";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BadgeCheck,
  Check as CheckIcon,
  Copy,
  Handshake,
  Link2,
  Loader2,
  MousePointerClick,
  PartyPopper,
  ShieldCheck,
  UserPlus,
  Wallet,
} from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { useMutation, useQuery } from "convex/react";

export default function Affiliate() {
  const { isAuthenticated } = useAuth();
  const myAffiliate = useQuery(api.affiliates.myAffiliate);
  const joinAffiliate = useMutation(api.affiliates.joinAffiliate);
  const [joining, setJoining] = useState(false);

  const isMember = Boolean(myAffiliate);

  const handleJoin = async () => {
    setJoining(true);
    try {
      await joinAffiliate();
      toast.success("You're in! Your referral link is ready below.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not join the program.",
      );
    } finally {
      setJoining(false);
    }
  };

  return (
    <PageShell>
      <PageHero
        eyebrow="Zorbi Affiliate Program"
        title={`Share Zorbi. Earn ${formatCommissionRate()}.`}
        description="Invite students, schools and learners to Zorbi and earn 30% from qualifying payments made through your referral — whether they buy a student plan or bring their whole school."
      >
        {isAuthenticated ? (
          <Button
            onClick={handleJoin}
            disabled={joining || isMember}
            className="cursor-pointer px-7"
          >
            {joining ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Joining…
              </>
            ) : isMember ? (
              <>
                <BadgeCheck className="mr-2 size-4" />
                You're an affiliate
              </>
            ) : (
              <>
                Become an Affiliate
                <ArrowRightIcon />
              </>
            )}
          </Button>
        ) : (
          <Link to="/auth?returnTo=/affiliate">
            <Button className="cursor-pointer px-7">
              Become an Affiliate
              <ArrowRightIcon />
            </Button>
          </Link>
        )}
      </PageHero>

      {isAuthenticated && isMember && myAffiliate ? (
        <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="mb-8 flex flex-col gap-3 rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 p-6 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                <PartyPopper className="size-4 text-[#5b7fd4]" />
                Welcome to the affiliate program
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Your dashboard tracks everything automatically — no manual
                submissions needed.
              </p>
            </div>
            <Link to="/affiliate/dashboard">
              <Button variant="outline" className="cursor-pointer">
                Open full dashboard
                <ArrowRightIcon />
              </Button>
            </Link>
          </motion.div>
          <AffiliateStats data={myAffiliate} />
        </section>
      ) : (
        <>
          {/* How it works */}
          <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
            >
              <motion.div variants={fadeUp}>
                <SectionHeading
                  eyebrow="How it works"
                  title="Four steps to your first commission."
                  description="No manual tracking, no forms to file — the moment a referred learner makes a qualifying payment, 30% is credited to your account."
                />
              </motion.div>
              <motion.div
                variants={staggerContainer}
                className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
              >
                {[
                  {
                    icon: BadgeCheck,
                    step: "01",
                    title: "Join for free",
                    text: "Any Zorbi account can join. You'll get a unique referral code instantly.",
                  },
                  {
                    icon: Link2,
                    step: "02",
                    title: "Share your link",
                    text: "Share zorbi.site/join?ref=YOURCODE with students, parents, teachers and schools.",
                  },
                  {
                    icon: MousePointerClick,
                    step: "03",
                    title: "Zorbi tracks it",
                    text: "Clicks and signups are recorded automatically when people use your link.",
                  },
                  {
                    icon: Wallet,
                    step: "04",
                    title: "Earn 30%",
                    text: "Every qualifying payment — student plan or school plan — earns you 30%.",
                  },
                ].map((item) => (
                  <motion.div
                    key={item.step}
                    variants={fadeUp}
                    className="rounded-2xl border border-border/80 bg-card p-6"
                  >
                    <div className="flex items-center justify-between">
                      <item.icon className="size-5 text-[#5b7fd4]" />
                      <span className="text-xs font-bold tracking-tight text-muted-foreground/50">
                        {item.step}
                      </span>
                    </div>
                    <p className="mt-4 text-sm font-semibold tracking-tight">
                      {item.title}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      {item.text}
                    </p>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          </section>

          {/* Commission clarity */}
          <section className="border-y border-border/70 bg-card/40">
            <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
              <div className="grid items-center gap-12 lg:grid-cols-2">
                <motion.div
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-60px" }}
                >
                  <p className="eyebrow">The numbers</p>
                  <h2 className="mt-4 max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                    {formatCommissionRate()} of every qualifying payment. Plain
                    and simple.
                  </h2>
                  <ul className="mt-8 space-y-3.5 text-sm">
                    {[
                      "A referred student buys Zorbi Student ($5/month) → you earn $1.50",
                      "A referred school purchases the School plan → you earn 30% of the qualifying payment",
                      "Commission is paid from real Zorbi purchases — never from your own money or your referrals' money",
                      "Attribution stays tied to your link, and abuse like self-referrals is blocked automatically",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
                        <span className="leading-6 text-muted-foreground">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-8 flex items-start gap-2.5 text-xs leading-5 text-muted-foreground">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
                    The Zorbi Affiliate Program is a referral program, not an
                    investment, MLM or multi-level scheme. You earn commission
                    only when real people make real purchases through your
                    link.
                  </p>
                </motion.div>

                <motion.div
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-60px" }}
                  className="rounded-2xl border border-border/80 bg-background p-8"
                >
                  <div className="flex items-center justify-between border-b border-border/70 pb-5">
                    <p className="text-sm font-semibold tracking-tight">
                      A quick example
                    </p>
                    <span className="rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-3 py-1 text-[11px] font-semibold text-[#4a6fd6]">
                      {formatCommissionRate()} commission
                    </span>
                  </div>
                  <dl className="mt-6 space-y-4 text-sm">
                    {[
                      { label: "Referred student plan ($5/mo)", value: "+$1.50 / month" },
                      { label: "Referred school plan", value: "+30% of payment" },
                      { label: "Your total commission", value: "Paid out automatically" },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-4"
                      >
                        <dt className="text-muted-foreground">{row.label}</dt>
                        <dd className="text-right font-semibold tracking-tight">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-6 rounded-xl border border-dashed border-border/80 bg-muted/50 px-4 py-3 text-sm">
                    <span className="text-muted-foreground">zorbi.site/join?ref=</span>
                    <span className="font-semibold tracking-wide">YOURCODE</span>
                  </div>
                  <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Copy className="size-3.5" />
                    Your code appears here the moment you join.
                  </p>
                </motion.div>
              </div>
            </div>
          </section>

          {/* Rules */}
          <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
            >
              <motion.div variants={fadeUp}>
                <SectionHeading
                  eyebrow="Fair play"
                  title="A program designed to be earned, not gamed."
                  description="We keep the program honest so commissions mean something real."
                />
              </motion.div>
              <motion.div
                variants={staggerContainer}
                className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
              >
                {[
                  {
                    icon: ShieldCheck,
                    title: "No self-referrals",
                    text: "You can't earn from your own purchases — the system rejects self-referrals server-side.",
                  },
                  {
                    icon: UserPlus,
                    title: "One attribution per account",
                    text: "Each new account is credited to the first referral link it came through. No re-attribution.",
                  },
                  {
                    icon: Handshake,
                    title: "Real purchases only",
                    text: "Commissions come from qualifying payments recorded on our servers — never from fabricated or frontend-only values.",
                  },
                ].map((item) => (
                  <motion.div
                    key={item.title}
                    variants={fadeUp}
                    className="rounded-2xl border border-border/80 bg-card p-6"
                  >
                    <item.icon className="size-5 text-[#5b7fd4]" />
                    <p className="mt-4 text-sm font-semibold tracking-tight">
                      {item.title}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      {item.text}
                    </p>
                  </motion.div>
                ))}
              </motion.div>
              <motion.div variants={fadeUp} className="mt-12 text-center">
                {isAuthenticated ? (
                  <Button
                    size="lg"
                    onClick={handleJoin}
                    disabled={joining || isMember}
                    className="cursor-pointer px-8"
                  >
                    {joining ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Joining…
                      </>
                    ) : isMember ? (
                      <>
                        <BadgeCheck className="mr-2 size-4" />
                        You're already an affiliate
                      </>
                    ) : (
                      <>
                        Join the affiliate program
                        <ArrowRightIcon />
                      </>
                    )}
                  </Button>
                ) : (
                  <Link to="/auth?returnTo=/affiliate">
                    <Button size="lg" className="cursor-pointer px-8">
                      Become an Affiliate
                      <ArrowRightIcon />
                    </Button>
                  </Link>
                )}
                <p className="mt-4 text-xs text-muted-foreground">
                  Free to join · no minimums · dashboard updates automatically
                </p>
              </motion.div>
            </motion.div>
          </section>
        </>
      )}
    </PageShell>
  );
}

function ArrowRightIcon() {
  return <ArrowRight className="ml-2 size-4" />;
}
