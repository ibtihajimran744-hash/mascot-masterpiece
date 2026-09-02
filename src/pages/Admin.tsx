import { api } from "@/convex/_generated/api";
import { useAction, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CheckCircle2,
  Clock3,
  Eye,
  Loader2,
  Mail,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

type WaitlistStatusFilter = "all" | "pending" | "verified";

type WaitlistEntry = {
  _id: string;
  email: string;
  source: string | null;
  firstName: string | null;
  role: string | null;
  countryCode: string | null;
  city: string | null;
  educationLevel: string | null;
  classOrYear: string | null;
  ageRange: string | null;
  studyInterests: string[];
  primaryGoal: string | null;
  targetCountries: string[];
  biggestChallenge: string | null;
  childEducationLevel: string | null;
  subjectsTaught: string[];
  educationLevelsTaught: string[];
  institutionName: string | null;
  institutionWebsite: string | null;
  institutionRole: string | null;
  institutionType: string | null;
  studentCountRange: string | null;
  foundingSchoolInterest: string | null;
  foundingPartnerStatus: string;
  counsellingArea: string | null;
  partnershipInterest: string | null;
  referralSource: string | null;
  marketingConsent: boolean;
  verified: boolean;
  verificationStatus: string;
  verifiedAt: number | null;
  welcomeEmailStatus: string | null;
  welcomeEmailSentAt: number | null;
  createdAt: number;
  updatedAt: number | null;
  adminReviewedAt: number | null;
  adminReviewNote: string | null;
};

type RegisteredUser = {
  _id: string;
  name: string | null;
  email: string | null;
  role: string | null;
  onboardingRole: string | null;
  onboardingCompleted: boolean;
  createdAt: number;
};

export default function Admin() {
  const { user } = useAuth();
  const adminStatus = useQuery(api.competitions.isAdmin);
  const adminReady = adminStatus?.isAdmin === true;
  const list = useQuery(api.competitions.adminList, adminReady ? {} : "skip");
  const waitlistStats = useQuery(api.waitlist.adminStats, adminReady ? {} : "skip");
  const bootstrap = useMutation(api.competitions.bootstrapFirstAdmin);
  const pendingSchools = useQuery(
    api.schoolNetwork.listPendingSchools,
    adminReady ? {} : "skip",
  );
  const verifySchool = useMutation(api.schoolNetwork.verifySchool);
  const foundingApps = useQuery(
    api.foundingSchools.adminListApplications,
    adminReady ? {} : "skip",
  );
  const adminUpdateApp = useMutation(api.foundingSchools.adminUpdateApplication);
  const [waitlistStatus, setWaitlistStatus] = useState<WaitlistStatusFilter>("pending");
  const [waitlistSearch, setWaitlistSearch] = useState("");
  const [selectedWaitlist, setSelectedWaitlist] = useState<WaitlistEntry | null>(null);
  const [userSearch, setUserSearch] = useState("");
  const registeredUsers = useQuery(
    api.users.adminListUsers,
    adminReady ? { search: userSearch.trim() || undefined } : "skip",
  );
  const waitlistEntries = useQuery(
    api.waitlist.adminListWaitlist,
    adminReady
      ? {
          status: waitlistStatus === "all" ? undefined : waitlistStatus,
          search: waitlistSearch.trim() || undefined,
        }
      : "skip",
  );
  const verifyWaitlistEntry = useMutation(api.waitlist.adminVerifyWaitlistEntry);
  const retryWelcomeEmail = useAction(api.waitlist.adminRetryWelcomeEmail);
  const upsert = useMutation(api.competitions.adminUpsert);
  const remove = useMutation(api.competitions.adminDelete);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleBootstrap = async () => {
    const secret = window.prompt("Enter admin bootstrap secret:");
    if (!secret) return;
    try {
      await bootstrap({ secret });
      toast.success("You are now a Zorbi admin.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't claim admin.");
    }
  };

  // Not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight">Admin Portal</h1>
          <p className="mt-2 text-muted-foreground">Please sign in first.</p>
        </div>
      </div>
    );
  }

  // Gate: loading
  if (adminStatus === undefined) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // Gate: not an admin
  if (adminStatus && !adminStatus.isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md">
          <h1 className="mt-6 text-2xl font-bold tracking-tight">Zorbi Admin Portal</h1>
          {adminStatus.anyAdminExists ? (
            <>
              <p className="mt-3 text-muted-foreground">
                You don't have admin access — ask the team if you should.
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-muted-foreground">
                No admin exists yet. Bootstrap the first one.
              </p>
              <Button className="mt-4 cursor-pointer" onClick={handleBootstrap}>
                Claim admin access
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight">Zorbi Admin Portal</h1>
          <p className="text-sm text-muted-foreground">Welcome, {user.name ?? user.email}</p>
        </header>

        {/* Waitlist & Onboarding Stats */}
        {waitlistStats && (
          <section className="rounded-2xl border border-border/80 bg-card p-6">
            <h2 className="text-lg font-semibold tracking-tight">Waitlist &amp; Onboarding</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Total" value={waitlistStats.total} />
              <StatCard label="All Time" value={waitlistStats.totalAll} />
              <StatCard label="Pending" value={waitlistStats.pending} />
              <StatCard label="This Week" value={waitlistStats.thisWeek} />
            </div>
          </section>
        )}

        {/* Registered accounts */}
        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Registered accounts</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Authenticated accounts created through Zorbi. Credentials and OTP data are never shown here.
              </p>
            </div>
            {registeredUsers && (
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                {registeredUsers.length} shown
              </span>
            )}
          </div>

          <div className="relative mt-5 max-w-xl">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={userSearch}
              onChange={(event) => setUserSearch(event.target.value)}
              placeholder="Search registered accounts"
              className="pl-9"
            />
          </div>

          {registeredUsers === undefined ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="mr-2 size-5 animate-spin" />
              Loading accounts...
            </div>
          ) : registeredUsers.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
              No registered accounts found.
            </p>
          ) : (
            <div className="mt-5 divide-y divide-border/70 overflow-hidden rounded-xl border border-border/80">
              {registeredUsers.map((registeredUser: RegisteredUser) => (
                <div
                  key={registeredUser._id}
                  className="flex flex-col gap-2 bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {registeredUser.name || "Unnamed account"}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {registeredUser.email || "No email on profile"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {(registeredUser.onboardingRole || registeredUser.role) && (
                      <span className="rounded-full bg-muted px-2.5 py-1 font-medium capitalize">
                        {(registeredUser.onboardingRole || registeredUser.role || "").replace(/_/g, " ")}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-1 font-medium ${
                        registeredUser.onboardingCompleted
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-amber-500/10 text-amber-600"
                      }`}
                    >
                      {registeredUser.onboardingCompleted ? "Onboarding complete" : "Onboarding incomplete"}
                    </span>
                    <span>{new Date(registeredUser.createdAt).toLocaleDateString("en-PK")}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Waitlist review */}
        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Waitlist review</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
                Review submitted onboarding information, verify applicants, and send their confirmation email.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="size-4 text-emerald-500" />
              Verification is admin-only
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={waitlistSearch}
                onChange={(event) => setWaitlistSearch(event.target.value)}
                placeholder="Search name, email, role, city, or institution"
                className="pl-9"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto">
              {(["pending", "verified", "all"] as WaitlistStatusFilter[]).map((status) => (
                <Button
                  key={status}
                  type="button"
                  size="sm"
                  variant={waitlistStatus === status ? "default" : "outline"}
                  className="whitespace-nowrap capitalize"
                  onClick={() => setWaitlistStatus(status)}
                >
                  {status}
                </Button>
              ))}
            </div>
          </div>

          {waitlistEntries === undefined ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="mr-2 size-5 animate-spin" />
              Loading waitlist records...
            </div>
          ) : waitlistEntries.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-border px-6 py-12 text-center">
              <p className="text-sm font-medium">No waitlist records found</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try another search or switch the status filter.
              </p>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-border/70 overflow-hidden rounded-xl border border-border/80">
              {waitlistEntries.map((entry) => {
                const roleLabel = (entry.role ?? "unknown").replace("_", " ");
                const institutionApplicant =
                  entry.role === "school_admin" ||
                  entry.foundingSchoolInterest === "yes_contact";

                return (
                  <div
                    key={entry._id}
                    className="flex flex-col gap-4 bg-background p-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium tracking-tight">
                          {entry.firstName || "Unnamed applicant"}
                        </p>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                          {roleLabel}
                        </span>
                        {entry.foundingPartnerStatus === "approved" && (
                          <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[11px] font-semibold text-violet-600">
                            Founding partner
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-sm text-muted-foreground">{entry.email}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[entry.city, entry.institutionName, entry.primaryGoal]
                          .filter(Boolean)
                          .join(" · ") || "No additional summary provided"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          entry.verified
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-amber-500/10 text-amber-600"
                        }`}
                      >
                        {entry.verified ? "Verified" : "Pending"}
                      </span>
                      {entry.welcomeEmailStatus && (
                        <span className="rounded-full border border-border/80 px-2.5 py-1 text-xs text-muted-foreground">
                          Email: {entry.welcomeEmailStatus}
                        </span>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="cursor-pointer"
                        onClick={() => setSelectedWaitlist(entry as WaitlistEntry)}
                      >
                        <Eye className="mr-1.5 size-4" />
                        Details
                      </Button>

                      {!entry.verified ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            className="cursor-pointer"
                            onClick={async () => {
                              try {
                                await verifyWaitlistEntry({
                                  recordId: entry._id as any,
                                  foundingPartner: false,
                                });
                                toast.success(`Verified ${entry.email}`);
                              } catch (err) {
                                toast.error(
                                  err instanceof Error ? err.message : "Verification failed.",
                                );
                              }
                            }}
                          >
                            Verify
                          </Button>
                          {institutionApplicant && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              className="cursor-pointer"
                              onClick={async () => {
                                try {
                                  await verifyWaitlistEntry({
                                    recordId: entry._id as any,
                                    foundingPartner: true,
                                  });
                                  toast.success("Verified and approved as a founding partner.");
                                } catch (err) {
                                  toast.error(
                                    err instanceof Error ? err.message : "Approval failed.",
                                  );
                                }
                              }}
                            >
                              Verify + partner
                            </Button>
                          )}
                        </>
                      ) : (
                        <>
                          {institutionApplicant && entry.foundingPartnerStatus !== "approved" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              className="cursor-pointer"
                              onClick={async () => {
                                try {
                                  await verifyWaitlistEntry({
                                    recordId: entry._id as any,
                                    foundingPartner: true,
                                  });
                                  toast.success("Founding Partner approved and email queued.");
                                } catch (err) {
                                  toast.error(
                                    err instanceof Error ? err.message : "Approval failed.",
                                  );
                                }
                              }}
                            >
                              Approve partner
                            </Button>
                          )}
                          {entry.welcomeEmailStatus !== "sent" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="cursor-pointer"
                              onClick={async () => {
                                try {
                                  await retryWelcomeEmail({ recordId: entry._id as any });
                                  toast.success("Confirmation email sent.");
                                } catch (err) {
                                  toast.error(
                                    err instanceof Error ? err.message : "Email retry failed.",
                                  );
                                }
                              }}
                            >
                              <Mail className="mr-1.5 size-4" />
                              Retry email
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {selectedWaitlist && (
          <WaitlistDetails
            entry={selectedWaitlist}
            onClose={() => setSelectedWaitlist(null)}
          />
        )}

        {/* Founding School Applications */}
        {foundingApps && foundingApps.length > 0 && (
          <section className="rounded-2xl border border-[#6c3aef]/30 bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Founding School Applications</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Schools applying to become Founding Partners
                </p>
              </div>
              <span className="rounded-full bg-[#6c3aef]/10 px-3 py-1 text-xs font-semibold text-[#6c3aef]">
                {foundingApps.length} applications
              </span>
            </div>
            <div className="mt-4 grid gap-3">
              {foundingApps.map((app) => (
                <div key={app._id} className="rounded-xl border border-border/80 bg-background p-4">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold tracking-tight">{app.schoolName}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {app.institutionType} | {app.city}, {app.country}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {app.adminFullName} ({app.adminPosition}) - {app.officialEmail}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium capitalize">
                          {app.status.replace(/_/g, " ")}
                        </span>
                        {app.paymentStatus && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium capitalize">
                            Payment: {app.paymentStatus}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {app.status !== "approved" && app.status !== "rejected" && (
                        <>
                          <Button
                            size="sm"
                            className="cursor-pointer"
                            onClick={async () => {
                              try {
                                await adminUpdateApp({
                                  applicationId: app._id,
                                  status: "approved",
                                });
                                toast.success(`Approved ${app.schoolName}`);
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : "Failed.");
                              }
                            }}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="cursor-pointer"
                            onClick={async () => {
                              try {
                                await adminUpdateApp({
                                  applicationId: app._id,
                                  status: "rejected",
                                });
                                toast.success(`Rejected ${app.schoolName}`);
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : "Failed.");
                              }
                            }}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Pending School Verifications */}
        {pendingSchools && pendingSchools.length > 0 && (
          <section className="rounded-2xl border border-yellow-500/30 bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Pending School Verifications</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  School administrators who submitted their school for verification
                </p>
              </div>
              <span className="rounded-full bg-yellow-500/10 px-3 py-1 text-xs font-semibold text-yellow-600">
                {pendingSchools.length} pending
              </span>
            </div>
            <div className="mt-4 grid gap-3">
              {pendingSchools.map((ps) => (
                <div key={ps._id} className="flex items-center justify-between rounded-xl border border-border/80 bg-background p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold tracking-tight">{ps.schoolName}</p>
                    {ps.website && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{ps.website}</p>
                    )}
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Slug: {ps.slug}
                    </p>
                    {ps.submittedBy && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Submitted by {ps.submittedBy.name ?? ps.submittedBy.email ?? "Unknown"}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    className="shrink-0 cursor-pointer"
                    onClick={async () => {
                      try {
                        await verifySchool({ schoolId: ps._id });
                        toast.success(`Verified ${ps.schoolName}`);
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : "Verification failed.");
                      }
                    }}
                  >
                    Verify School
                  </Button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Competitions */}
        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <h2 className="text-lg font-semibold tracking-tight">Competitions</h2>
          {list === undefined ? (
            <p className="mt-4 text-muted-foreground">Loading...</p>
          ) : list.length === 0 ? (
            <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <Sparkles className="size-8 text-muted-foreground" />
              <h3 className="mt-5 text-lg font-semibold tracking-tight">No competitions yet</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                Create your first competition to get students engaged.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {list.map((c) => (
                <div key={c._id} className="flex items-center justify-between rounded-xl border border-border/80 bg-background p-4">
                  <div>
                    <p className="text-sm font-semibold">{c.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.subject} · {c.difficulty} · {c.participantCount} participants
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{c.status}</span>
                    <Button size="sm" variant="destructive" className="cursor-pointer" onClick={async () => {
                      if (window.confirm(`Delete "${c.title}"?`)) {
                        await remove({ competitionId: c._id });
                        toast.success("Deleted.");
                      }
                    }}>
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border/80 bg-background p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}

function WaitlistDetails({
  entry,
  onClose,
}: {
  entry: WaitlistEntry;
  onClose: () => void;
}) {
  const formatValue = (value: unknown): string => {
    if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : "—";
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "boolean") return value ? "Yes" : "No";
    return String(value);
  };

  const formatDate = (value: number | null | undefined): string => {
    if (!value) return "—";
    return new Date(value).toLocaleString("en-PK", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const fields: Array<[string, unknown]> = [
    ["Email", entry.email],
    ["Role", entry.role?.replace(/_/g, " ")],
    ["City", entry.city],
    ["Country", entry.countryCode],
    ["Education level", entry.educationLevel],
    ["Class or year", entry.classOrYear],
    ["Age range", entry.ageRange],
    ["Study interests", entry.studyInterests],
    ["Primary goal", entry.primaryGoal],
    ["Target countries", entry.targetCountries],
    ["Biggest challenge", entry.biggestChallenge],
    ["Institution", entry.institutionName],
    ["Institution role", entry.institutionRole],
    ["Institution type", entry.institutionType],
    ["Student count", entry.studentCountRange],
    ["Founding-school interest", entry.foundingSchoolInterest],
    ["Founding-partner status", entry.foundingPartnerStatus],
    ["Referral source", entry.referralSource],
    ["Marketing consent", entry.marketingConsent],
    ["Welcome email", entry.welcomeEmailStatus],
    ["Submitted", formatDate(entry.createdAt)],
    ["Verified", formatDate(entry.verifiedAt)],
  ];

  return (
    <section
      className="rounded-2xl border border-[#5b7fd4]/30 bg-card p-6 shadow-sm"
      role="dialog"
      aria-label={`Waitlist details for ${entry.firstName || entry.email}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5b7fd4]">
            Applicant details
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-tight">
            {entry.firstName || "Unnamed applicant"}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{entry.email}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="cursor-pointer"
          onClick={onClose}
          aria-label="Close applicant details"
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="mt-1 break-words text-sm font-medium capitalize">
              {formatValue(value)}
            </p>
          </div>
        ))}
      </div>

      {entry.institutionWebsite && (
        <a
          href={entry.institutionWebsite}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex text-sm font-medium text-[#4a6fd6] underline underline-offset-2"
        >
          Open institution website
        </a>
      )}

      {entry.adminReviewNote && (
        <p className="mt-5 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
          Admin note: {entry.adminReviewNote}
        </p>
      )}
    </section>
  );
}
