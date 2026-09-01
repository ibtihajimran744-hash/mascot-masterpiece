import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  GraduationCap, ArrowRight, CheckCircle2, Users, Globe, Shield,
  TrendingUp, ClipboardList, Share2, Calculator, ChevronDown,
} from "lucide-react";

const ROLES = [
  { value: "student", label: "Student" },
  { value: "graduate", label: "Graduate" },
  { value: "teacher", label: "Teacher / Educator" },
  { value: "counsellor", label: "Counsellor" },
  { value: "professional", label: "Professional" },
  { value: "other", label: "Other" },
] as const;

const OUTREACH = [
  "Personal network and school contacts",
  "Social media (LinkedIn, Instagram, X)",
  "University or college communities",
  "Professional education networks",
  "WhatsApp and messaging groups",
  "Events and conferences",
  "Other",
];

const FAQ = [
  {
    q: "What is the Zorbi Campus Partner Program?",
    a: "It is a referral program where you introduce schools and educational institutions to Zorbi. If a school you refer becomes verified, activates Zorbi and makes eligible subscription payments, you earn 30% commission on its first 12 paid subscription months.",
  },
  {
    q: "How much can I earn?",
    a: "The commission is 30% of net subscription revenue from each referred school. For example, if a school pays PKR 5,000 per month, the eligible commission is PKR 1,500 per month for up to 12 months. Your actual earnings depend on how many schools you successfully refer, whether they verify, activate, and continue paying.",
  },
  {
    q: "When do I get paid?",
    a: "Commission enters a 30-day clearance period after the school's payment is confirmed. Once cleared, it accumulates until you reach the minimum payout threshold of PKR 3,000. Payouts are processed monthly through JazzCash, Easypaisa, or bank transfer after manual review by the Zorbi team.",
  },
  {
    q: "Is there a minimum payout?",
    a: "Yes, the minimum payout is PKR 3,000. Cleared commissions accumulate until you reach this threshold. There is no maximum.",
  },
  {
    q: "Can I refer my own school?",
    a: "No. Self-referrals are not eligible for commission. You must refer a school or institution that you are not an administrator or owner of.",
  },
  {
    q: "What happens if a school cancels or gets a refund?",
    a: "Commission is only calculated on net revenue actually received. Refunds, chargebacks, cancellations and failed payments are excluded. If a payment is reversed after commission was credited, the commission entry is reversed with an audit record.",
  },
  {
    q: "Do I earn from other partners' referrals?",
    a: "No. Partners earn commission only from schools they personally refer. There is no multi-level or team-based commission structure.",
  },
  {
    q: "Is there a cost to join?",
    a: "No. The Campus Partner Program is free to join. You only need to apply, be approved, and start referring schools.",
  },
];

export default function CampusPartners() {
  const navigate = useNavigate();
  const myApp = useQuery(api.campusPartners.myPartnerApplication);
  const myProfile = useQuery(api.campusPartners.myPartnerProfile);
  const submitApp = useMutation(api.campusPartners.submitApplication);
  const recordVisit = useMutation(api.campusPartners.recordReferralVisit);

  const [step, setStep] = useState<"landing" | "apply">("landing");
  const [form, setForm] = useState({
    fullName: "",
    country: "Pakistan",
    city: "",
    phone: "",
    currentRole: "" as string,
    affiliation: "",
    whyPartner: "",
    outreachPlan: "",
    outreachMethods: [] as string[],
    agreedToTerms: false,
    agreedNoSpam: false,
    ageConfirmation: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [calculatorSchools, setCalculatorSchools] = useState(3);

  const commissionPerSchool = useMemo(() => Math.round(5000 * 0.30), []);
  const monthlyEarnings = useMemo(() => commissionPerSchool * calculatorSchools, [calculatorSchools, commissionPerSchool]);

  // Track referral visit if ?ref= is present
  useState(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      recordVisit({ code: ref }).catch(() => {});
    }
  });

  const handleSubmit = async () => {
    if (!form.fullName.trim() || !form.country.trim() || !form.currentRole || !form.agreedToTerms || !form.agreedNoSpam || !form.ageConfirmation) return;
    setSubmitting(true);
    try {
      await submitApp({
        fullName: form.fullName,
        country: form.country,
        city: form.city || undefined,
        phone: form.phone || undefined,
        currentRole: form.currentRole as "student" | "graduate" | "teacher" | "counsellor" | "professional" | "other",
        affiliation: form.affiliation || undefined,
        whyPartner: form.whyPartner || undefined,
        outreachPlan: form.outreachPlan || undefined,
        outreachMethods: form.outreachMethods.length > 0 ? form.outreachMethods : undefined,
        agreedToTerms: true,
        agreedNoSpam: true,
        ageConfirmation: true,
      });
      setSubmitted(true);
    } catch {
      // Error handled by Convex
    } finally {
      setSubmitting(false);
    }
  };

  // If approved partner, redirect to dashboard
  if (myProfile && myProfile.status === "active") {
    return (
      <main className="min-h-screen bg-background">
        <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
          <CheckCircle2 className="mb-6 size-16 text-emerald-500" />
          <h1 className="text-3xl font-bold tracking-tight">You are a Campus Partner</h1>
          <p className="mt-3 text-muted-foreground">
            Your partner code is <span className="font-mono font-semibold text-foreground">{myProfile.partnerCode}</span>
          </p>
          <Link to="/campus-partners/dashboard" className="mt-8">
            <Button size="lg">
              Open Partner Dashboard
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  // If application pending
  if (myApp && !submitted) {
    const statusLabels: Record<string, { label: string; color: string }> = {
      submitted: { label: "Application Submitted", color: "bg-blue-500/10 text-blue-600" },
      under_review: { label: "Under Review", color: "bg-amber-500/10 text-amber-600" },
      additional_info_required: { label: "Additional Info Required", color: "bg-amber-500/10 text-amber-600" },
      approved: { label: "Approved", color: "bg-emerald-500/10 text-emerald-600" },
      rejected: { label: "Not Approved", color: "bg-red-500/10 text-red-600" },
      suspended: { label: "Suspended", color: "bg-red-500/10 text-red-600" },
    };
    const s = statusLabels[myApp.status] ?? { label: myApp.status, color: "bg-muted text-muted-foreground" };
    return (
      <main className="min-h-screen bg-background">
        <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
          <ClipboardList className="mb-6 size-16 text-[#5b7fd4]" />
          <h1 className="text-3xl font-bold tracking-tight">Application Status</h1>
          <span className={`mt-4 rounded-full px-4 py-1.5 text-sm font-semibold ${s.color}`}>{s.label}</span>
          <p className="mt-4 text-sm text-muted-foreground">
            We review applications within 2 business days. You will be notified when your status changes.
          </p>
          {myApp.status === "rejected" && (
            <Link to="/campus-partners" className="mt-6" onClick={() => setStep("apply")}>
              <Button variant="outline">Submit New Application</Button>
            </Link>
          )}
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="min-h-screen bg-background">
        <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
          <CheckCircle2 className="mb-6 size-16 text-emerald-500" />
          <h1 className="text-3xl font-bold tracking-tight">Application Submitted</h1>
          <p className="mt-3 text-muted-foreground">
            Thank you, {form.fullName}. We will review your application within 2 business days.
          </p>
          <Link to="/" className="mt-8">
            <Button variant="outline">Back to Zorbi</Button>
          </Link>
        </div>
      </main>
    );
  }

  if (step === "apply") {
    return (
      <main className="min-h-screen bg-background">
        <div className="mx-auto max-w-xl px-6 py-12">
          <button onClick={() => setStep("landing")} className="mb-8 text-sm text-muted-foreground hover:text-foreground transition-colors">
            &larr; Back
          </button>
          <h1 className="text-2xl font-bold tracking-tight">Campus Partner Application</h1>
          <p className="mt-2 text-sm text-muted-foreground">All fields marked are required.</p>

          <div className="mt-8 space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Full name *</label>
              <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Your full name" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Country *</label>
                <Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">City</label>
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Optional" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Phone</label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Optional" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Current role *</label>
              <div className="grid grid-cols-2 gap-2">
                {ROLES.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setForm({ ...form, currentRole: r.value })}
                    className={`rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                      form.currentRole === r.value
                        ? "border-[#5b7fd4] bg-[#5b7fd4]/5 text-[#5b7fd4]"
                        : "border-border/80 hover:border-border"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">School or organisation</label>
              <Input value={form.affiliation} onChange={(e) => setForm({ ...form, affiliation: e.target.value })} placeholder="Optional" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Why do you want to become a Campus Partner?</label>
              <textarea
                className="w-full rounded-lg border border-border/80 bg-background px-3 py-2.5 text-sm outline-none focus:border-[#5b7fd4] min-h-[80px]"
                value={form.whyPartner}
                onChange={(e) => setForm({ ...form, whyPartner: e.target.value })}
                placeholder="Optional"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">How would you introduce Zorbi?</label>
              <div className="flex flex-wrap gap-2">
                {OUTREACH.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      const methods = form.outreachMethods.includes(m)
                        ? form.outreachMethods.filter((x) => x !== m)
                        : [...form.outreachMethods, m];
                      setForm({ ...form, outreachMethods: methods });
                    }}
                    className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                      form.outreachMethods.includes(m)
                        ? "border-[#5b7fd4] bg-[#5b7fd4]/5 text-[#5b7fd4]"
                        : "border-border/80 text-muted-foreground hover:border-border"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.agreedToTerms}
                  onChange={(e) => setForm({ ...form, agreedToTerms: e.target.checked })}
                  className="mt-0.5 size-4 accent-[#5b7fd4]"
                />
                <span className="text-muted-foreground">I agree to the Campus Partner Program terms and conditions. *</span>
              </label>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.agreedNoSpam}
                  onChange={(e) => setForm({ ...form, agreedNoSpam: e.target.checked })}
                  className="mt-0.5 size-4 accent-[#5b7fd4]"
                />
                <span className="text-muted-foreground">I will not spam, harass, or make misleading claims about Zorbi. *</span>
              </label>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.ageConfirmation}
                  onChange={(e) => setForm({ ...form, ageConfirmation: e.target.checked })}
                  className="mt-0.5 size-4 accent-[#5b7fd4]"
                />
                <span className="text-muted-foreground">I confirm I am 18 or older, or have guardian consent. *</span>
              </label>
            </div>

            <Button
              className="w-full"
              size="lg"
              disabled={!form.fullName.trim() || !form.country.trim() || !form.currentRole || !form.agreedToTerms || !form.agreedNoSpam || !form.ageConfirmation || submitting}
              onClick={handleSubmit}
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </Button>
          </div>
        </div>
      </main>
    );
  }

  // Landing page
  return (
    <main className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="mx-auto max-w-5xl px-6 py-20 sm:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5b7fd4]/20 bg-[#5b7fd4]/5 px-3 py-1 text-xs font-medium text-[#5b7fd4]">
              <Share2 className="size-3" />
              Campus Partner Program
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Help bring better academic opportunities to schools
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Introduce Zorbi to a school or college. If your referred institution becomes verified, activates Zorbi and makes eligible subscription payments, you earn 30% commission on its first 12 paid subscription months.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {myProfile ? (
                <Link to="/campus-partners/dashboard">
                  <Button size="lg">
                    Partner Dashboard
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
              ) : (
                <Button size="lg" onClick={() => setStep("apply")}>
                  Apply to become a Campus Partner
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              )}
              <a href="#how-it-works">
                <Button size="lg" variant="outline">
                  View how commissions work
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="text-2xl font-bold tracking-tight">How it works</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-3">
          {[
            { icon: Users, title: "1. Apply and get approved", desc: "Submit your application. The Zorbi team reviews it within 2 business days." },
            { icon: Share2, title: "2. Share your referral link", desc: "Get a unique referral link. Introduce Zorbi to schools and educational institutions through your network." },
            { icon: TrendingUp, title: "3. Earn commission", desc: "When a referred school verifies, activates and pays, you earn 30% of its net subscription for up to 12 months." },
          ].map((s) => (
            <div key={s.title} className="rounded-xl border border-border/80 bg-card p-6">
              <s.icon className="size-8 text-[#5b7fd4]" />
              <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Commission details */}
      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="text-2xl font-bold tracking-tight">Commission details</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {[
              { label: "Commission rate", value: "30%" },
              { label: "Commission basis", value: "Net subscription revenue received" },
              { label: "Duration", value: "First 12 paid months per school" },
              { label: "Clearance period", value: "30 days after payment confirmed" },
              { label: "Minimum payout", value: "PKR 3,000" },
              { label: "Payout methods", value: "JazzCash, Easypaisa, Bank transfer" },
              { label: "Payout schedule", value: "Monthly manual review" },
              { label: "Self-referral", value: "Not eligible" },
            ].map((item) => (
              <div key={item.label} className="flex items-baseline justify-between gap-4 rounded-lg border border-border/70 bg-card px-4 py-3">
                <span className="text-sm text-muted-foreground">{item.label}</span>
                <span className="text-sm font-semibold">{item.value}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            Commission is calculated on net subscription revenue actually received from the referred school. No commission on taxes, refunds, chargebacks, discounts, failed payments or reversed payments. Commission must pass a 30-day clearance period before becoming payable.
          </div>
        </div>
      </section>

      {/* Earnings calculator */}
      <section className="mx-auto max-w-5xl px-6 py-20">
        <div className="max-w-lg">
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Calculator className="size-6 text-[#5b7fd4]" />
            Earnings calculator
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            This calculator shows a mathematical example, not guaranteed or typical earnings. Actual commission depends on successful referrals, school verification, subscription payments, refunds, cancellations and program eligibility.
          </p>

          <div className="mt-8 rounded-xl border border-border/80 bg-card p-6">
            <label className="text-sm font-medium">Number of referred schools paying PKR 5,000/month</label>
            <input
              type="range"
              min={1}
              max={20}
              value={calculatorSchools}
              onChange={(e) => setCalculatorSchools(Number(e.target.value))}
              className="mt-3 w-full accent-[#5b7fd4]"
            />
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">{calculatorSchools} school{calculatorSchools !== 1 ? "s" : ""}</span>
              <span className="text-2xl font-bold text-[#5b7fd4]">PKR {monthlyEarnings.toLocaleString()}<span className="text-sm font-normal text-muted-foreground">/month</span></span>
            </div>

            <div className="mt-4 rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
              <p>{calculatorSchools} school{calculatorSchools !== 1 ? "s" : ""} x PKR 5,000/month x 30% = PKR {commissionPerSchool.toLocaleString()} per school per month</p>
              <p className="mt-1">Each school pays commission for up to 12 months. After that, no further commission is earned from that school.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="text-2xl font-bold tracking-tight">What you get as a Campus Partner</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              "Unique referral link and code",
              "Real-time dashboard with referral tracking",
              "Transparent commission ledger",
              "Marketing materials and templates",
              "Monthly payout processing",
              "Dedicated partner support",
              "Partner badge for your profile",
            ].map((b) => (
              <div key={b} className="flex items-center gap-3 rounded-lg border border-border/70 bg-card px-4 py-3">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                <span className="text-sm">{b}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Eligibility */}
      <section className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="text-2xl font-bold tracking-tight">Eligibility</h2>
        <div className="mt-6 max-w-2xl space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>You must be 18 or older, or have verifiable guardian consent. You must agree to the program terms and anti-spam policy. You must not be an administrator or owner of the school you are referring.</p>
          <p>Zorbi reserves the right to approve or reject applications at its discretion, suspend partners for policy violations, and reverse commission entries for fraudulent activity.</p>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-3xl px-6 py-20">
          <h2 className="text-2xl font-bold tracking-tight">Frequently asked questions</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="group rounded-xl border border-border/80 bg-card">
                <summary className="flex cursor-pointer items-center justify-between px-5 py-4 text-sm font-medium">
                  {item.q}
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-border/60 px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-5xl px-6 py-20 text-center">
        <h2 className="text-2xl font-bold tracking-tight">Ready to get started?</h2>
        <p className="mt-3 text-muted-foreground">
          Apply to become a Zorbi Campus Partner and start introducing schools to better academic opportunities.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button size="lg" onClick={() => setStep("apply")}>
            Apply now
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </div>
      </section>
    </main>
  );
}
