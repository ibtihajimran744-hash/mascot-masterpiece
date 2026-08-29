import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  FileText,
  GraduationCap,
  Inbox,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Rocket,
  School,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { COMPETITION_CATEGORIES } from "@/lib/competitions";
import { SUBJECTS } from "@/lib/onboarding";
import type { Doc } from "@/convex/_generated/dataModel";

type CompetitionRow = Doc<"competitions"> & {
  status: "draft" | "upcoming" | "live" | "completed" | "cancelled";
  participantCount: number;
  completedCount: number;
};

interface QuestionDraft {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface CompetitionDraft {
  title: string;
  description: string;
  subject: string;
  category: string;
  difficulty: "Easy" | "Medium" | "Hard";
  startAt: number;
  endAt: number;
  durationMin: number;
  status: "draft" | "upcoming" | "cancelled";
  xpReward: number;
  participantLimit: number;
  questions: QuestionDraft[];
}

const ALL_SUBJECTS = [...SUBJECTS, "General Knowledge"];

function emptyDraft(): CompetitionDraft {
  const start = Date.now() + 24 * 3_600_000;
  return {
    title: "",
    description: "",
    subject: "Mathematics",
    category: "Weekly Challenge",
    difficulty: "Medium",
    startAt: start,
    endAt: start + 24 * 3_600_000,
    durationMin: 10,
    status: "upcoming",
    xpReward: 100,
    participantLimit: 500,
    questions: [
      { question: "", options: ["", "", "", ""], correctIndex: 0, explanation: "" },
    ],
  };
}

function draftFromCompetition(c: Doc<"competitions">): CompetitionDraft {
  return {
    title: c.title,
    description: c.description,
    subject: c.subject,
    category: c.category,
    difficulty: c.difficulty,
    startAt: c.startAt,
    endAt: c.endAt,
    durationMin: c.durationMin,
    status: c.status === "cancelled" ? "cancelled" : c.status === "draft" ? "draft" : "upcoming",
    xpReward: c.xpReward,
    participantLimit: c.participantLimit,
    questions: c.questions.map((q) => ({
      question: q.question,
      options: [...q.options],
      correctIndex: q.correctIndex,
      explanation: q.explanation ?? "",
    })),
  };
}

function toLocalInput(ms: number): string {
  const d = new Date(ms);
  const offset = d.getTimezoneOffset() * 60_000;
  return new Date(ms - offset).toISOString().slice(0, 16);
}

function fromLocalInput(value: string): number {
  return new Date(value).getTime();
}

const statusChip: Record<CompetitionRow["status"], string> = {
  draft: "bg-muted text-muted-foreground",
  upcoming: "bg-[#7ea2ff]/10 text-[#5b7fd4]",
  live: "bg-emerald-500/10 text-emerald-600",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-red-500/10 text-red-600",
};

export default function Admin() {
  const { user } = useAuth();
  const adminStatus = useQuery(api.competitions.isAdmin);
  const list = useQuery(api.competitions.adminList);
  const waitlistStats = useQuery(api.waitlist.adminStats);
  const bootstrap = useMutation(api.competitions.bootstrapFirstAdmin);
  const seed = useMutation(api.competitions.seedCompetitions);
  const upsert = useMutation(api.competitions.adminUpsert);
  const remove = useMutation(api.competitions.adminDelete);
  const pendingSchools = useQuery(api.schoolNetwork.listPendingSchools);
  const verifySchool = useMutation(api.schoolNetwork.verifySchool);

  const [editing, setEditing] = useState<{ id?: string; draft: CompetitionDraft } | null>(null);
  const [participantsOf, setParticipantsOf] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleBootstrap = async () => {
    try {
      const secret = window.prompt("Enter admin bootstrap secret:");
      if (!secret) return;
      await bootstrap({ secret });
      toast.success("You are now a Zorbi admin.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't claim admin.");
    }
  };

  const handleSeed = async () => {
    setBusy(true);
    try {
      const res = await seed();
      toast.success(res.inserted > 0 ? "Demo competitions created." : res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't seed competitions.");
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!editing) return;
    const { id, draft } = editing;
    if (!draft.title.trim() || !draft.description.trim()) {
      toast.error("Give the competition a title and description.");
      return;
    }
    const validQuestions = draft.questions.filter((q) => q.question.trim() && q.options.filter((o) => o.trim()).length >= 2);
    if (validQuestions.length === 0) {
      toast.error("Add at least one complete question (with 2+ options).");
      return;
    }
    setBusy(true);
    try {
      await upsert({
        competitionId: id as Doc<"competitions">["_id"] | undefined,
        data: {
          title: draft.title.trim(),
          description: draft.description.trim(),
          subject: draft.subject,
          category: draft.category,
          difficulty: draft.difficulty,
          startAt: draft.startAt,
          endAt: draft.endAt,
          durationMin: draft.durationMin,
          status: draft.status,
          xpReward: draft.xpReward,
          participantLimit: draft.participantLimit,
          questions: draft.questions.map((q) => ({
            question: q.question.trim(),
            options: q.options.map((o) => o.trim()).filter(Boolean),
            correctIndex: Math.min(q.correctIndex, q.options.length - 1),
            explanation: q.explanation.trim() || undefined,
          })),
        },
      });
      toast.success(id ? "Competition updated." : "Competition created.");
      setEditing(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the competition.");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (row: CompetitionRow, status: "draft" | "upcoming" | "cancelled") => {
    const draft = draftFromCompetition(row as Doc<"competitions">);
    draft.status = status;
    try {
      await upsert({
        competitionId: row._id,
        data: {
          title: draft.title,
          description: draft.description,
          subject: draft.subject,
          category: draft.category,
          difficulty: draft.difficulty,
          startAt: draft.startAt,
          endAt: draft.endAt,
          durationMin: draft.durationMin,
          status,
          xpReward: draft.xpReward,
          participantLimit: draft.participantLimit,
          questions: draft.questions.map((q) => ({
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation || undefined,
          })),
        },
      });
      toast.success(
        status === "upcoming"
          ? "Competition published — students can now see and join it."
          : status === "draft"
            ? "Competition moved back to draft (hidden from students)."
            : "Competition cancelled.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't change the status.");
    }
  };

  const handleDelete = async (row: CompetitionRow) => {
    if (!window.confirm(`Delete "${row.title}" and all of its participations? This can't be undone.`)) {
      return;
    }
    try {
      await remove({ competitionId: row._id });
      toast.success("Competition deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete the competition.");
    }
  };

  const rows = list ?? [];

  /* ---------------- Gate: not an admin ---------------- */
  if (adminStatus && !adminStatus.isAdmin) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-muted">
          <ShieldAlert className="size-6 text-muted-foreground" />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">Zorbi Admin Portal</h1>
        {adminStatus.anyAdminExists ? (
          <>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              This area is for Zorbi team members only. Your account doesn't
              have admin access — ask the team if you should.
            </p>
            <Link to="/dashboard" className="mt-8">
              <Button variant="outline" className="cursor-pointer">
                Back to dashboard
              </Button>
            </Link>
          </>
        ) : (
          <>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              No Zorbi admins exist yet. As the first person here, you can claim
              the admin role and start creating competitions.
            </p>
            <Button className="mt-8 cursor-pointer" onClick={handleBootstrap}>
              <ShieldCheck className="mr-2 size-4" />
              Become the first Zorbi admin
            </Button>
          </>
        )}
      </main>
    );
  }

  if (adminStatus === undefined || list === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  /* ---------------- Admin view ---------------- */
  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-11 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
              <Trophy className="size-5 text-[#4a6fd6]" />
            </span>
            <div>
              <p className="eyebrow">Zorbi team · Admin</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight">
                Competition management
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Create, publish and manage competitions. Students only see
                published ones.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/admin/blog">
              <Button variant="outline" className="cursor-pointer">
                <FileText className="mr-1.5 size-4" />
                Blog editor
              </Button>
            </Link>
            <Link to="/admin/school-waitlist">
              <Button variant="outline" className="cursor-pointer">
                <School className="mr-1.5 size-4" />
                School Waitlist
              </Button>
            </Link>
            <Button
              variant="outline"
              className="cursor-pointer"
              onClick={handleSeed}
              disabled={busy || rows.length > 0}
              title={rows.length > 0 ? "Only available when there are no competitions" : "Insert a starter set of demo competitions"}
            >
              <Rocket className="mr-1.5 size-4" />
              Seed demos
            </Button>
            <Button
              className="cursor-pointer"
              onClick={() => setEditing({ draft: emptyDraft() })}
            >
              <Plus className="mr-1.5 size-4" />
              Create competition
            </Button>
            <Link to="/dashboard">
              <Button variant="ghost" className="cursor-pointer">
                <ArrowLeft className="mr-1.5 size-4" />
                Home
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border/80 bg-card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Total competitions
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight">{rows.length}</p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Live right now
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight">
              {rows.filter((r) => r.status === "live").length}
            </p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Total participants
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight">
              {rows.reduce((sum, r) => sum + r.participantCount, 0)}
            </p>
          </div>
        </div>

        {/* Waitlist & growth */}
        <section className="mt-12">
          <div>
            <p className="eyebrow">Website · Growth</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight">
              Waitlist &amp; Onboarding Analytics
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Everyone who joined while Zorbi is pre-launch — structured onboarding data and engagement metrics.
            </p>
          </div>

          {waitlistStats === undefined ? (
            <div className="mt-5 flex items-center justify-center rounded-2xl border border-border/80 bg-card py-10">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* Top stats */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-border/80 bg-card p-5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    <Mail className="size-3.5" /> Verified signups
                  </p>
                  <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight">{waitlistStats.total.toLocaleString()}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{waitlistStats.pending} pending · {waitlistStats.verificationRate}% verified</p>
                </div>
                <div className="rounded-2xl border border-border/80 bg-card p-5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    <CalendarDays className="size-3.5" /> This week / month
                  </p>
                  <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight">{waitlistStats.thisWeek.toLocaleString()} / {waitlistStats.thisMonth.toLocaleString()}</p>
                </div>
                <div className="rounded-2xl border border-border/80 bg-card p-5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    <GraduationCap className="size-3.5" /> School leads
                  </p>
                  <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight">{waitlistStats.schoolAdminCount}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{waitlistStats.foundingSchoolYes} interested in Founding School</p>
                </div>
                <div className="rounded-2xl border border-border/80 bg-card p-5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    <Users className="size-3.5" /> Welcome emails
                  </p>
                  <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight">{waitlistStats.welcomeEmailStats.sent}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{waitlistStats.welcomeEmailStats.pending} pending · {waitlistStats.welcomeEmailStats.failed} failed</p>
                </div>
              </div>

              {/* Role distribution */}
              {Object.keys(waitlistStats.roleCounts).length > 0 && (
                <div className="mt-5 rounded-2xl border border-border/80 bg-card p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Role distribution</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {Object.entries(waitlistStats.roleCounts)
                      .sort((a, b) => b[1] - a[1])
                      .map(([role, count]) => (
                        <span key={role} className="rounded-full border border-border/80 bg-muted/40 px-3 py-1 text-xs font-medium">
                          {role.replace(/_/g, " ")} <span className="ml-1 font-bold tabular-nums text-[#5b7fd4]">{count}</span>
                        </span>
                      ))}
                  </div>
                </div>
              )}



              {/* Country + Goals grid */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {Object.keys(waitlistStats.countryCounts).length > 0 && (
                  <div className="rounded-2xl border border-border/80 bg-card p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Top countries</p>
                    <div className="mt-3 space-y-1.5">
                      {Object.entries(waitlistStats.countryCounts)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 8)
                        .map(([code, count]) => (
                          <div key={code} className="flex items-center justify-between text-xs">
                            <span className="font-medium">{code}</span>
                            <span className="tabular-nums text-muted-foreground">{count}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
                {Object.keys(waitlistStats.goalCounts).length > 0 && (
                  <div className="rounded-2xl border border-border/80 bg-card p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Primary goals</p>
                    <div className="mt-3 space-y-1.5">
                      {Object.entries(waitlistStats.goalCounts)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 8)
                        .map(([goal, count]) => (
                          <div key={goal} className="flex items-center justify-between text-xs">
                            <span className="max-w-[200px] truncate font-medium">{goal}</span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">{count}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
                {Object.keys(waitlistStats.educationLevelCounts).length > 0 && (
                  <div className="rounded-2xl border border-border/80 bg-card p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Student education levels</p>
                    <div className="mt-3 space-y-1.5">
                      {Object.entries(waitlistStats.educationLevelCounts)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 8)
                        .map(([level, count]) => (
                          <div key={level} className="flex items-center justify-between text-xs">
                            <span className="max-w-[200px] truncate font-medium">{level}</span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">{count}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
                {Object.keys(waitlistStats.referralCounts).length > 0 && (
                  <div className="rounded-2xl border border-border/80 bg-card p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Referral sources</p>
                    <div className="mt-3 space-y-1.5">
                      {Object.entries(waitlistStats.referralCounts)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 8)
                        .map(([source, count]) => (
                          <div key={source} className="flex items-center justify-between text-xs">
                            <span className="font-medium">{source}</span>
                            <span className="tabular-nums text-muted-foreground">{count}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Recent signups table */}
              {waitlistStats.recent.length === 0 ? (
                <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
                  <Inbox className="size-7 text-muted-foreground" />
                  <p className="mt-4 text-sm font-semibold">No signups yet</p>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">The first waitlist email will appear here.</p>
                </div>
              ) : (
                <div className="mt-5 overflow-hidden rounded-2xl border border-border/80 bg-card">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left">
                      <thead>
                        <tr className="border-b border-border/70 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                          <th className="px-4 py-3 font-medium">Name</th>
                          <th className="px-4 py-3 font-medium">Email</th>
                          <th className="px-4 py-3 font-medium">Role</th>
                          <th className="px-4 py-3 font-medium">Country</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Joined</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {waitlistStats.recent.map((entry) => (
                          <tr key={entry.email + entry.createdAt} className="text-sm transition-colors hover:bg-muted/40">
                            <td className="px-4 py-2.5 font-semibold tracking-tight">{entry.firstName || '—'}</td>
                            <td className="px-4 py-2.5 text-xs tabular-nums">{entry.email}</td>
                            <td className="px-4 py-2.5">
                              {entry.role ? (
                                <span className="rounded-full border border-border/80 px-2 py-0.5 text-[11px] font-medium capitalize">
                                  {entry.role.replace(/_/g, ' ')}
                                </span>
                              ) : <span className="text-xs text-muted-foreground">—</span>}
                            </td>
                            <td className="px-4 py-2.5 text-xs font-medium tabular-nums">{entry.countryCode || '—'}</td>
                            <td className="px-4 py-2.5">
                              <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                entry.welcomeEmailStatus === 'sent' ? 'bg-emerald-500/10 text-emerald-600' :
                                entry.welcomeEmailStatus === 'failed' ? 'bg-red-500/10 text-red-600' :
                                'bg-muted text-muted-foreground'
                              }`}>                                    {entry.welcomeEmailStatus ?? (entry.verifiedAt ? 'verified' : 'pending')}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-xs tabular-nums text-muted-foreground">
                              {new Date(entry.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Pending School Verifications */}
        {pendingSchools && pendingSchools.length > 0 && (
          <section className="rounded-2xl border border-border/80 bg-card p-6">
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
                    <p className="text-sm font-semibold tracking-tight">{ps.pendingSchoolName}</p>
                    {ps.pendingSchoolWebsite && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{ps.pendingSchoolWebsite}</p>
                    )}
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Submitted by {ps.name ?? ps.email ?? "Unknown"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="shrink-0 cursor-pointer"
                    onClick={async () => {
                      try {
                        await verifySchool({ userId: ps._id });
                        toast.success(`Verified ${ps.pendingSchoolName}`);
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

        {/* List */}
        {rows.length === 0 ? (
          <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-20 text-center">
            <Sparkles className="size-8 text-muted-foreground" />
            <h2 className="mt-5 text-xl font-semibold tracking-tight">
              No competitions yet
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Create your first competition — or seed a starter set of demo
              competitions so the platform has something to play immediately.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button className="cursor-pointer" onClick={() => setEditing({ draft: emptyDraft() })}>
                <Plus className="mr-1.5 size-4" />
                Create competition
              </Button>
              <Button variant="outline" className="cursor-pointer" onClick={handleSeed} disabled={busy}>
                Seed demo competitions
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            {rows.map((row, index) => (
              <motion.div
                key={row._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04, duration: 0.4 }}
                className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold tracking-tight">
                      {row.title}
                    </h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusChip[row.status]}`}>
                      {row.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {row.subject} · {row.difficulty} · {row.category} · +{row.xpReward} XP
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="size-3" />
                      {new Date(row.startAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="size-3" />
                      {row.participantCount} joined · {row.completedCount} finished
                    </span>
                    <span className="flex items-center gap-1">
                      <Zap className="size-3" />
                      {row.questions.length} questions · {row.durationMin} min
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="cursor-pointer"
                    onClick={() => setParticipantsOf(row._id)}
                  >
                    <Users className="mr-1.5 size-3.5" />
                    Participants
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="cursor-pointer"
                    onClick={() => setEditing({ id: row._id, draft: draftFromCompetition(row as Doc<"competitions">) })}
                  >
                    <Pencil className="mr-1.5 size-3.5" />
                    Edit
                  </Button>
                  {row.status === "draft" || row.status === "cancelled" ? (
                    <Button size="sm" className="cursor-pointer" onClick={() => setStatus(row, "upcoming")}>
                      <Rocket className="mr-1.5 size-3.5" />
                      Publish
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() => setStatus(row, "draft")}
                    >
                      Unpublish
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="cursor-pointer text-red-600 hover:bg-red-500/10 hover:text-red-600"
                    onClick={() => handleDelete(row)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Editor dialog */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing?.id ? "Edit competition" : "Create competition"}
            </DialogTitle>
            <DialogDescription>
              Fill in the details below. Drafts are hidden from students —
              publish when it's ready.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <EditorForm
              draft={editing.draft}
              onChange={(draft) => setEditing({ id: editing.id, draft })}
            />
          )}
          <DialogFooter>
            <Button variant="outline" className="cursor-pointer" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button className="cursor-pointer" onClick={handleSave} disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Saving…
                </>
              ) : editing?.id ? (
                "Save changes"
              ) : (
                "Create competition"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Participants dialog */}
      <ParticipantsDialog
        competitionId={participantsOf}
        onClose={() => setParticipantsOf(null)}
      />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Editor form                                                         */
/* ------------------------------------------------------------------ */

function EditorForm({
  draft,
  onChange,
}: {
  draft: CompetitionDraft;
  onChange: (draft: CompetitionDraft) => void;
}) {
  const patch = (partial: Partial<CompetitionDraft>) => onChange({ ...draft, ...partial });

  const patchQuestion = (index: number, partial: Partial<QuestionDraft>) => {
    const questions = draft.questions.map((q, i) => (i === index ? { ...q, ...partial } : q));
    patch({ questions });
  };

  const removeQuestion = (index: number) => {
    patch({ questions: draft.questions.filter((_, i) => i !== index) });
  };

  const addQuestion = () => {
    patch({
      questions: [
        ...draft.questions,
        { question: "", options: ["", "", "", ""], correctIndex: 0, explanation: "" },
      ],
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium">Title</label>
          <Input
            value={draft.title}
            onChange={(e) => patch({ title: e.target.value })}
            placeholder="e.g. Mathematics Sprint"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium">Description</label>
          <Textarea
            value={draft.description}
            onChange={(e) => patch({ description: e.target.value })}
            placeholder="What is this competition about?"
            className="min-h-[80px] resize-y"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Subject</label>
          <Select value={draft.subject} onValueChange={(v) => patch({ subject: v })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALL_SUBJECTS.map((subject) => (
                <SelectItem key={subject} value={subject}>
                  {subject}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Category</label>
          <Select value={draft.category} onValueChange={(v) => patch({ category: v })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COMPETITION_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Difficulty</label>
          <Select
            value={draft.difficulty}
            onValueChange={(v) => patch({ difficulty: v as CompetitionDraft["difficulty"] })}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["Easy", "Medium", "Hard"] as const).map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Status</label>
          <Select
            value={draft.status}
            onValueChange={(v) => patch({ status: v as CompetitionDraft["status"] })}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="upcoming">Upcoming (published)</SelectItem>
              <SelectItem value="draft">Draft (hidden)</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Starts</label>
            <Input
              type="datetime-local"
              value={toLocalInput(draft.startAt)}
              onChange={(e) => patch({ startAt: fromLocalInput(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Ends</label>
            <Input
              type="datetime-local"
              value={toLocalInput(draft.endAt)}
              onChange={(e) => patch({ endAt: fromLocalInput(e.target.value) })}
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Duration (minutes)</label>
          <Input
            type="number"
            min={1}
            value={draft.durationMin}
            onChange={(e) => patch({ durationMin: Math.max(1, Number(e.target.value) || 1) })}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">XP reward</label>
          <Input
            type="number"
            min={0}
            value={draft.xpReward}
            onChange={(e) => patch({ xpReward: Math.max(0, Number(e.target.value) || 0) })}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Participant limit</label>
          <Input
            type="number"
            min={1}
            value={draft.participantLimit}
            onChange={(e) => patch({ participantLimit: Math.max(1, Number(e.target.value) || 1) })}
          />
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Questions ({draft.questions.length})</p>
          <Button variant="outline" size="sm" className="cursor-pointer" onClick={addQuestion}>
            <Plus className="mr-1.5 size-3.5" />
            Add question
          </Button>
        </div>
        {draft.questions.map((q, index) => (
          <div key={index} className="space-y-3 rounded-xl border border-border/80 bg-muted/20 p-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#5b7fd4]">Q{index + 1}</span>
              {draft.questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeQuestion(index)}
                  className="ml-auto cursor-pointer text-xs font-medium text-red-600 transition-opacity hover:opacity-70"
                >
                  Remove
                </button>
              )}
            </div>
            <Input
              value={q.question}
              onChange={(e) => patchQuestion(index, { question: e.target.value })}
              placeholder={`Question ${index + 1}`}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((option, optionIndex) => (
                <div key={optionIndex} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => patchQuestion(index, { correctIndex: optionIndex })}
                    title="Mark as the correct answer"
                    className={`flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border text-[11px] font-bold transition-colors ${
                      q.correctIndex === optionIndex
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-border/80 bg-background text-muted-foreground hover:border-foreground/30"
                    }`}
                  >
                    {String.fromCharCode(65 + optionIndex)}
                  </button>
                  <Input
                    value={option}
                    onChange={(e) => {
                      const options = [...q.options];
                      options[optionIndex] = e.target.value;
                      patchQuestion(index, { options });
                    }}
                    placeholder={`Option ${String.fromCharCode(65 + optionIndex)}`}
                    className="h-9"
                  />
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              The highlighted letter is the correct answer.
            </p>
            <Input
              value={q.explanation}
              onChange={(e) => patchQuestion(index, { explanation: e.target.value })}
              placeholder="Explanation shown after the competition (optional)"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Participants dialog                                                 */
/* ------------------------------------------------------------------ */

function ParticipantsDialog({
  competitionId,
  onClose,
}: {
  competitionId: string | null;
  onClose: () => void;
}) {
  const detail = useQuery(api.competitions.adminCompetitionDetail, {
    competitionId: competitionId as Doc<"competitions">["_id"],
  });
  const participants = detail?.participants ?? [];
  const competition = detail?.competition ?? null;

  return (
    <Dialog open={competitionId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Participants — {competition?.title ?? "…"}</DialogTitle>
          <DialogDescription>
            {participants.length} joined · rankings by score then time.
          </DialogDescription>
        </DialogHeader>
        {competitionId !== null && detail === undefined ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : participants.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
            <Users className="size-7 text-muted-foreground" />
            <p className="mt-4 text-sm font-semibold">No participants yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Students will appear here once they join.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border/80">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-border/70 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Rank</th>
                    <th className="px-4 py-3 font-medium">Student</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Score</th>
                    <th className="px-4 py-3 font-medium">Accuracy</th>
                    <th className="px-4 py-3 font-medium">Time</th>
                    <th className="px-4 py-3 font-medium">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {participants.map((p) => (
                    <tr key={p._id} className="text-sm transition-colors hover:bg-muted/40">
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        {p.rank ? `#${p.rank}` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold tracking-tight">{p.name}</p>
                        {p.email && (
                          <p className="text-xs text-muted-foreground">{p.email}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full border border-border/80 px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {p.score !== undefined ? `${p.score}/${p.totalQuestions}` : "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {p.accuracy !== undefined ? `${p.accuracy}%` : "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">
                        {p.timeTakenMs !== undefined
                          ? `${Math.round((p.timeTakenMs ?? 0) / 1000)}s`
                          : "—"}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-[#4a6fd6]">
                        {p.xpEarned !== undefined ? `+${p.xpEarned}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
