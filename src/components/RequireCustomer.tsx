import { getDemoCustomer } from "@/hooks/use-demo-auth";
import type { ReactNode } from "react";
import { Navigate } from "react-router";

/**
 * Guards the student (customer) app. The customer login is the demo
 * credential shown on /login — its session lives in localStorage, separate
 * from the Convex Auth session used by the admin portal.
 */
export function RequireCustomer({ children }: { children: ReactNode }) {
  if (!getDemoCustomer()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
