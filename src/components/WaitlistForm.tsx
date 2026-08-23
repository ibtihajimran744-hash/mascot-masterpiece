import { useAction, useMutation, useQuery } from "convex/react";
import { CheckCircle2, Loader2, Mail, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_RE = /^\d{6}$/;

interface WaitlistFormProps {
  source?: string;
  compact?: boolean;
  align?: "left" | "center";
  className?: string;
  showCount?: boolean;
  onSuccess?: () => void;
}

type Step = "email" | "otp" | "done" | "already";

export function WaitlistForm({
  source,
  compact,
  align = "center",
  className,
  showCount,
  onSuccess,
}: WaitlistFormProps) {
  const requestOtp = useAction(api.waitlist.requestWaitlistOtp);
  const verifyOtp = useMutation(api.waitlist.verifyWaitlistOtp);
  const resendOtp = useAction(api.waitlist.resendWaitlistOtp);
  const count = useQuery(api.waitlist.waitlistCount);

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [position, setPosition] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  async function handleRequestOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await requestOtp({ email: value, source });
      if (result.status === "already_registered") {
        setStep("already");
      } else {
        setStep("otp");
        startResendCooldown();
        if (result.emailFailed) {
          setError("Email couldn't be delivered — ask an admin for the verification code.");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!CODE_RE.test(code.trim())) {
      setError("Please enter the 6-digit code.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await verifyOtp({ email: email.trim().toLowerCase(), code: code.trim() });
      if (result.status === "already_registered") {
        setStep("already");
      } else {
        setPosition(result.position);
        setStep("done");
        onSuccess?.();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Incorrect code.");
    } finally {
      setLoading(false);
    }
  }

  function startResendCooldown() {
    setResendCooldown(60);
    const timer = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
  }

  async function handleResend() {
    if (resendCooldown > 0) return;
    setError(null);
    setLoading(true);
    try {
      const result = await resendOtp({ email: email.trim().toLowerCase() });
      startResendCooldown();
      if (result.emailFailed) {
        setError("Email couldn't be delivered — ask an admin for the code.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend.");
    } finally {
      setLoading(false);
    }
  }

  if (step === "done") {
    return (
      <div className={cn("flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-5 py-4", align === "center" && "justify-center text-center", className)}>
        <CheckCircle2 className="size-6 shrink-0 text-emerald-500" />
        <div className="text-left">
          <p className="text-sm font-semibold tracking-tight">You're on the list! 🎉</p>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            We'll email you the moment Zorbi launches.
            {position !== null && <> You're #{position.toLocaleString()} in line.</>}
          </p>
        </div>
      </div>
    );
  }

  if (step === "already") {
    return (
      <div className={cn("flex items-center gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/5 px-5 py-4", align === "center" && "justify-center text-center", className)}>
        <CheckCircle2 className="size-6 shrink-0 text-blue-500" />
        <div className="text-left">
          <p className="text-sm font-semibold tracking-tight">You're already on the list!</p>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">This email is already registered. We'll be in touch at launch.</p>
        </div>
      </div>
    );
  }

  if (step === "otp") {
    return (
      <div className={cn(align === "center" && "text-center", className)}>
        <div className="mb-4 flex items-center gap-2">
          <button type="button" onClick={() => { setStep("email"); setCode(""); setError(null); }} className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="size-3" /> Back
          </button>
        </div>
        <div className="mb-3 flex justify-center">
          <span className="flex size-10 items-center justify-center rounded-xl border border-[#5b7fd4]/20 bg-[#5b7fd4]/5">
            <Mail className="size-5 text-[#5b7fd4]" />
          </span>
        </div>
        <p className="mb-1 text-sm font-medium">Check your inbox</p>
        <p className="mb-4 text-xs text-muted-foreground">
          We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>
        </p>
        <form onSubmit={handleVerifyOtp} className="flex flex-col gap-2.5">
          <Input type="text" inputMode="numeric" maxLength={6} autoFocus required placeholder="000000" aria-label="Verification code" value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); if (error) setError(null); }} className={cn("h-11 bg-background text-center text-lg tracking-[0.3em]", compact && "h-10")} />
          <Button type="submit" size={compact ? "sm" : "lg"} disabled={loading || code.trim().length !== 6} className={cn("cursor-pointer", compact ? "h-10" : "h-11")}>
            {loading ? <><Loader2 className="mr-2 size-4 animate-spin" /> Verifying…</> : "Verify & Join"}
          </Button>
        </form>
        {error && <p className="mt-2 text-xs font-medium text-red-500">{error}</p>}
        <p className="mt-3 text-xs text-muted-foreground">
          Didn't get it? {resendCooldown > 0 ? <span>Resend in {resendCooldown}s</span> : (
            <button type="button" onClick={handleResend} disabled={loading} className="font-medium text-[#5b7fd4] underline-offset-2 hover:underline">Resend code</button>
          )}
        </p>
      </div>
    );
  }

  return (
    <div className={cn(align === "center" && "text-center", className)}>
      <form onSubmit={handleRequestOtp} className={cn("flex flex-col gap-2.5", !compact && "sm:flex-row sm:items-center")}>
        <Input type="email" required autoComplete="email" placeholder="you@school.edu" aria-label="Email address" value={email} onChange={(e) => { setEmail(e.target.value); if (error) setError(null); }} className={cn("h-11 bg-background", compact && "h-10", !compact && "flex-1")} />
        <Button type="submit" size={compact ? "sm" : "lg"} disabled={loading} className={cn("cursor-pointer", compact ? "h-10" : "h-11", !compact && "sm:w-auto")}>
          {loading ? <><Loader2 className="mr-2 size-4 animate-spin" /> Sending…</> : "Join the waitlist"}
        </Button>
      </form>
      {error && <p className="mt-2 text-left text-xs font-medium text-red-500">{error}</p>}
      {showCount && count !== undefined && count > 0 && <p className="mt-3 text-xs text-muted-foreground">{count.toLocaleString()} students already on the waitlist</p>}
    </div>
  );
}
