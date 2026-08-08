import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { clearStoredReferral, readStoredReferral, storeReferral } from "@/lib/referral";
import { ArrowRight, Gift, Loader2, Sparkles } from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

const REF_CLICK_FLAG = "zorbi_ref_click_recorded";

export default function Join() {
  const [searchParams] = useSearchParams();
  const rawCode = searchParams.get("ref")?.trim().toUpperCase() ?? "";
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  const affiliateInfo = useQuery(
    api.affiliates.getAffiliateByCode,
    rawCode ? { code: rawCode } : "skip",
  );
  const recordReferralClick = useMutation(api.affiliates.recordReferralClick);
  const claimReferral = useMutation(api.affiliates.claimReferral);

  const clickRecorded = useRef(false);

  // Validate + record the click + persist attribution (once per session).
  useEffect(() => {
    if (!rawCode) {
      navigate("/", { replace: true });
      return;
    }
    if (affiliateInfo === undefined) return; // still loading

    if (affiliateInfo === null) {
      // Invalid code — nothing to attribute.
      return;
    }

    if (!clickRecorded.current && !sessionStorage.getItem(REF_CLICK_FLAG)) {
      clickRecorded.current = true;
      sessionStorage.setItem(REF_CLICK_FLAG, rawCode);
      void recordReferralClick({ code: rawCode }).catch(() => {});
    }

    // Persist the code so attribution survives the sign-up flow.
    if (!readStoredReferral()) {
      storeReferral(rawCode);
    }

    // Already signed in? Attribute immediately.
    if (!isLoading && isAuthenticated) {
      void claimReferral({ code: rawCode })
        .then((result) => {
          if (
            result.status === "attributed" ||
            result.status === "already_attributed" ||
            result.status === "self_referral" ||
            result.status === "invalid"
          ) {
            clearStoredReferral();
          }
        })
        .catch(() => {});
    }
  }, [
    rawCode,
    affiliateInfo,
    isAuthenticated,
    isLoading,
    navigate,
    recordReferralClick,
    claimReferral,
  ]);

  const handleContinue = () => {
    if (isAuthenticated) {
      navigate("/dashboard");
    } else {
      navigate("/auth?returnTo=/dashboard");
    }
  };

  const invalid = rawCode && affiliateInfo !== undefined && affiliateInfo === null;

  return (
    <PageShell>
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 py-24 text-center sm:px-8">
        {rawCode && affiliateInfo === undefined ? (
          <>
            <Loader2 className="size-8 animate-spin text-[#5b7fd4]" />
            <p className="mt-6 text-sm text-muted-foreground">
              Checking your invitation…
            </p>
          </>
        ) : invalid ? (
          <>
            <span className="flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-muted">
              <Gift className="size-6 text-muted-foreground" />
            </span>
            <h1 className="mt-6 text-2xl font-bold tracking-tight">
              That referral link isn't valid
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              The link may be outdated. You can still create a Zorbi account —
              or start learning free right now.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/auth">
                <Button className="w-full cursor-pointer sm:w-auto">
                  Sign up free
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
              <Link to="/">
                <Button variant="outline" className="w-full cursor-pointer sm:w-auto">
                  Back to Zorbi
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#a8c4ff] to-[#5b7fd4]">
              <Sparkles className="size-6 text-white" />
            </span>
            <h1 className="mt-6 text-balance text-2xl font-bold tracking-tight sm:text-3xl">
              You're joining Zorbi
              {affiliateInfo
                ? ` through ${affiliateInfo.affiliateName}'s link`
                : ""}
              .
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Create your free account to get started — your AI study
              companion, leaderboards, schools and human tutors are all
              waiting.
            </p>
            <Button
              size="lg"
              onClick={handleContinue}
              className="mt-8 cursor-pointer px-8"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  One moment…
                </>
              ) : isAuthenticated ? (
                <>
                  Continue to my dashboard
                  <ArrowRight className="ml-2 size-4" />
                </>
              ) : (
                <>
                  Create my account
                  <ArrowRight className="ml-2 size-4" />
                </>
              )}
            </Button>
            <p className="mt-4 text-xs text-muted-foreground">
              No obligation. Free to start, cancel anytime.
            </p>
          </>
        )}
      </div>
    </PageShell>
  );
}
