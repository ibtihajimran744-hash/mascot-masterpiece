import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { formatCommissionRate } from "@/lib/plans";
import { AffiliateStats } from "@/components/AffiliateStats";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BadgeCheck,
  Loader2,
  Megaphone,
  PartyPopper,
} from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

export default function AffiliateDashboard() {
  const { user } = useAuth();
  const myAffiliate = useQuery(api.affiliates.myAffiliate);
  const joinAffiliate = useMutation(api.affiliates.joinAffiliate);
  const [joining, setJoining] = useState(false);

  const handleJoin = async () => {
    setJoining(true);
    try {
      await joinAffiliate();
      toast.success("You're in! Your referral link is ready below.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not join the program.",
      );
    } finally {
      setJoining(false);
    }
  };

  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow">Affiliate dashboard</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">
              Share Zorbi. Earn {formatCommissionRate()}.
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Welcome back{user?.name ? `, ${user.name.split(" ")[0]}` : ""}.
              Your referral performance, updated automatically.
            </p>
          </div>
          <Link
            to="/affiliate"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Program details
            <ArrowRight className="size-4" />
          </Link>
        </header>

        {myAffiliate === undefined ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : myAffiliate ? (
          <AffiliateStats data={myAffiliate} />
        ) : (
          <div className="flex min-h-[45vh] flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-20 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-muted">
              <Megaphone className="size-6 text-[#5b7fd4]" />
            </span>
            <h2 className="mt-6 text-xl font-semibold tracking-tight">
              You're not an affiliate yet
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              Join the Zorbi Affiliate Program to get a unique referral link
              and earn {formatCommissionRate()} from every qualifying payment
              made through it.
            </p>
            <Button
              className="mt-8 cursor-pointer"
              onClick={handleJoin}
              disabled={joining}
            >
              {joining ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Joining…
                </>
              ) : (
                <>
                  <PartyPopper className="mr-2 size-4" />
                  Join the program
                </>
              )}
            </Button>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
              <BadgeCheck className="size-3.5 text-[#5b7fd4]" />
              Free to join · no minimums
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
