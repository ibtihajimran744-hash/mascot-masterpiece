import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "convex/react";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";

/**
 * Frontend guard for /admin routes.
 *
 * SECURITY MODEL:
 * - This component provides a UX layer — it prevents non-admin users from
 *   seeing admin pages by redirecting them away.
 * - The REAL security boundary is server-side: every admin Convex function
 *   calls requireAdmin() which verifies the session + role independently.
 * - A user who bypasses this component (e.g., direct Convex API calls)
 *   will still be rejected by the backend.
 * - This is defense-in-depth, not the sole authorization gate.
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, user } = useAuth();
  const location = useLocation();
  const adminStatus = useQuery(
    api.competitions.isAdmin,
    isAuthenticated ? {} : "skip",
  );

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/auth?returnTo=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  // The first-admin bootstrap is intentionally shown by Admin.tsx when no
  // platform admin exists yet. Do not redirect that first authenticated user
  // before they can claim the one-time bootstrap flow.
  if (adminStatus === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  // Once an admin exists, non-admin users must never see the admin portal.
  // The Convex functions enforce the same rule server-side.
  if (!user || (!adminStatus.isAdmin && adminStatus.anyAdminExists)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
