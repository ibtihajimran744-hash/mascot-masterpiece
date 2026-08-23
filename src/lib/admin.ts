/**
 * Zorbi access roles — shared between the browser and Convex functions.
 *
 * SECURITY MODEL:
 *   Platform admin authorization is PURELY role-based. The server-controlled
 *   `platform_admin` or `admin` role on the user document is the only path
 *   to admin access. No email, username, password, or environment-variable
 *   comparison grants admin privileges.
 *
 *   After the one-time bootstrap (src/convex/competitions.ts), admin access
 *   flows through:
 *     1. User signs in via Convex Auth (email OTP or password)
 *     2. Server-side requirePlatformAdmin() checks user.role
 *     3. Only users with role `platform_admin` or `admin` are authorized
 */

export const ADMIN_USERNAME = "Admin";
export const ADMIN_EMAIL = "ibtihajimran744@gmail.com";

/**
 * Check if user is a Zorbi platform administrator.
 * ONLY checks the server-controlled role field. Email matching is
 * explicitly rejected — email is NOT an authorization credential.
 */
export function isPlatformAdmin(
  user?: {
    role?: string | null;
    email?: string | null;
  } | null,
): boolean {
  if (!user) return false;
  if (user.role === "platform_admin") return true;
  if (user.role === "admin") return true;
  return false;
}

/** @deprecated Use isPlatformAdmin instead. */
export function isAdminUser(
  user?: {
    role?: string | null;
    email?: string | null;
  } | null,
): boolean {
  return isPlatformAdmin(user);
}
