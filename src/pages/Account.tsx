import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  MonitorSmartphone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { isAdminUser } from "@/lib/admin";
import {
  CLASS_OPTIONS,
  LEARNING_GOALS,
  MAX_PRIMARY_SUBJECTS,
  SUBJECTS,
  goalLabel,
} from "@/lib/onboarding";

type Tab = "profile" | "security";

function formatSessionDate(ts: number): string {
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function Account() {
  const { user, isLoading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const updateProfile = useMutation(api.auth.account.updateProfile);
  const changePassword = useMutation(api.auth.account.changePassword);
  const setPassword = useMutation(api.auth.account.setPassword);
  const revokeOtherSessions = useMutation(api.auth.account.revokeOtherSessions);
  const sessions = useQuery(api.auth.account.listSessions);
  const passwordStatus = useQuery(api.auth.account.passwordStatus);

  // Accounts created with an email sign-in code have no password until the
  // user sets one — default to "has password" while the query loads so the
  // change-password form doesn't flash before the status arrives.
  const hasPassword = passwordStatus?.hasPassword ?? true;

  const [tab, setTab] = useState<Tab>("profile");

  // Profile form
  const [name, setName] = useState("");
  const [className, setClassName] = useState<string | undefined>();
  const [subjects, setSubjects] = useState<string[]>([]);
  const [primarySubjects, setPrimarySubjects] = useState<string[]>([]);
  const [learningGoals, setLearningGoals] = useState<string[]>([]);
  const [primaryGoal, setPrimaryGoal] = useState<string | undefined>();
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [revoking, setRevoking] = useState(false);

  // Hydrate the profile form once the user loads.
  useEffect(() => {
    if (!user) return;
    setName(user.name ?? "");
    setClassName(user.className ?? undefined);
    setSubjects(user.subjects ?? []);
    setPrimarySubjects(user.primarySubjects ?? []);
    setLearningGoals(user.learningGoals ?? []);
    setPrimaryGoal(user.primaryGoal ?? undefined);
  }, [user]);

  const verified = !!user?.emailVerificationTime;

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      toast.error("Your name can't be empty.");
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        name: name.trim(),
        className,
        subjects,
        primarySubjects,
        learningGoals,
        primaryGoal,
      });
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save your profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleSubject = (subject: string) => {
    setSubjects((prev) => {
      const next = prev.includes(subject)
        ? prev.filter((s) => s !== subject)
        : [...prev, subject];
      setPrimarySubjects((ps) => ps.filter((s) => s !== subject));
      return next;
    });
  };

  const togglePrimary = (subject: string) => {
    setPrimarySubjects((prev) => {
      if (prev.includes(subject)) return prev.filter((s) => s !== subject);
      if (prev.length >= MAX_PRIMARY_SUBJECTS) {
        toast.error(`Pick up to ${MAX_PRIMARY_SUBJECTS} main subjects.`);
        return prev;
      }
      return [...prev, subject];
    });
  };

  const toggleGoal = (id: string) => {
    setLearningGoals((prev) => {
      const next = prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id];
      setPrimaryGoal((pg) =>
        pg && next.includes(pg) ? pg : next.length === 1 ? next[0] : pg,
      );
      return next;
    });
  };

  const handleSetPassword = async () => {
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords don't match.");
      return;
    }
    setSavingPassword(true);
    try {
      await setPassword({ newPassword });
      toast.success("Password set — you can now sign in with email + password.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't set your password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords don't match.");
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      toast.success("Password changed. Other devices were signed out.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't change your password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setRevoking(true);
    try {
      const result = await revokeOtherSessions();
      toast.success(
        result.revoked > 0
          ? `Signed out ${result.revoked} other device${result.revoked === 1 ? "" : "s"}.`
          : "No other sessions were active.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't sign out other devices.");
    } finally {
      setRevoking(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const otherSessions = useMemo(
    () => (sessions ?? []).filter((s) => !s.current),
    [sessions],
  );

  if (authLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
              <UserRound className="size-5 text-[#4a6fd6]" />
            </span>
            <div>
              <p className="eyebrow">Account settings</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {user.name ?? "Your"} account
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            {isAdminUser(user) && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4a6fd6] transition-opacity hover:opacity-70"
              >
                <ShieldCheck className="size-4" />
                Admin portal
              </Link>
            )}
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4a6fd6] transition-opacity hover:opacity-70"
            >
              <ChevronLeft className="size-4" />
              Dashboard
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/80 bg-muted/60 p-1">
          {(
            [
              { id: "profile", label: "Profile" },
              { id: "security", label: "Password & Security" },
            ] as { id: Tab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                tab === t.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "profile" ? (
          <motion.section
            key="profile"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="flex flex-col gap-6"
          >
            {/* Name */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <p className="text-sm font-semibold tracking-tight">Profile</p>
              <p className="mt-1 text-xs text-muted-foreground">
                These are the details Zorbi uses to personalize your learning.
              </p>
              <div className="mt-5 max-w-sm">
                <label className="text-xs font-medium text-muted-foreground">
                  Name
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 h-11"
                  placeholder="Your name"
                />
              </div>
            </div>

            {/* Class */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <p className="text-sm font-semibold tracking-tight">Class / level</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {CLASS_OPTIONS.map((option) => {
                  const value =
                    option === "Other"
                      ? "Other"
                      : option === "College / University"
                        ? "College / University"
                        : `Grade ${option.replace("th", "")}`;
                  const selected = className === value;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setClassName(selected ? undefined : value)}
                      aria-pressed={selected}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                        selected
                          ? "border-[#4a6fd6] bg-[#5b7fd4]/10 text-[#3d5cbf]"
                          : "border-border/80 bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subjects */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <p className="text-sm font-semibold tracking-tight">Subjects</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Everything you&apos;re studying this year.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SUBJECTS.map((subject) => {
                  const selected = subjects.includes(subject);
                  return (
                    <button
                      key={subject}
                      type="button"
                      onClick={() => toggleSubject(subject)}
                      aria-pressed={selected}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                        selected
                          ? "border-[#4a6fd6] bg-[#5b7fd4]/10 text-[#3d5cbf]"
                          : "border-border/80 bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                      }`}
                    >
                      {subject}
                    </button>
                  );
                })}
              </div>

              {subjects.length > 0 && (
                <div className="mt-6">
                  <p className="text-sm font-medium">
                    Main subjects{" "}
                    <span className="text-xs text-muted-foreground">
                      (up to {MAX_PRIMARY_SUBJECTS})
                    </span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {subjects.map((subject) => {
                      const selected = primarySubjects.includes(subject);
                      return (
                        <button
                          key={subject}
                          type="button"
                          onClick={() => togglePrimary(subject)}
                          aria-pressed={selected}
                          className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                            selected
                              ? "border-foreground bg-foreground text-background"
                              : "border-border/80 bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                          }`}
                        >
                          {subject}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Goals */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <p className="text-sm font-semibold tracking-tight">Learning goals</p>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {LEARNING_GOALS.map((goal) => {
                  const selected = learningGoals.includes(goal.id);
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => toggleGoal(goal.id)}
                      aria-pressed={selected}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                        selected
                          ? "border-[#4a6fd6] bg-[#5b7fd4]/5"
                          : "border-border/80 bg-background text-muted-foreground hover:border-foreground/25"
                      }`}
                    >
                      <span>{goal.emoji}</span>
                      <span className="flex-1">{goal.label}</span>
                      {primaryGoal === goal.id && (
                        <span className="rounded-full bg-[#4a6fd6] px-2 py-0.5 text-[10px] font-bold text-white">
                          Primary
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {learningGoals.length > 1 && (
                <div className="mt-5">
                  <p className="text-sm font-medium">Primary goal</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {learningGoals.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPrimaryGoal(id)}
                        aria-pressed={primaryGoal === id}
                        className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                          primaryGoal === id
                            ? "border-[#4a6fd6] bg-[#5b7fd4]/10 text-[#3d5cbf]"
                            : "border-border/80 bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                        }`}
                      >
                        {goalLabel(id)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                className="cursor-pointer"
                disabled={savingProfile}
                onClick={handleSaveProfile}
              >
                {savingProfile ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <Check className="mr-2 size-4" />
                )}
                Save changes
              </Button>
            </div>
          </motion.section>
        ) : (
          <motion.section
            key="security"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="flex flex-col gap-6"
          >
            {/* Email */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <div className="flex items-center gap-2.5">
                <Mail className="size-4 text-[#5b7fd4]" />
                <p className="text-sm font-semibold tracking-tight">Email</p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
                <span className="text-sm font-medium">{user.email}</span>
                {verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                    <ShieldCheck className="size-3" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600">
                    Not verified
                  </span>
                )}
              </div>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Your email is your login. You can sign in with a password or a
                one-time code sent to this address.
              </p>
            </div>

            {/* Password: set (no password yet) or change */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <div className="flex items-center gap-2.5">
                <KeyRound className="size-4 text-[#5b7fd4]" />
                <p className="text-sm font-semibold tracking-tight">
                  {hasPassword ? "Change password" : "Set a password"}
                </p>
              </div>
              {hasPassword ? (
                <>
                  <div className="mt-5 grid max-w-md gap-3">
                    <Input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      autoComplete="current-password"
                      disabled={savingPassword}
                    />
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (at least 8 characters)"
                      autoComplete="new-password"
                      disabled={savingPassword}
                    />
                    <Input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      autoComplete="new-password"
                      disabled={savingPassword}
                    />
                    <Button
                      className="w-fit cursor-pointer"
                      variant="outline"
                      disabled={
                        savingPassword || !currentPassword || !newPassword
                      }
                      onClick={handleChangePassword}
                    >
                      {savingPassword ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                      ) : (
                        <KeyRound className="mr-2 size-4" />
                      )}
                      Change password
                    </Button>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    You&apos;ll need your current password to confirm the change.
                    After it succeeds, every other device is signed out.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    This account was created with an email sign-in code, so it
                    has no password yet. Set one to sign in with email +
                    password from now on.
                  </p>
                  <div className="mt-5 grid max-w-md gap-3">
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (at least 8 characters)"
                      autoComplete="new-password"
                      disabled={savingPassword}
                    />
                    <Input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      autoComplete="new-password"
                      disabled={savingPassword}
                    />
                    <Button
                      className="w-fit cursor-pointer"
                      variant="outline"
                      disabled={savingPassword || !newPassword}
                      onClick={handleSetPassword}
                    >
                      {savingPassword ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                      ) : (
                        <KeyRound className="mr-2 size-4" />
                      )}
                      Set password
                    </Button>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    Your profile, XP and progress stay exactly as they are —
                    this just adds a password to your existing account.
                  </p>
                </>
              )}
            </div>

            {/* Sessions */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <div className="flex items-center gap-2.5">
                <MonitorSmartphone className="size-4 text-[#5b7fd4]" />
                <p className="text-sm font-semibold tracking-tight">
                  Active sessions
                </p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Devices you&apos;re signed in on. Using Zorbi on multiple devices
                is normal — this is just a way to review them.
              </p>

              {sessions === undefined ? (
                <div className="mt-4 flex items-center justify-center py-6">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              ) : sessions.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  No active sessions found.
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {sessions.map((session) => (
                    <li
                      key={session.sessionId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/30 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold tracking-tight">
                          {session.current ? "This device" : "Another device"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Signed in {formatSessionDate(session.createdAt)}
                        </p>
                      </div>
                      {session.current ? (
                        <span className="rounded-full bg-[#5b7fd4]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#4a6fd6]">
                          Current
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Active</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <Button
                variant="outline"
                className="mt-4 cursor-pointer"
                disabled={revoking || otherSessions.length === 0}
                onClick={handleRevokeOtherSessions}
              >
                {revoking ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <LogOut className="mr-2 size-4" />
                )}
                Sign out other sessions
              </Button>
            </div>

            {/* Sign out */}
            <div className="flex justify-between gap-3 rounded-2xl border border-border/80 bg-card p-6">
              <div>
                <p className="text-sm font-semibold tracking-tight">
                  Sign out on this device
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Your profile and progress stay saved — you can sign back in anytime.
                </p>
              </div>
              <Button
                variant="outline"
                className="shrink-0 cursor-pointer"
                onClick={handleSignOut}
              >
                <ArrowLeft className="mr-2 size-4" />
                Sign out
              </Button>
            </div>
          </motion.section>
        )}
      </div>
    </main>
  );
}
