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

const ADMIN_PASSWORD = "ZorbiAIcool675@";

/** Verify the founder's admin username + password. Throws on mismatch. */
export const checkAdminCredentials = mutation({
  args: { username: v.string(), password: v.string() },
  handler: async (_ctx, { username, password }) => {
    if (username.trim() === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      return { ok: true, email: ADMIN_EMAIL };
    }
    throw new Error("Incorrect admin username or password.");
  },
});
