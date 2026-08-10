import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface WaitlistFormProps {
  /** Attribution label recorded with the registration (e.g. "landing-hero"). */
  source?: string;
  /** Tighter, single-row layout for hero placements. */
  compact?: boolean;
  align?: "left" | "center";
  className?: string;
  /** Show "X students already on the waitlist" under the form. */
  showCount?: boolean;
  onSuccess?: () => void;
}

export function WaitlistForm({
  source,
  compact,
  align = "center",
  className,
  showCount,
  onSuccess,
}: WaitlistFormProps) {
  const join = useMutation(api.waitlist.join);
  const count = useQuery(api.waitlist.waitlistCount);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [position, setPosition] = useState<number | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      const result = await join({ email: value, source });
      setPosition(result.position);
      setStatus("done");
      onSuccess?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <div
        className={cn(
          "flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-5 py-4",
          align === "center" && "justify-center text-center",
          className,
        )}
      >
        <CheckCircle2 className="size-6 shrink-0 text-emerald-500" />
        <div className="text-left">
          <p className="text-sm font-semibold tracking-tight">
            You're on the list! 🎉
          </p>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            We'll email you the moment Zorbi launches.
            {position !== null && (
              <>
                {" "}
                You're #{position.toLocaleString()} in line.
              </>
            )}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(align === "center" && "text-center", className)}>
      <form
        onSubmit={handleSubmit}
        className={cn(
          "flex flex-col gap-2.5",
          !compact && "sm:flex-row sm:items-center",
        )}
      >
        <Input
          type="email"
          required
          autoComplete="email"
          placeholder="you@school.edu"
          aria-label="Email address"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          className={cn(
            "h-11 bg-background",
            compact && "h-10",
            !compact && "flex-1",
          )}
        />
        <Button
          type="submit"
          size={compact ? "sm" : "lg"}
          disabled={status === "loading"}
          className={cn(
            "cursor-pointer",
            compact ? "h-10" : "h-11",
            !compact && "sm:w-auto",
          )}
        >
          {status === "loading" ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Joining…
            </>
          ) : (
            "Join the waitlist"
          )}
        </Button>
      </form>
      {error && (
        <p className="mt-2 text-left text-xs font-medium text-red-500">
          {error}
        </p>
      )}
      {showCount && count !== undefined && count > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          {count.toLocaleString()} students already on the waitlist
        </p>
      )}
    </div>
  );
}
