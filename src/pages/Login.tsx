import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { ZorbiMascot } from "@/components/customer/ZorbiMascot";
import { ADMIN_EMAIL } from "@/lib/admin";
import { setDemoCustomer } from "@/hooks/use-demo-auth";
import { api } from "@/convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserRound,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";

/** Demo customer credential — shown on the login card for anyone to try. */
const CUSTOMER_USERNAME = "Student";
const CUSTOMER_PASSWORD = "Student123!";

type Role = "admin" | "customer";
type Stage = "credentials" | "otp";

function Login() {
  const { signIn } = useAuthActions();
  const navigate = useNavigate();

  const [role, setRole] = useState<Role | null>(null);
  const [stage, setStage] = useState<Stage>("credentials");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Admin: once the emailed code verifies, Convex Auth has a real session —
  // go straight to the admin portal.
  useEffect(() => {
    if (role === "admin" && stage === "otp" && code.length === 6) {
      // no-op; verification happens on submit
    }
  }, [role, stage, code]);

  const pickRole = (next: Role) => {
    setRole(next);
    setStage("credentials");
    setUsername("");
    setPassword("");
    setCode("");
    setError(null);
  };

  const goBack = () => {
    setRole(null);
    setError(null);
  };

  /* ---------------- Admin: username + password ---------------- */

  const handleAdminSendOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn("email-otp", { email: ADMIN_EMAIL });
      setStage("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send verification code.");
    } finally {
      setBusy(false);
    }
  };

  const handleAdminOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn("email-otp", { email: ADMIN_EMAIL, code });
      navigate("/admin");
    } catch (err) {
      const message = err instanceof Error ? err.message : "That code didn't work.";
      if (/invalid code|verification code/i.test(message)) {
        setError("That code didn't work. Double-check it and try again, or request a new one.");
      } else {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  const features = useQuery(api.config.features);
  const emailReady = features?.emailProvider ?? false;

  const resendAdminCode = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn("email-otp", { email: ADMIN_EMAIL });
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't resend the code.");
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- Customer: demo credentials ---------------- */

  const handleCustomer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const okUsername =
      username.trim().toLowerCase() === CUSTOMER_USERNAME.toLowerCase();
    const okPassword = password === CUSTOMER_PASSWORD;
    if (!okUsername || !okPassword) {
      setError("Incorrect demo username or password — see the demo access box.");
      return;
    }
    setDemoCustomer({
      username: username.trim(),
      name: "Fahad",
      loginAt: Date.now(),
    });
    navigate("/app");
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Brand panel */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#f8faff] via-[#f1f5fd] to-[#eef2fc] px-8 py-10 lg:w-[42%] lg:px-14">
        <div className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full bg-indigo-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 size-96 rounded-full bg-violet-200/40 blur-3xl" />

        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-2">
            <ZorbiMascot size={44} glow={false} />
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Zorbi <span className="text-brand-gradient font-extrabold">AI</span>
            </span>
          </Link>
        </div>

        <div className="relative my-10 flex flex-col items-center text-center lg:my-0 lg:items-start lg:text-left">
          <ZorbiMascot size={150} float />
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">
            Welcome back.
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">
            Sign in as a <strong className="text-slate-700">student</strong> to jump
            into your learning studio — or as the{" "}
            <strong className="text-slate-700">admin</strong> to manage Zorbi's
            competitions and blog.
          </p>

          {/* Demo access */}
          <div className="mt-8 w-full max-w-sm rounded-3xl border border-white/80 bg-white/70 p-5 text-left shadow-[0_16px_40px_-24px_rgba(52,80,160,0.35)] backdrop-blur-xl">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
              <KeyRound className="size-3.5" />
              Demo access
            </p>
            <div className="mt-3 space-y-2.5 text-[13px]">
              <div className="rounded-2xl bg-white/80 px-3.5 py-2.5 ring-1 ring-slate-200/70">
                <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <GraduationCap className="size-3.5 text-indigo-500" />
                  Student
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {CUSTOMER_USERNAME} · {CUSTOMER_PASSWORD}
                </p>
              </div>
              <div className="rounded-2xl bg-white/80 px-3.5 py-2.5 ring-1 ring-slate-200/70">
                <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <ShieldCheck className="size-3.5 text-violet-500" />
                  Admin
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Email OTP verification
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-400">
          © 2026 Zorbi AI — Learn smarter, together.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center px-4 py-10 lg:px-10">
        <div className="w-full max-w-[420px]">
          {role === null ? (
            /* ---------------- Role chooser ---------------- */
            <div>
              <p className="eyebrow">Zorbi AI · Sign in</p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                Who's signing in?
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Choose the experience you want to open.
              </p>
              <div className="mt-7 grid gap-3">
                <button
                  type="button"
                  onClick={() => pickRole("customer")}
                  className="group flex items-center gap-4 rounded-3xl border border-border/80 bg-card p-5 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[0_16px_36px_-20px_rgba(99,102,241,0.5)]"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition-transform group-hover:scale-105">
                    <GraduationCap className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-slate-900">Customer</span>
                    <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                      The student experience — dashboard, AI tutor, materials,
                      quizzes, progress, rewards &amp; study groups.
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-indigo-500" />
                </button>

                <button
                  type="button"
                  onClick={() => pickRole("admin")}
                  className="group flex items-center gap-4 rounded-3xl border border-border/80 bg-card p-5 text-left transition-all hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-[0_16px_36px_-20px_rgba(139,92,246,0.5)]"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 transition-transform group-hover:scale-105">
                    <ShieldCheck className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-slate-900">Admin</span>
                    <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                      Zorbi team portal — competitions, participants, the blog
                      editor &amp; platform management.
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-violet-500" />
                </button>
              </div>

              <Link
                to="/"
                className="mt-8 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-600"
              >
                <ArrowLeft className="size-3.5" />
                Back to the Zorbi website
              </Link>
            </div>
          ) : (
            /* ---------------- Credentials / OTP ---------------- */
            <div>
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-600"
              >
                <ArrowLeft className="size-3.5" />
                Choose a different role
              </button>

              <div className="mt-6">
                <p className="eyebrow">
                  {role === "admin" ? "Zorbi team · Admin" : "Zorbi AI · Student"}
                </p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  {role === "admin"
                    ? stage === "otp"
                      ? "Enter your security code"
                      : "Admin sign in"
                    : "Student sign in"}
                </h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  {role === "admin"
                    ? stage === "otp"
                      ? `We've emailed a 6-digit code to ${ADMIN_EMAIL}.`
                      : "Use the admin username and password to continue."
                    : "This demo student login uses the credentials in the demo access box."}
                </p>
              </div>

              <Card className="mt-6 w-full border shadow-md">
                <CardHeader className="text-center">
                  <div className="flex justify-center">
                    <ZorbiMascot size={56} glow={false} />
                  </div>
                  {role === "admin" && stage === "otp" ? (
                    <>
                      <CardTitle className="text-lg">Check your email</CardTitle>
                      <CardDescription>
                        A sign-in code was sent to {ADMIN_EMAIL}
                      </CardDescription>
                    </>
                  ) : (
                    <>
                      <CardTitle className="text-lg">
                        {role === "admin" ? "Admin access" : "Student access"}
                      </CardTitle>
                      <CardDescription>
                        {role === "admin"
                          ? "Protected by a password and a one-time email code."
                          : "A shared demo account — no signup needed."}
                      </CardDescription>
                    </>
                  )}
                </CardHeader>              {role === "admin" && stage === "otp" ? (
                <form onSubmit={handleAdminOtp}>
                    <CardContent className="space-y-3">
                      <div className="flex justify-center">
                        <InputOTP value={code} onChange={setCode} maxLength={6} disabled={busy}>
                          <InputOTPGroup>
                            {Array.from({ length: 6 }).map((_, index) => (
                              <InputOTPSlot key={index} index={index} />
                            ))}
                          </InputOTPGroup>
                        </InputOTP>
                      </div>
                      {error && <p className="text-center text-sm text-red-500">{error}</p>}
                      <Button
                        type="submit"
                        className="w-full cursor-pointer"
                        disabled={busy || code.length !== 6}
                      >
                        {busy ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Verifying…
                          </>
                        ) : (
                          <>
                            Verify &amp; enter admin
                            <ArrowRight className="ml-2 h-4 w-4" />
                          </>
                        )}
                      </Button>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          Code expires in 15 minutes
                        </span>
                        <button
                          type="button"
                          onClick={resendAdminCode}
                          disabled={busy}
                          className="cursor-pointer font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                          Resend code
                        </button>
                      </div>
                    </CardContent>
                  </form>
                ) : (
                  <form
                    onSubmit={
                      role === "admin" ? handleAdminSendOtp : handleCustomer
                    }
                  >
                    <CardContent className="space-y-3">
                      {role === "admin" && (
                        <>
                          {emailReady === false ? (
                            <p className="rounded-lg bg-amber-50 p-2.5 text-xs leading-5 text-amber-700">
                              Email verification is not configured yet. The admin will need OTP email set up before signing in.
                            </p>
                          ) : (
                            <p className="flex items-start gap-1.5 text-xs leading-5 text-muted-foreground">
                              <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              We'll email a 6-digit code to {ADMIN_EMAIL} for verification.
                            </p>
                          )}
                        </>
                      )}
                      {role === "customer" && (
                        <>
                          <div className="relative">
                            <UserRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              value={username}
                              onChange={(e) => setUsername(e.target.value)}
                              placeholder="Username"
                              autoComplete="username"
                              className="pl-9"
                              disabled={busy}
                              required
                            />
                          </div>
                          <div className="relative">
                            <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Password"
                              type="password"
                              className="pl-9"
                              autoComplete="current-password"
                              disabled={busy}
                              required
                            />
                          </div>
                          <p className="flex items-start gap-1.5 text-xs leading-5 text-muted-foreground">
                            <User className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            Demo credentials: username <code className="rounded bg-muted px-1 py-0.5">{CUSTOMER_USERNAME}</code>, password{" "}
                            <code className="rounded bg-muted px-1 py-0.5">{CUSTOMER_PASSWORD}</code>
                          </p>
                        </>
                      )}

                      {error && <p className="text-sm text-red-500">{error}</p>}

                      <Button type="submit" className="w-full" disabled={busy}>
                        {busy ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {role === "admin" ? "Sending code…" : "Signing in…"}
                          </>
                        ) : (
                          <>
                            {role === "admin" ? "Send verification code" : "Sign In"}
                            <ArrowRight className="ml-2 h-4 w-4" />
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </form>
                )}
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
