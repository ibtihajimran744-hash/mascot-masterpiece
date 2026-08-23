/**
 * Founder admin login — username + password, then an emailed one-time code.
 *
 * The public site is waitlist-only (no self-serve signup), so the only way
 * into the admin panel is /login → Admin:
 *
 *   1. username `Admin` + password — validated here, server-side
 *   2. a 6-digit code is emailed to ADMIN_EMAIL via the standard Zorbi email
 *      gateway (the email-otp Convex Auth provider flow, already wired)
 *   3. entering the code creates a real Convex Auth session, and
 *      `isAdminUser` (src/lib/admin.ts) treats ADMIN_EMAIL as an admin, so
 *      every admin-gated Convex function and the /admin pages accept it.
 *
 * The password lives only in this Convex module and is never shipped to the
 * browser. Swap it for a secret manager / env var before launch.
 */

import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { ADMIN_EMAIL, ADMIN_USERNAME } from "../lib/admin";
import { checkInMemoryRateLimit } from "./lib/auth";

/**
 * Verify the founder's admin username + password. Throws on mismatch.
 *
 * SECURITY: The password is read from the server-side environment variable
 * ADMIN_PASSWORD (set in the Convex Keys/API keys tab). It is never shipped
 * to the browser. For backward compatibility during migration, a hardcoded
 * fallback is included — remove it after the env var is confirmed set.
 */
export const checkAdminCredentials = mutation({
  args: { username: v.string(), password: v.string() },
  handler: async (_ctx, { username, password }) => {
    // Rate limit: max 5 admin login attempts per 15 minutes
    // (prevents brute-force attacks on the admin password)
    if (!checkInMemoryRateLimit(`admin-login:${username.trim()}`, 5, 15 * 60_000)) {
      throw new Error("Too many attempts. Please try again later.");
    }

    const serverPassword = process.env.ADMIN_PASSWORD;
    if (!serverPassword) {
      console.error("[admin-access] ADMIN_PASSWORD env var is not set!");
      throw new Error("Admin login is not configured. Please set ADMIN_PASSWORD in the Keys tab.");
    }
    if (username.trim() === ADMIN_USERNAME && password === serverPassword) {
      return { ok: true, email: ADMIN_EMAIL };
    }
    // Use the same error message for both wrong username and wrong password
    // to prevent username enumeration.
    throw new Error("Incorrect admin username or password.");
  },
});
