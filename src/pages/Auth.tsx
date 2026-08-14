import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

import { useAuth } from "@/hooks/use-auth";
import logo from "@/assets/logo.svg";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserX,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

interface AuthProps {
  redirectAfterAuth?: string;
}

function resolveRedirectAfterAuth(
  returnTo: string | null,
  fallback = "/dashboard",
) {
  if (returnTo?.startsWith("/") && !returnTo.startsWith("//")) {
    return returnTo;
  }
  return fallback;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Generic message for password reset — never reveals whether an email
 * belongs to an account (prevents account enumeration).
 */
const RESET_GENERIC_MESSAGE =
  "If an account exists for this email, you'll receive instructions shortly.";

type View = "start" | "otp" | "verify" | "reset" | "resetCode";
type Mode = "signIn" | "signUp";

function Auth({ redirectAfterAuth }: AuthProps = {}) {
  const { isLoading: authLoading, isAuthenticated, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = resolveRedirectAfterAuth(
    searchParams.get("returnTo"),
    redirectAfterAuth,
  );

  const [view, setView] = useState<View>("start");
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(redirect);
    }
  }, [authLoading, isAuthenticated, navigate, redirect]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setPassword("");
  };

  const run = async (
    action: () => Promise<{ signingIn: boolean }>,
  ) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await action();
      return result;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setError(friendlyError(message));
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  /** Map raw auth errors to human-friendly copy. */
  const friendlyError = (message: string) => {
    if (/invalidaccountid/i.test(message)) {
      return "No password is set for this email yet — sign in with an email code instead, then add a password in Account settings.";
    }
    if (/invalid credentials/i.test(message)) {
      return "Incorrect email or password.";
    }
    if (/already exists/i.test(message)) {
      return "An account with this email already exists — sign in instead.";
    }
    if (/invalid code|verification code/i.test(message)) {
      return "That code didn't work. Double-check it and try again, or request a new one.";
    }
    return message;
  };

  /* ---------------- Sign in / Sign up ---------------- */

  const handleSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await run(async () => {
      const res = await signIn("password", {
        email: normalizeEmail(email),
        password,
        flow: "signIn",
      });
      if (!res.signingIn) {
        // Account exists but its email isn't verified yet — a code was sent.
        setView("verify");
      }
      return res;
    });
    if (result?.signingIn) {
      setPassword("");
    }
  };

  const handleSignUp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    const result = await run(async () => {
      const res = await signIn("password", {
        name,
        email: normalizeEmail(email),
        password,
        flow: "signUp",
      });
      if (!res.signingIn) {
        // Verification email sent — finish creating the account by
        // entering the code.
        setView("verify");
      }
      return res;
    });
    if (result?.signingIn) {
      setPassword("");
    }
  };

  /* ---------------- Email verification (password sign-up) ---------------- */

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await run(async () => {
      const res = await signIn("password", {
        email: normalizeEmail(email),
        code,
        flow: "email-verification",
      });
      return res;
    });
    if (result?.signingIn) {
      setPassword("");
    }
  };

  /* ---------------- Email OTP sign-in (alternative) ---------------- */

  // The email-OTP provider does NOT normalize the email case — existing
  // accounts were created with the exact string first typed. Send the
  // trimmed email as-is so returning users always match their account.
  const otpEmail = () => email.trim();

  const handleOtpRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await run(async () => {
      const res = await signIn("email-otp", {
        email: otpEmail(),
      });
      if (!res.signingIn) {
        setView("otp");
      }
      return res;
    });
    if (result?.signingIn) {
      setPassword("");
    }
  };

  const handleOtpVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await run(async () => {
      const res = await signIn("email-otp", {
        email: otpEmail(),
        code,
      });
      return res;
    });
  };

  const resendOtp = () => {
    void run(async () => {
      const res = await signIn("email-otp", {
        email: otpEmail(),
      });
      return res;
    });
  };

  /* ---------------- Forgot password ---------------- */

  const handleResetRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const resetEmail = normalizeEmail(email);
    await run(async () => {
      try {
        await signIn("password", { email: resetEmail, flow: "reset" });
      } catch {
        // Swallow — the same generic message shows whether or not the
        // email is registered (no account enumeration).
      }
      setView("resetCode");
      return { signingIn: false };
    });
  };

  const handleResetVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    const result = await run(async () => {
      const res = await signIn("password", {
        email: normalizeEmail(email),
        code,
        newPassword,
        flow: "reset-verification",
      });
      return res;
    });
    if (result?.signingIn) {
      setPassword("");
    }
  };

  const handleGuestLogin = async () => {
    await run(async () => {
      const res = await signIn("anonymous");
      return res;
    });
  };

  const stepEmail = normalizeEmail(email) || "your email";

  return (
    <div className="min-h-screen flex flex-col">
      {/* Auth Content */}
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="flex h-full w-full max-w-[400px] flex-col items-center justify-center">
          <Card className="w-full pb-0 border shadow-md">
            <CardHeader className="text-center">
              <div className="flex justify-center">
                <img
                  src={logo}
                  alt="Zorbi logo"
                  width={64}
                  height={64}
                  className="rounded-lg mb-4 mt-4 cursor-pointer"
                  onClick={() => navigate("/")}
                />
              </div>

              {view === "start" && (
                <>
                  {/* Mode switch — the signup vs login distinction */}
                  <div className="mx-auto mb-5 grid w-full grid-cols-2 gap-1 rounded-xl border border-border/80 bg-muted/60 p-1">
                    <button
                      type="button"
                      onClick={() => switchMode("signIn")}
                      className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        mode === "signIn"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode("signUp")}
                      className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        mode === "signUp"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>

                  {mode === "signIn" ? (
                    <>
                      <CardTitle className="text-xl">Welcome back</CardTitle>
                      <CardDescription>
                        Sign in to pick up where you left off
                      </CardDescription>
                    </>
                  ) : (
                    <>
                      <CardTitle className="text-xl">Create your account</CardTitle>
                      <CardDescription>
                        One profile, forever — your progress is saved to it
                      </CardDescription>
                    </>
                  )}
                </>
              )}

              {view === "verify" && (
                <>
                  <CardTitle className="text-xl">Verify your email</CardTitle>
                  <CardDescription>
                    We&apos;ve sent a verification code to {stepEmail}
                  </CardDescription>
                </>
              )}

              {view === "otp" && (
                <>
                  <CardTitle className="text-xl">Check your email</CardTitle>
                  <CardDescription>
                    We&apos;ve sent a sign-in code to {stepEmail}
                  </CardDescription>
                </>
              )}

              {view === "reset" && (
                <>
                  <CardTitle className="text-xl">Forgot your password?</CardTitle>
                  <CardDescription>
                    Enter your email and we&apos;ll send you a reset code
                  </CardDescription>
                </>
              )}

              {view === "resetCode" && (
                <>
                  <CardTitle className="text-xl">Set a new password</CardTitle>
                  <CardDescription>
                    Enter the reset code sent to {stepEmail} and your new password
                  </CardDescription>
                </>
              )}
            </CardHeader>

            {/* ---------------- START: sign in / sign up ---------------- */}
            {view === "start" && (
              <form
                onSubmit={mode === "signIn" ? handleSignIn : handleSignUp}
              >
                <CardContent className="space-y-3">
                  {mode === "signUp" && (
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                      disabled={isLoading}
                      required
                    />
                  )}
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      type="email"
                      className="pl-9"
                      autoComplete="email"
                      disabled={isLoading}
                      required
                    />
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      type={showPassword ? "text" : "password"}
                      className="pl-9 pr-10"
                      autoComplete={
                        mode === "signIn" ? "current-password" : "new-password"
                      }
                      disabled={isLoading}
                      required
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-3 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {mode === "signUp" ? (
                    <p className="text-xs text-muted-foreground">
                      <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
                      At least 8 characters. We&apos;ll also email you a code to
                      verify your address.
                    </p>
                  ) : (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setView("reset")}
                        className="cursor-pointer text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  {error && <p className="text-sm text-red-500">{error}</p>}

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {mode === "signIn" ? "Signing in..." : "Creating account..."}
                      </>
                    ) : (
                      <>
                        {mode === "signIn" ? "Sign In" : "Create Account"}
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                        Or
                      </span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setView("otp")}
                    disabled={isLoading}
                  >
                    <KeyRound className="mr-2 h-4 w-4" />
                    Email me a sign-in code
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full text-muted-foreground"
                    onClick={handleGuestLogin}
                    disabled={isLoading}
                  >
                    <UserX className="mr-2 h-4 w-4" />
                    Continue as Guest
                  </Button>
                </CardContent>
              </form>
            )}

            {/* ---------------- OTP sign-in ---------------- */}
            {view === "otp" && (
              <form onSubmit={handleOtpVerify}>
                <CardContent className="space-y-3">
                  <div className="flex justify-center">
                    <InputOTP
                      value={code}
                      onChange={setCode}
                      maxLength={6}
                      disabled={isLoading}
                    >
                      <InputOTPGroup>
                        {Array.from({ length: 6 }).map((_, index) => (
                          <InputOTPSlot key={index} index={index} />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  {error && (
                    <p className="text-sm text-red-500 text-center">{error}</p>
                  )}
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || code.length !== 6}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        Verify code
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setView("start")}
                      className="cursor-pointer font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Use a different email
                    </button>
                    <button
                      type="button"
                      onClick={resendOtp}
                      disabled={isLoading}
                      className="cursor-pointer font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Resend code
                    </button>
                  </div>
                </CardContent>
              </form>
            )}

            {/* ---------------- Password email verification ---------------- */}
            {view === "verify" && (
              <form onSubmit={handleVerify}>
                <CardContent className="space-y-3">
                  <div className="flex justify-center">
                    <InputOTP
                      value={code}
                      onChange={setCode}
                      maxLength={6}
                      disabled={isLoading}
                    >
                      <InputOTPGroup>
                        {Array.from({ length: 6 }).map((_, index) => (
                          <InputOTPSlot key={index} index={index} />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  {error && (
                    <p className="text-sm text-red-500 text-center">{error}</p>
                  )}
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || code.length !== 6}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        Verify email
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setView("start")}
                    className="w-full cursor-pointer text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Use a different email
                  </button>
                </CardContent>
              </form>
            )}

            {/* ---------------- Forgot password: email ---------------- */}
            {view === "reset" && (
              <form onSubmit={handleResetRequest}>
                <CardContent className="space-y-3">
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      type="email"
                      className="pl-9"
                      autoComplete="email"
                      disabled={isLoading}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        Send reset code
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setView("start")}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to sign in
                  </button>
                </CardContent>
              </form>
            )}

            {/* ---------------- Forgot password: code + new password ---------------- */}
            {view === "resetCode" && (
              <form onSubmit={handleResetVerify}>
                <CardContent className="space-y-3">
                  <p className="rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5 text-center text-xs leading-5 text-muted-foreground">
                    {RESET_GENERIC_MESSAGE}
                  </p>
                  <div className="flex justify-center">
                    <InputOTP
                      value={code}
                      onChange={setCode}
                      maxLength={6}
                      disabled={isLoading}
                    >
                      <InputOTPGroup>
                        {Array.from({ length: 6 }).map((_, index) => (
                          <InputOTPSlot key={index} index={index} />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password"
                      type={showPassword ? "text" : "password"}
                      className="pl-9 pr-10"
                      autoComplete="new-password"
                      disabled={isLoading}
                      required
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-3 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {error && <p className="text-sm text-red-500">{error}</p>}
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || code.length !== 6 || newPassword.length < 8}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Resetting...
                      </>
                    ) : (
                      <>
                        Reset password
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setView("start")}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to sign in
                  </button>
                </CardContent>
              </form>
            )}

            <CardFooter className="block border-t px-6 py-4 text-center text-xs text-muted-foreground bg-muted rounded-b-lg">
              Secured by{" "}
              <a
                href="https://freebuff.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-primary transition-colors"
              >
                freebuff.com
              </a>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage(props: AuthProps) {
  return (
    <Suspense>
      <Auth {...props} />
    </Suspense>
  );
}
