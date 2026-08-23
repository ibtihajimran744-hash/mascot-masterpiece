/**
 * DEPRECATED: Shared-password admin login.
 *
 * This module previously validated a username+password for admin login.
 * It has been superseded by normal Convex Auth email login + server-side
 * requirePlatformAdmin() authorization. The module is kept temporarily
 * for backward compatibility but the mutation returns a clear error
 * directing users to use the standard authentication flow.
 *
 * Admin authentication flow:
 *   1. User signs in via /auth (email OTP or email+password via Convex Auth)
 *   2. Server-side requirePlatformAdmin() checks user.role === "platform_admin"
 *   3. Only platform_admin users can access admin queries/mutations
 *
 * ADMIN_PASSWORD is no longer used for normal admin access.
 * ADMIN_BOOTSTRAP_SECRET (in competitions.ts) is only for the one-time
 * initial bootstrap of the first platform administrator.
 */

import { v } from "convex/values";
import { mutation } from "./_generated/server";

/**
 * @deprecated Use normal Convex Auth login + requirePlatformAdmin() instead.
 * Kept temporarily so any existing client code doesn't crash.
 */
export const checkAdminCredentials = mutation({
  args: { username: v.string(), password: v.string() },
  handler: async () => {
    throw new Error(
      "Shared-password admin login has been removed. Please sign in through the normal authentication flow.",
    );
  },
});
