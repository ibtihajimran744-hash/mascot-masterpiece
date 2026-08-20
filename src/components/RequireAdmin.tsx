import { useAuth } from "@/hooks/use-auth";
import { isAdminUser } from "@/lib/admin";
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
        to={`/login?returnTo=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  // Check admin status server-side via the user document
  if (!user || !isAdminUser(user)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
