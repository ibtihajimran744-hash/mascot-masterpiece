/**
 * Zorbi access roles — shared between the browser and Convex functions.
 *
 * Admin access is granted to:
 *   1. any user whose `role` is `"admin"` (set via the admin portal), or
 *   2. the founder email — the admin login flow (/login → Admin) authenticates
 *      this exact address with a username + password and an emailed one-time
 *      code (see src/convex/adminAccess.ts). Treating it as admin is what lets
 *      the founder reach the admin panel without any self-serve signup.
 */

export const ADMIN_USERNAME = "Admin";
export const ADMIN_EMAIL = "ibtihajimran744@gmail.com";

export function isAdminUser(
  user?: {
    role?: string | null;
    email?: string | null;
  } | null,
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return user.email?.trim().toLowerCase() === ADMIN_EMAIL;
}
