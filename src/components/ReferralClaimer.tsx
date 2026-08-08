import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { clearStoredReferral, readStoredReferral } from "@/lib/referral";
import { useMutation } from "convex/react";
import { useEffect, useRef } from "react";

/**
 * Silent attribution: if a referral code was stored (e.g. the visitor landed
 * on /join?ref=CODE but signed up later, or signed up through another entry),
 * claim it as soon as a user is authenticated. Runs exactly once per mount.
 */
export function ReferralClaimer() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const claimReferral = useMutation(api.affiliates.claimReferral);
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current || isLoading || !isAuthenticated) return;
    const code = readStoredReferral();
    if (!code) return;
    if (user?.referredBy) {
      clearStoredReferral();
      return;
    }
    attempted.current = true;
    void claimReferral({ code })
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
  }, [isLoading, isAuthenticated, user, claimReferral]);

  return null;
}
