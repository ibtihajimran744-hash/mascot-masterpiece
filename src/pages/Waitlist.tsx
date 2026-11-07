import { Link, useSearchParams } from "react-router";
import { WaitlistForm } from "@/components/WaitlistForm";

export default function Waitlist() {
  const [params] = useSearchParams();
  const source = params.get("source") ?? undefined;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <header className="flex items-center justify-between px-6 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2 transition-opacity hover:opacity-70">
          <img src="/logo.svg" alt="Zorbi" className="h-7 w-7" />
          <span className="text-sm font-bold tracking-tight text-foreground">Zorbi</span>
        </Link>
        <Link to="/" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
          Back to home
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-lg">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Early access
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Your next chapter starts here.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground sm:text-base">
              Join the Zorbi waitlist and be among the first to know when your study companion is ready.
            </p>
          </div>

          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
            <WaitlistForm source={source} align="center" />
            <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">
              We’ll send a verification code to confirm your email. No account or lengthy form required.
            </p>
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Already joined? You don’t need to sign up again.
          </p>
        </div>
      </main>
    </div>
  );
}
