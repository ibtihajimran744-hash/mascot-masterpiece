import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sparkles, Users, DollarSign } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function Admin() {
  const { user } = useAuth();
  const adminStatus = useQuery(api.competitions.isAdmin);
  const list = useQuery(api.competitions.adminList);
  const waitlistStats = useQuery(api.waitlist.adminStats);
  const bootstrap = useMutation(api.competitions.bootstrapFirstAdmin);
  const pendingSchools = useQuery(api.schoolNetwork.listPendingSchools);
  const verifySchool = useMutation(api.schoolNetwork.verifySchool);
  const foundingApps = useQuery(api.foundingSchools.adminListApplications, {});
  const adminUpdateApp = useMutation(api.foundingSchools.adminUpdateApplication);
  const campusApps = useQuery(api.campusPartners.adminListPartnerApplications);
  const campusApprove = useMutation(api.campusPartners.adminApprovePartner);
  const campusReject = useMutation(api.campusPartners.adminRejectPartner);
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

        {/* Campus Partner Applications */}
        <section className="rounded-2xl border border-border/80 bg-card p-6">
          <div className="flex items-center gap-2.5">
            <Users className="size-4 text-[#5b7fd4]" />
            <h2 className="text-lg font-semibold tracking-tight">Campus Partner Applications</h2>
          </div>
          {campusApps === undefined ? (
            <p className="mt-4 text-sm text-muted-foreground">Loading...</p>
          ) : campusApps.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No applications yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {campusApps.map((app) => (
                <div key={app._id} className="flex flex-col gap-3 rounded-xl border border-border/70 bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">{app.fullName}</p>
                    <p className="text-xs text-muted-foreground">
                      {app.userEmail} &middot; {app.currentRole} &middot; {app.country}
                    </p>
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      app.status === "approved" ? "bg-emerald-500/10 text-emerald-600" :
                      app.status === "rejected" ? "bg-red-500/10 text-red-600" :
                      "bg-amber-500/10 text-amber-600"
                    }`}>{app.status.replace(/_/g, " ")}</span>
                  </div>
                  {(app.status === "submitted" || app.status === "under_review") && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="cursor-pointer"
                        onClick={async () => {
                          try {
                            await campusApprove({ applicationId: app._id });
                            toast.success(`Approved ${app.fullName}`);
                          } catch (e: any) { toast.error(e.message); }
                        }}
                      >Approve</Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="cursor-pointer"
                        onClick={async () => {
                          try {
                            await campusReject({ applicationId: app._id, reason: "Not approved at this time." });
                            toast.success(`Rejected ${app.fullName}`);
                          } catch (e: any) { toast.error(e.message); }
                        }}
                      >Reject</Button>
                    </div>
                  )}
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
