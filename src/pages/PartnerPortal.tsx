import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  MapPin,
  RefreshCw,
  Shield,
  Trophy,
  Users,
  Settings,
  CreditCard,
  ShieldCheck,
  Star,
} from "lucide-react";

type Tab = "overview" | "challenges" | "profile" | "referrals" | "billing" | "settings";

export default function PartnerPortal() {
  const authorizedSchools = useQuery(api.schoolNetwork.myAuthorizedSchools);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");

  if (authorizedSchools === undefined) {
    return (
      <PageShell>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-5 py-32 sm:px-8">
          <div className="size-8 animate-spin rounded-full border-2 border-muted border-t-foreground" />
        </div>
      </PageShell>
    );
  }

  if (authorizedSchools.length === 0) {
    return (
      <PageShell>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-5 py-32 text-center sm:px-8">
          <Building2 className="size-10 text-muted-foreground" />
          <h1 className="mt-6 text-2xl font-bold tracking-tight">No School Found</h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            You don't have access to a founding school yet. Apply to become a Founding School first.
          </p>
          <Link to="/founding-schools" className="mt-8">
            <Button className="cursor-pointer">
              Apply as Founding School
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </Link>
        </div>
      </PageShell>
    );
  }

  const school = authorizedSchools.find((s) => s._id === selectedSchoolId) || authorizedSchools[0];

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "overview", label: "Overview", icon: Building2 },
    { id: "challenges", label: "Challenges", icon: Trophy },
    { id: "profile", label: "Public Profile", icon: Globe },
    { id: "referrals", label: "Referrals", icon: Link2 },
    { id: "billing", label: "Billing", icon: CreditCard },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {/* School Selector */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-[#6c3aef]/20 bg-[#6c3aef]/5">
              <Shield className="size-5 text-[#6c3aef]" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">{school.name}</h1>
              <p className="text-xs text-muted-foreground">Founding Partner Portal</p>
            </div>
          </div>
          {authorizedSchools.length > 1 && (
            <select
              value={school._id}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              {authorizedSchools.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          )}
        </div>

        {/* Tabs */}
        <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border/70">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px cursor-pointer ${
                tab === t.id
                  ? "border-[#6c3aef] text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <t.icon className="size-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === "overview" && <OverviewTab schoolId={school._id} />}
          {tab === "challenges" && <ChallengesTab schoolId={school._id} />}
          {tab === "profile" && <ProfileTab schoolId={school._id} schoolSlug={school.slug} />}
          {tab === "referrals" && <ReferralsTab schoolId={school._id} />}
          {tab === "billing" && <BillingTab schoolId={school._id} />}
          {tab === "settings" && <SettingsTab schoolId={school._id} />}
        </div>
      </div>
    </PageShell>
  );
}

function OverviewTab({ schoolId }: { schoolId: string }) {
  const overview = useQuery(api.foundingSchools.partnerOverview, { schoolId: schoolId as any });
  if (overview === undefined) return <LoadingSpinner />;
  if (overview === null) return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 text-center">
      <p className="text-sm text-muted-foreground">Could not load overview data.</p>
    </div>
  );

  const launchDate = new Date("2026-11-01");

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Launch countdown */}
      <div className="rounded-2xl border border-[#6c3aef]/20 bg-[#6c3aef]/5 p-6 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#6c3aef]">Launch Countdown</p>
        <p className="mt-3 text-4xl font-bold tracking-tight">{overview.daysUntilLaunch} days</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Zorbi launches {launchDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </p>
      </div>

      {/* Status cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatusCard
          label="Application"
          value={overview.applicationStatus?.replace(/_/g, " ") ?? "Unknown"}
          color={overview.applicationStatus === "approved" ? "emerald" : "yellow"}
        />
        <StatusCard
          label="Payment"
          value={overview.paymentStatus?.replace(/_/g, " ") ?? "Not submitted"}
          color={overview.paymentStatus === "approved" ? "emerald" : "yellow"}
        />
        <StatusCard
          label="Public Profile"
          value={overview.publicProfile ? "Live" : "Hidden"}
          color={overview.publicProfile ? "emerald" : "gray"}
        />
      </div>

      {/* Quick stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard icon={Trophy} label="Challenges Completed" value={overview.challengesCompleted} />
        <StatCard icon={Clock} label="Active Challenges" value={overview.activeChallenges} />
        <StatCard icon={Users} label="Members" value={overview.members} />
        <StatCard icon={Link2} label="Referral Visits" value={overview.referralVisits} />
      </div>

      {/* Quick actions */}
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">Quick Actions</h3>
        <div className="mt-4 flex flex-wrap gap-3">
          {overview.referralCode && (
            <CopyButton text={`https://zorbi.site/founding-schools?ref=${overview.referralCode}`} label="Copy Referral Link" />
          )}
          {overview.publicProfile && (
            <Link to={`/schools/${overview.slug}`}>
              <Button variant="outline" size="sm" className="cursor-pointer">
                <Globe className="mr-1.5 size-3.5" /> View Public Profile
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* What becomes available at launch */}
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">Available at Launch</h3>
        <div className="mt-4 space-y-2">
          {[
            "Student accounts and dashboards",
            "Teacher quiz and engagement tools",
            "Parent accounts",
            "AI tutor access",
            "Live competitions",
            "School analytics dashboard",
          ].map((feature) => (
            <div key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="size-1.5 rounded-full bg-[#6c3aef]/40" />
              {feature}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function ChallengesTab({ schoolId }: { schoolId: string }) {
  const challenges = useQuery(api.foundingSchools.partnerChallenges, { schoolId: schoolId as any });
  if (challenges === undefined) return <LoadingSpinner />;
  if (challenges === null) return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 text-center">
      <p className="text-sm text-muted-foreground">Could not load challenges.</p>
    </div>
  );

  if (challenges.length === 0) {
    return (
      <EmptyState
        icon={Trophy}
        title="No challenges yet"
        description="Challenge another founding school when both schools are approved."
        action={
          <Link to="/schools">
            <Button variant="outline" className="cursor-pointer">Browse Schools</Button>
          </Link>
        }
      />
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <div className="rounded-xl border border-[#6c3aef]/10 bg-[#6c3aef]/5 p-4 text-sm text-muted-foreground">
        Pre-launch challenge invitations are connection requests between schools.
        Scores and student participation begin when Zorbi launches in November 2026.
      </div>
      {challenges.map((c) => (
        <div key={c._id} className="rounded-2xl border border-border/80 bg-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-semibold">{c.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {c.isChallenger ? `vs ${c.opponentSchoolName}` : `from ${c.challengerSchoolName}`}
              </p>
            </div>
            <StatusBadge status={c.status} />
          </div>
          <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
            <span>{new Date(c.startAt).toLocaleDateString()} - {new Date(c.endAt).toLocaleDateString()}</span>
          </div>
        </div>
      ))}
    </motion.div>
  );
}

function ProfileTab({ schoolId, schoolSlug }: { schoolId: string; schoolSlug: string }) {
  const overview = useQuery(api.foundingSchools.partnerOverview, { schoolId: schoolId as any });
  const upsertProfile = useMutation(api.schoolNetwork.upsertSchoolProfile);
  const [desc, setDesc] = useState("");
  const [saving, setSaving] = useState(false);

  if (!overview) return <LoadingSpinner />;

  const handleSave = async () => {
    setSaving(true);
    try {
      await upsertProfile({ description: desc || undefined });
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">Public Profile</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {overview.publicProfile
            ? `Your profile is live at /schools/${schoolSlug}`
            : "Your profile is not yet public. It will become visible after Zorbi approves your application."}
        </p>
        {overview.publicProfile && (
          <Link to={`/schools/${schoolSlug}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#6c3aef] hover:underline">
            View your profile <ExternalLink className="size-3" />
          </Link>
        )}
      </div>

      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">Edit Description</h3>
        <Textarea
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Tell visitors about your school..."
          rows={4}
          className="mt-3"
        />
        <Button className="mt-4 cursor-pointer" onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>
    </motion.div>
  );
}

function ReferralsTab({ schoolId }: { schoolId: string }) {
  const referrals = useQuery(api.foundingSchools.partnerReferrals, { schoolId: schoolId as any });
  if (referrals === undefined) return <LoadingSpinner />;
  if (referrals === null) return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 text-center">
      <p className="text-sm text-muted-foreground">Could not load referral data.</p>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">Your Referral Link</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Share this link with other schools. When they apply and get approved, your school earns referral credit.
        </p>
        {referrals.referralUrl && (
          <div className="mt-4 flex items-center gap-2">
            <Input value={referrals.referralUrl} readOnly className="font-mono text-xs" />
            <CopyButton text={referrals.referralUrl} label="Copy" />
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Globe} label="Visits" value={referrals.visits} />
        <StatCard icon={Users} label="Applications" value={referrals.applications} />
        <StatCard icon={CheckCircle2} label="Qualified" value={referrals.qualified} />
      </div>

      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">Referral Benefits</h3>
        <div className="mt-3 space-y-2 text-sm text-muted-foreground">
          <p>Referral credit applies only after the referred school is verified and pays their reservation.</p>
          <p>Benefits include a referral achievement badge and featured profile consideration.</p>
        </div>
      </div>
    </motion.div>
  );
}

function BillingTab({ schoolId }: { schoolId: string }) {
  const overview = useQuery(api.foundingSchools.partnerOverview, { schoolId: schoolId as any });
  if (overview === undefined) return <LoadingSpinner />;
  if (overview === null) return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 text-center">
      <p className="text-sm text-muted-foreground">Could not load billing data.</p>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">Founding School Plan</h3>
        <div className="mt-4 space-y-3">
          <BillingRow label="Plan" value="Founding School" />
          <BillingRow label="Monthly Price" value="PKR 5,000" />
          <BillingRow label="Price Lock" value="12 months from launch" />
          <BillingRow label="Billing Start" value="November 2026" />
        </div>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">Reservation Payment</h3>
        <div className="mt-4 space-y-3">
          <BillingRow label="Status" value={overview.paymentStatus?.replace(/_/g, " ") ?? "Not submitted"} />
          {overview.paymentMethod && <BillingRow label="Method" value={overview.paymentMethod.replace(/_/g, " ")} />}
          {overview.paymentAmount && <BillingRow label="Amount" value={`PKR ${overview.paymentAmount.toLocaleString()}`} />}
          {overview.paymentTransactionId && <BillingRow label="Transaction" value={overview.paymentTransactionId} />}
          {overview.paymentDate && (
            <BillingRow label="Date" value={new Date(overview.paymentDate).toLocaleDateString()} />
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">What is Included</h3>
        <div className="mt-3 space-y-2 text-sm text-muted-foreground">
          <p>One school campus, student accounts, parent accounts, teacher accounts and administrator accounts.</p>
          <p>AI tutoring, quizzes, competitions and school analytics when Zorbi launches.</p>
          <p>AI usage, messaging and storage are subject to fair-use limits.</p>
        </div>
      </div>
    </motion.div>
  );
}

function SettingsTab({ schoolId }: { schoolId: string }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <h3 className="text-sm font-semibold">Support</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Questions about your founding school membership? Contact us.
        </p>
        <a href="mailto:support@zorbi.site" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#6c3aef] hover:underline">
          support@zorbi.site
          <ExternalLink className="size-3" />
        </a>
      </div>
    </motion.div>
  );
}

function StatusCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    emerald: "bg-emerald-500/10 text-emerald-600",
    yellow: "bg-yellow-500/10 text-yellow-600",
    gray: "bg-muted text-muted-foreground",
  };
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={`mt-2 text-sm font-semibold capitalize ${colors[color] ?? colors.gray}`}>
        {value}
      </p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5">
      <Icon className="size-4 text-muted-foreground" />
      <p className="mt-3 text-2xl font-bold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    sent: "bg-yellow-500/10 text-yellow-600",
    accepted: "bg-emerald-500/10 text-emerald-600",
    declined: "bg-red-500/10 text-red-600",
    scheduled: "bg-blue-500/10 text-blue-600",
    active: "bg-[#6c3aef]/10 text-[#6c3aef]",
    completed: "bg-emerald-500/10 text-emerald-600",
    cancelled: "bg-muted text-muted-foreground",
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${styles[status] ?? styles.sent}`}>
      {status}
    </span>
  );
}

function BillingRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium capitalize">{value}</span>
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="shrink-0 cursor-pointer"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        toast.success("Copied");
      }}
    >
      <Copy className="mr-1 size-3" /> {label}
    </Button>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center py-16">
      <div className="size-8 animate-spin rounded-full border-2 border-muted border-t-foreground" />
    </div>
  );
}

function EmptyState({ icon: Icon, title, description, action }: {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-16 text-center">
      <Icon className="size-8 text-muted-foreground" />
      <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
