import { useMemo, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SchoolMonogram } from "@/components/SchoolMonogram";
import { toast } from "sonner";
import {
  ArrowRight,
  Award,
  BarChart3,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Plus,
  Send,
  Shield,
  Settings,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";

function formatDuration(ms: number) {
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  if (days > 0) return `${days}d ${hours}h`;
  const minutes = Math.floor((ms % 3600000) / 60000);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function SchoolAdmin() {
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");

  // Resolve schools via membership — no "first school" fallback
  const authorizedSchools = useQuery(api.schoolNetwork.myAuthorizedSchools);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);

  const mySchool = useMemo(() => {
    if (!authorizedSchools || authorizedSchools.length === 0) return null;
    // If a school is selected, use it; otherwise auto-select if only one
    if (selectedSchoolId) {
      return authorizedSchools.find((s) => s._id === selectedSchoolId) ?? null;
    }
    if (authorizedSchools.length === 1) return authorizedSchools[0];
    return null; // Multiple schools — show picker
  }, [authorizedSchools, selectedSchoolId]);

  const schoolId = mySchool?._id as any;

  const overview = useQuery(
    api.schoolNetwork.schoolOverview,
    schoolId ? { schoolId } : "skip",
  );

  const challenges = useQuery(
    api.schoolNetwork.listSchoolChallenges,
    schoolId ? { schoolId, tab: "active" } : "skip",
  );

  const invitations = useQuery(
    api.schoolNetwork.listSchoolChallenges,
    schoolId ? { schoolId, tab: "invitations" } : "skip",
  );

  const completed = useQuery(
    api.schoolNetwork.listSchoolChallenges,
    schoolId ? { schoolId, tab: "completed" } : "skip",
  );

  const referralStats = useQuery(
    api.schoolNetwork.getReferralStats,
    schoolId ? { schoolId } : "skip",
  );

  if (!user) {
    return (
      <PageShell>
        <div className="mx-auto max-w-6xl px-5 py-32 text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </PageShell>
    );
  }

  // No schools assigned yet — show a clear empty state instead of infinite loading
  if (authorizedSchools !== undefined && authorizedSchools.length === 0) {
    return (
      <PageShell>
        <div className="mx-auto max-w-6xl px-5 py-32 text-center">
          <h1 className="text-2xl font-bold tracking-tight">No School Assigned</h1>
          <p className="mt-3 max-w-md mx-auto text-sm leading-6 text-muted-foreground">
            Your account does not have a school assigned yet. A platform administrator needs to verify your school first.
          </p>
          <p className="mt-4 text-xs text-muted-foreground">
            If you believe this is an error, contact the Zorbi team.
          </p>
        </div>
      </PageShell>
    );
  }

  // Show school picker if multiple schools and none selected
  if (authorizedSchools && authorizedSchools.length > 1 && !mySchool) {
    return (
      <PageShell>
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight">Select a School</h1>
            <p className="mt-2 text-sm text-muted-foreground">You manage multiple schools. Choose one to continue.</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-3xl mx-auto">
              {authorizedSchools.map((school) => (
                <button
                  key={school._id}
                  type="button"
                  onClick={() => setSelectedSchoolId(school._id)}
                  className="rounded-2xl border border-border/80 bg-card p-6 text-left transition-all hover:border-foreground/20 cursor-pointer"
                >
                  <p className="font-semibold">{school.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{school.city ? `${school.city}, ` : ""}{school.country}</p>
                  {school.profileApprovalStatus && (
                    <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      school.profileApprovalStatus === "approved" ? "bg-emerald-500/10 text-emerald-600" :
                      school.profileApprovalStatus === "pending" ? "bg-amber-500/10 text-amber-600" :
                      "bg-red-500/10 text-red-600"
                    }`}>{school.profileApprovalStatus}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {/* School selector for multi-school admins */}
        {authorizedSchools && authorizedSchools.length > 1 && (
          <div className="mb-6 flex items-center gap-3">
            <label className="text-sm text-muted-foreground">School:</label>
            <select
              value={selectedSchoolId ?? ""}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
              className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm"
            >
              {authorizedSchools.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {mySchool?.name ?? "School Dashboard"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your school's Zorbi presence and challenges
            </p>
          </div>
          {mySchool && (
            <div className="flex items-center gap-2">
              {mySchool.profileApprovalStatus && (
                <a
                  href={`/schools/${mySchool.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline" size="sm" className="cursor-pointer">
                    <ExternalLink className="mr-1.5 size-3.5" />
                    View public profile
                  </Button>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="mt-8">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="challenges">Challenges</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="referrals">Referrals</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview" className="mt-6">
            {overview === undefined ? (
              <div className="py-12 text-center text-muted-foreground">Loading...</div>
            ) : overview ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <StatCard
                    label="Challenges Completed"
                    value={overview.challengesCompleted}
                    icon={<Trophy className="size-4 text-[#6c3aef]" />}
                  />
                  <StatCard
                    label="Wins"
                    value={overview.wins}
                    icon={<Trophy className="size-4 text-emerald-500" />}
                  />
                  <StatCard
                    label="Total Points"
                    value={overview.totalChallengePoints}
                    icon={<BarChart3 className="size-4 text-[#6c3aef]" />}
                  />
                  <StatCard
                    label="Participating Students"
                    value={overview.participatingStudents}
                    icon={<Users className="size-4 text-[#6c3aef]" />}
                  />
                </div>

                {/* Quick actions */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {overview.pendingInvitations > 0 && (
                    <ActionCard
                      title={`${overview.pendingInvitations} pending invitation${overview.pendingInvitations > 1 ? "s" : ""}`}
                      description="Review and respond to challenge invitations"
                      onClick={() => setTab("challenges")}
                      icon={<Send className="size-4" />}
                    />
                  )}
                  {overview.activeChallenge && (
                    <ActionCard
                      title="Active challenge"
                      description={overview.activeChallenge.title}
                      onClick={() => setTab("challenges")}
                      icon={<Swords className="size-4" />}
                    />
                  )}
                  <ActionCard
                    title={overview.publicProfileEnabled ? "Profile is public" : "Enable public profile"}
                    description={overview.publicProfileEnabled ? "Your profile is visible to other schools" : "Let other schools find and challenge you"}
                    onClick={() => setTab("profile")}
                    icon={<Globe className="size-4" />}
                  />
                </div>

                {/* Referral */}
                {referralStats?.code && (
                  <div className="rounded-2xl border border-border/80 bg-card p-6">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <Link2 className="size-4 text-[#6c3aef]" />
                      Your referral link
                    </h3>
                    <div className="mt-3 flex items-center gap-2">
                      <code className="flex-1 rounded-lg bg-muted px-3 py-2 text-sm">
                        https://zorbi.site/join-school?ref={referralStats.code}
                      </code>
                      <Button
                        variant="outline"
                        size="sm"
                        className="cursor-pointer"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            `https://zorbi.site/join-school?ref=${referralStats!.code}`,
                          );
                          toast.success("Referral link copied");
                        }}
                      >
                        <Copy className="size-3.5" />
                      </Button>
                    </div>
                    <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
                      <span>{referralStats.visits} visits</span>
                      <span>{referralStats.applications} applications</span>
                      <span>{referralStats.qualified} qualified</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <EmptyState
                title="No school profile found"
                description="You need a verified school profile to use the School Network. Contact the Zorbi team to get set up."
              />
            )}
          </TabsContent>

          {/* Challenges */}
          <TabsContent value="challenges" className="mt-6">
            <ChallengeSection
              active={challenges}
              invitations={invitations}
              completed={completed}
            />
          </TabsContent>

          {/* Profile */}
          <TabsContent value="profile" className="mt-6">
            {schoolId && <ProfileEditor schoolId={schoolId} />}
          </TabsContent>

          {/* Referrals */}
          <TabsContent value="referrals" className="mt-6">
            {referralStats && (
              <div className="rounded-2xl border border-border/80 bg-card p-7">
                <h3 className="font-semibold tracking-tight">Referral Program</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Share your referral link with other schools. When they join and
                  get verified, you earn rewards.
                </p>
                <div className="mt-6 grid grid-cols-3 gap-4">
                  <div className="rounded-xl bg-muted/50 p-4 text-center">
                    <p className="text-2xl font-bold">{referralStats.visits}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Link visits</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 p-4 text-center">
                    <p className="text-2xl font-bold">{referralStats.applications}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Applications</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 p-4 text-center">
                    <p className="text-2xl font-bold">{referralStats.qualified}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Qualified</p>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function ActionCard({
  title,
  description,
  onClick,
  icon,
}: {
  title: string;
  description: string;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-start gap-3 rounded-2xl border border-border/80 bg-card p-5 text-left transition-all hover:border-foreground/20"
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#6c3aef]/10 text-[#6c3aef]">
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
    </button>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-16 text-center">
      <Swords className="size-8 text-muted-foreground" />
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function ChallengeSection({
  active,
  invitations,
  completed,
}: {
  active: Array<Record<string, any>> | undefined;
  invitations: Array<Record<string, any>> | undefined;
  completed: Array<Record<string, any>> | undefined;
}) {
  const [subTab, setSubTab] = useState("active");

  const acceptChallenge = useMutation(api.schoolNetwork.acceptChallenge);
  const declineChallenge = useMutation(api.schoolNetwork.declineChallenge);

  const handleAccept = async (challengeId: string) => {
    try {
      await acceptChallenge({ challengeId: challengeId as any });
      toast.success("Challenge accepted!");
    } catch (e: any) {
      toast.error(e.message || "Failed to accept challenge");
    }
  };

  const handleDecline = async (challengeId: string) => {
    try {
      await declineChallenge({ challengeId: challengeId as any });
      toast.success("Challenge declined");
    } catch (e: any) {
      toast.error(e.message || "Failed to decline challenge");
    }
  };

  return (
    <div>
      <TabsList className="mb-4">
        <TabsTrigger value="active" onClick={() => setSubTab("active")}>
          Active ({active?.length ?? 0})
        </TabsTrigger>
        <TabsTrigger value="invitations" onClick={() => setSubTab("invitations")}>
          Invitations ({invitations?.length ?? 0})
        </TabsTrigger>
        <TabsTrigger value="completed" onClick={() => setSubTab("completed")}>
          Completed ({completed?.length ?? 0})
        </TabsTrigger>
      </TabsList>

      {subTab === "active" && (
        <div className="space-y-3">
          {active === undefined ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading...</p>
          ) : active.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No active challenges
            </p>
          ) : (
            active.map((c) => (
              <ChallengeCard
                key={c._id}
                challenge={c}
                actions={
                  c.status === "scheduled"
                    ? <span className="text-xs text-muted-foreground">Starts {new Date(c.startAt).toLocaleDateString()}</span>
                    : c.timeRemaining != null
                      ? <span className="text-xs font-medium text-[#6c3aef]">{formatDuration(c.timeRemaining)} remaining</span>
                      : null
                }
              />
            ))
          )}
        </div>
      )}

      {subTab === "invitations" && (
        <div className="space-y-3">
          {invitations === undefined ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading...</p>
          ) : invitations.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No pending invitations
            </p>
          ) : (
            invitations.map((c) => (
              <ChallengeCard
                key={c._id}
                challenge={c}
                actions={
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="cursor-pointer"
                      onClick={() => handleAccept(c._id)}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="cursor-pointer"
                      onClick={() => handleDecline(c._id)}
                    >
                      Decline
                    </Button>
                  </div>
                }
              />
            ))
          )}
        </div>
      )}

      {subTab === "completed" && (
        <div className="space-y-3">
          {completed === undefined ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading...</p>
          ) : completed.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No completed challenges yet
            </p>
          ) : (
            completed.map((c) => (
              <ChallengeCard
                key={c._id}
                challenge={c}
                actions={
                  <span className="text-xs font-medium text-muted-foreground">
                    {c.result === "draw" ? "Draw" : c.result?.replace("_", " ") ?? "Completed"}
                  </span>
                }
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ChallengeCard({
  challenge,
  actions,
}: {
  challenge: Record<string, any>;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border/80 bg-card p-5">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#6c3aef]/10">
        <Swords className="size-5 text-[#6c3aef]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{challenge.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {challenge.challengerSchoolName} vs {challenge.opponentSchoolName}
        </p>
        <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
          <span>{challenge.challengerScore} - {challenge.opponentScore}</span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
            challenge.status === "active" ? "bg-emerald-500/10 text-emerald-600" :
            challenge.status === "completed" ? "bg-muted text-muted-foreground" :
            "bg-[#6c3aef]/10 text-[#6c3aef]"
          }`}>
            {challenge.status}
          </span>
        </div>
      </div>
      {actions}
    </div>
  );
}

function ProfileEditor({ schoolId }: { schoolId: string }) {
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [slug, setSlug] = useState("");
  const [showActive, setShowActive] = useState(true);

  const upsertProfile = useMutation(api.schoolNetwork.upsertSchoolProfile);
  const updateSlug = useMutation(api.schoolNetwork.updateSchoolSlug);
  const setPublic = useMutation(api.schoolNetwork.setPublicProfile);
  const initProfile = useMutation(api.schoolNetwork.initializeNetworkProfile);

  const handleSave = async () => {
    try {
      await initProfile({ schoolId: schoolId as any });
      await upsertProfile({
        description: description || undefined,
        website: website || undefined,
        showActiveChallenges: showActive,
      });
      if (slug) {
        await updateSlug({ slug });
      }
      toast.success("Profile updated");
    } catch (e: any) {
      toast.error(e.message || "Failed to update profile");
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card p-7">
        <h3 className="font-semibold tracking-tight">School Profile</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Control what other schools and visitors see on your public profile.
        </p>

        <div className="mt-6 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="slug">Profile URL</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">zorbi.site/schools/</span>
              <Input
                id="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="your-school-slug"
                className="max-w-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell other schools about your institution..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="website">Website</Label>
            <Input
              id="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://yourschool.edu"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Show active challenges publicly</Label>
              <p className="text-xs text-muted-foreground">
                Display ongoing challenges on your public profile
              </p>
            </div>
            <Switch checked={showActive} onCheckedChange={setShowActive} />
          </div>
        </div>

        <div className="mt-6 flex gap-2">
          <Button onClick={handleSave} className="cursor-pointer">
            Save profile
          </Button>
          <Button
            variant="outline"
            className="cursor-pointer"
            onClick={() => setPublic({ enabled: true }).then(() => toast.success("Profile made public"))}
          >
            <Globe className="mr-1.5 size-3.5" />
            Make public
          </Button>
        </div>
      </div>
    </div>
  );
}
