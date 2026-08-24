import { Link, useSearchParams } from "react-router";
import { WaitlistOnboarding } from "@/components/WaitlistOnboarding";

export default function Waitlist() {
  const [params] = useSearchParams();
  const source = params.get("source") ?? undefined;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2 transition-opacity hover:opacity-70">
          <img src="/logo.svg" alt="Zorbi" className="h-7 w-7" />
          <span className="text-sm font-bold tracking-tight text-foreground">Zorbi</span>
        </Link>
        <Link to="/" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
          Exit
        </Link>
      </header>

      {/* Main content — vertically centered, constrained width */}
      <main className="flex flex-1 items-start justify-center px-6 pb-12 pt-4 sm:px-8">
        <div className="w-full max-w-[720px]">
          <div className="mb-8 text-center sm:text-left">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Let&apos;s personalize your Zorbi experience
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Answer a few questions so we can understand what matters to you.
            </p>
          </div>
          <WaitlistOnboarding source={source} />
        </div>
      </main>
    </div>
  );
}
