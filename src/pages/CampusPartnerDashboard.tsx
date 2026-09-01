import { useState, useCallback } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  LayoutDashboard, Users, DollarSign, ArrowUpRight, BookOpen,
  Settings, Copy, ExternalLink, CheckCircle2, Clock, XCircle,
  Share2, TrendingUp,
} from "lucide-react";

type Tab = "overview" | "referrals" | "earnings" | "payouts" | "introductions" | "profile";

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "referrals", label: "Referrals", icon: Users },
  { id: "earnings", label: "Earnings", icon: DollarSign },
  { id: "payouts", label: "Payouts", icon: ArrowUpRight },
  { id: "introductions", label: "Introductions", icon: BookOpen },
  { id: "profile", label: "Profile", icon: Settings },
];

const STATUS_COLORS: Record<string, string> = {
  active: "bg-emerald-500/10 text-emerald-600",
  pending: "bg-amber-500/10 text-amber-600",
  cleared: "bg-blue-500/10 text-blue-600",
  paid: "bg-emerald-500/10 text-emerald-600",
  reversed: "bg-red-500/10 text-red-600",
  requested: "bg-blue-500/10 text-blue-600",
  under_review: "bg-amber-500/10 text-amber-600",
  approved: "bg-emerald-500/10 text-emerald-600",
  rejected: "bg-red-500/10 text-red-600",
  suspended: "bg-red-500/10 text-red-600",
};

export default function CampusPartnerDashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const [copied, setCopied] = useState(false);

  const overview = useQuery(api.campusPartners.partnerOverview);
  const attributions = useQuery(api.campusPartners.partnerAttributions);
  const commissions = useQuery(api.campusPartners.partnerCommissions);
  const payouts = useQuery(api.campusPartners.partnerPayouts);
  const introductions = useQuery(api.campusPartners.partnerIntroductions);
  const profile = useQuery(api.campusPartners.myPartnerProfile);

  const requestPayout = useMutation(api.campusPartners.requestPayout);
  const submitIntro = useMutation(api.campusPartners.submitSchoolIntroduction);

  const [introForm, setIntroForm] = useState({
    schoolName: "", city: "", country: "", website: "",
    contactName: "", contactRole: "", contactEmail: "",
    relationship: "", notes: "",
  });
  const [introSubmitting, setIntroSubmitting] = useState(false);
  const [introSuccess, setIntroSuccess] = useState(false);

  const copyCode = useCallback(async () => {
    if (!overview?.referralLink) return;
    try {
      await navigator.clipboard.writeText(overview.referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may not be available
    }
  }, [overview?.referralLink]);

  const shareLink = useCallback(async () => {
    if (!overview?.referralLink) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Zorbi Campus Partner", url: overview.referralLink });
      } catch { /* cancelled */ }
    } else {
      copyCode();
    }
  }, [overview?.referralLink, copyCode]);

  const handleRequestPayout = async () => {
    try {
      await requestPayout();
    } catch { /* error shown by Convex */ }
  };

  const handleIntroSubmit = async () => {
    if (!introForm.schoolName.trim()) return;
    setIntroSubmitting(true);
    try {
      await submitIntro({
        schoolName: introForm.schoolName,
        city: introForm.city || undefined,
        country: introForm.country || undefined,
        website: introForm.website || undefined,
        contactName: introForm.contactName || undefined,
        contactRole: introForm.contactRole || undefined,
        contactEmail: introForm.contactEmail || undefined,
        relationship: introForm.relationship || undefined,
        notes: introForm.notes || undefined,
      });
      setIntroSuccess(true);
      setIntroForm({ schoolName: "", city: "", country: "", website: "", contactName: "", contactRole: "", contactEmail: "", relationship: "", notes: "" });
      setTimeout(() => setIntroSuccess(false), 3000);
    } catch { /* error shown by Convex */ }
    finally { setIntroSubmitting(false); }
  };

  // Loading / not approved states
  if (overview === undefined) {
    return (
      <main className="min-h-screen bg-background">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-sm text-muted-foreground">Loading partner dashboard...</div>
        </div>
      </main>
    );
  }

  if (overview === null || !profile) {
    return (
      <main className="min-h-screen bg-background">
        <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
          <XCircle className="mb-6 size-16 text-muted-foreground" />
          <h1 className="text-2xl font-bold tracking-tight">Partner access required</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            You need to be an approved Campus Partner to access this dashboard.
          </p>
          <Link to="/campus-partners" className="mt-6">
            <Button variant="outline">View Campus Partner Program</Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/60 bg-card">
        <div className="mx-auto max-w-6xl px-6 py-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight">Campus Partner Dashboard</h1>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Partner code: <span className="font-mono font-semibold text-foreground">{overview.partnerCode}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={copyCode}>
                <Copy className="size-3.5" />
                {copied ? "Copied" : "Copy link"}
              </Button>
              <Button size="sm" variant="outline" onClick={shareLink}>
                <Share2 className="size-3.5" />
                Share
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6 py-6">
        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-border/60 pb-px">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors ${
                tab === t.id
                  ? "border-b-2 border-[#5b7fd4] text-[#5b7fd4]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <t.icon className="size-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === "overview" && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Link clicks" value={overview.linkClicks} />
              <StatCard label="Referred schools" value={overview.totalAttributions} />
              <StatCard label="Cleared commission" value={`PKR ${overview.clearedCommission.toLocaleString()}`} />
              <StatCard label="Paid commission" value={`PKR ${overview.paidCommission.toLocaleString()}`} />
            </div>

            <div className="rounded-xl border border-border/80 bg-card p-5">
              <h3 className="text-sm font-semibold">Your referral link</h3>
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
                <code className="flex-1 truncate text-xs text-muted-foreground">{overview.referralLink}</code>
                <button onClick={copyCode} className="shrink-0 text-xs font-medium text-[#5b7fd4] hover:underline">
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Share this link with school administrators. When they apply through this link and their school becomes verified and pays, you earn commission.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border/80 bg-card p-5">
                <h3 className="text-sm font-semibold">Quick actions</h3>
                <div className="mt-3 space-y-2">
                  <Button size="sm" variant="outline" className="w-full justify-start" onClick={() => setTab("introductions")}>
                    <BookOpen className="size-3.5" />
                    Submit a school introduction
                  </Button>
                  <Button size="sm" variant="outline" className="w-full justify-start" onClick={() => setTab("profile")}>
                    <Settings className="size-3.5" />
                    Configure payout account
                  </Button>
                  <a href="https://zorbi.site/founding-schools" target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="w-full justify-start">
                      <ExternalLink className="size-3.5" />
                      View founding schools page
                    </Button>
                  </a>
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-card p-5">
                <h3 className="text-sm font-semibold">Next payout</h3>
                {overview.nextPayout ? (
                  <div className="mt-3">
                    <p className="text-2xl font-bold">PKR {overview.nextPayout.amount.toLocaleString()}</p>
                    <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[overview.nextPayout.status] ?? "bg-muted text-muted-foreground"}`}>
                      {overview.nextPayout.status.replace(/_/g, " ")}
                    </span>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    No pending payout. Cleared commission: PKR {overview.clearedCommission.toLocaleString()}
                  </p>
                )}
                {overview.clearedCommission >= 3000 && !overview.nextPayout && (
                  <Button size="sm" className="mt-3" onClick={handleRequestPayout}>
                    Request payout
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Referrals Tab */}
        {tab === "referrals" && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold">Referral attributions</h3>
            {!attributions ? (
              <p className="mt-3 text-sm text-muted-foreground">Loading...</p>
            ) : attributions.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-border px-6 py-12 text-center">
                <Users className="mx-auto size-8 text-muted-foreground" />
                <p className="mt-3 text-sm font-medium">No referrals yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Share your referral link with school administrators to start.</p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {attributions.map((attr) => (
                  <div key={attr._id} className="flex items-center justify-between rounded-xl border border-border/80 bg-card px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">{attr.schoolName}</p>
                      <p className="text-xs text-muted-foreground">Applied {new Date(attr.lockedAt).toLocaleDateString()}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[attr.status] ?? "bg-muted text-muted-foreground"}`}>
                      {attr.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Earnings Tab */}
        {tab === "earnings" && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold">Commission ledger</h3>
            {!commissions ? (
              <p className="mt-3 text-sm text-muted-foreground">Loading...</p>
            ) : commissions.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-border px-6 py-12 text-center">
                <DollarSign className="mx-auto size-8 text-muted-foreground" />
                <p className="mt-3 text-sm font-medium">No commission entries yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Commission is created when a referred school makes a verified payment.</p>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {commissions.map((c) => (
                  <div key={c._id} className="flex items-center justify-between rounded-lg border border-border/80 bg-card px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{c.schoolName}</p>
                      <p className="text-xs text-muted-foreground">
                        Month {c.subscriptionMonth}/12 &middot; PKR {c.netAmount.toLocaleString()} &times; {(c.commissionRate * 100).toFixed(0)}%
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold">PKR {c.commissionAmount.toLocaleString()}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[c.status] ?? "bg-muted text-muted-foreground"}`}>
                        {c.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Payouts Tab */}
        {tab === "payouts" && (
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Payout history</h3>
              {overview.clearedCommission >= 3000 && (
                <Button size="sm" onClick={handleRequestPayout}>Request payout</Button>
              )}
            </div>
            {overview.clearedCommission < 3000 && (
              <p className="mt-2 text-xs text-muted-foreground">
                Minimum payout: PKR 3,000. Current cleared balance: PKR {overview.clearedCommission.toLocaleString()}
              </p>
            )}
            {!payouts ? (
              <p className="mt-3 text-sm text-muted-foreground">Loading...</p>
            ) : payouts.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-border px-6 py-12 text-center">
                <ArrowUpRight className="mx-auto size-8 text-muted-foreground" />
                <p className="mt-3 text-sm font-medium">No payouts yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Request a payout once your cleared balance reaches PKR 3,000.</p>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {payouts.map((p) => (
                  <div key={p._id} className="flex items-center justify-between rounded-lg border border-border/80 bg-card px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">PKR {p.amount.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.method.replace(/_/g, " ")} &middot; {new Date(p.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[p.status] ?? "bg-muted text-muted-foreground"}`}>
                      {p.status.replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Introductions Tab */}
        {tab === "introductions" && (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-border/80 bg-card p-5">
              <h3 className="text-sm font-semibold">Submit a school introduction</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Introduce a school to Zorbi. This does not create commission — the school must apply independently.
              </p>
              <div className="mt-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">School name *</label>
                    <Input value={introForm.schoolName} onChange={(e) => setIntroForm({ ...introForm, schoolName: e.target.value })} placeholder="School name" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Website</label>
                    <Input value={introForm.website} onChange={(e) => setIntroForm({ ...introForm, website: e.target.value })} placeholder="Optional" />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">City</label>
                    <Input value={introForm.city} onChange={(e) => setIntroForm({ ...introForm, city: e.target.value })} placeholder="Optional" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Country</label>
                    <Input value={introForm.country} onChange={(e) => setIntroForm({ ...introForm, country: e.target.value })} placeholder="Optional" />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Contact name</label>
                    <Input value={introForm.contactName} onChange={(e) => setIntroForm({ ...introForm, contactName: e.target.value })} placeholder="Only if you have permission" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Relationship</label>
                    <Input value={introForm.relationship} onChange={(e) => setIntroForm({ ...introForm, relationship: e.target.value })} placeholder="e.g. Student, Alumni" />
                  </div>
                </div>
                <textarea
                  className="w-full rounded-lg border border-border/80 bg-background px-3 py-2 text-sm outline-none focus:border-[#5b7fd4] min-h-[60px]"
                  value={introForm.notes}
                  onChange={(e) => setIntroForm({ ...introForm, notes: e.target.value })}
                  placeholder="Additional notes (optional)"
                />
                <div className="flex items-center gap-3">
                  <Button size="sm" disabled={!introForm.schoolName.trim() || introSubmitting} onClick={handleIntroSubmit}>
                    {introSubmitting ? "Submitting..." : "Submit introduction"}
                  </Button>
                  {introSuccess && <span className="text-xs text-emerald-600 font-medium">Submitted</span>}
                </div>
              </div>
            </div>

            {introductions && introductions.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold">Your introductions</h3>
                <div className="mt-3 space-y-2">
                  {introductions.map((intro) => (
                    <div key={intro._id} className="flex items-center justify-between rounded-lg border border-border/80 bg-card px-4 py-3">
                      <div>
                        <p className="text-sm font-medium">{intro.schoolName}</p>
                        <p className="text-xs text-muted-foreground">{new Date(intro.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{intro.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Profile Tab */}
        {tab === "profile" && profile && (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-border/80 bg-card p-5">
              <h3 className="text-sm font-semibold">Partner information</h3>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Partner code</span><span className="font-mono font-medium">{profile.partnerCode}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="font-medium capitalize">{profile.status}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Joined</span><span className="font-medium">{new Date(profile.createdAt).toLocaleDateString()}</span></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border/80 bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold tracking-tight">{value}</p>
    </div>
  );
}
