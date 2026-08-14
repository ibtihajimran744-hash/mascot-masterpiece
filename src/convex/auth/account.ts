/**
 * Zorbi account management — profile edits, password changes and session
 * control for signed-in users.
 *
 * Security notes:
 *  - Passwords are never stored in the `users` table. They live only in
 *    `authAccounts`, hashed with Scrypt by Convex Auth's Password provider.
 *  - `changePassword` requires the current password first (recent
 *    authentication), updates the hash with the provider's own Scrypt
 *    implementation, then signs out every other session.
 *  - Revoking a session deletes its `authSessions` row, which invalidates
 *    the refresh token server-side — other devices are signed out for real.
 */

import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { Scrypt } from "lucia";
import { mutation, query, MutationCtx, QueryCtx } from "../_generated/server";

const PASSWORD_PROVIDER = "password";
const scrypt = new Scrypt();

async function requireUserId(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("Please sign in first.");
  return userId;
}

/** Drop undefined keys so db.patch only writes real values. */
function defined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) out[key] = value;
  }
  return out as Partial<T>;
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

/**
 * Update the allowed profile fields without restarting onboarding. Only
 * fields that were collected during onboarding can be edited here — no
 * sensitive data, ever.
 */
export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    className: v.optional(v.string()),
    subjects: v.optional(v.array(v.string())),
    primarySubjects: v.optional(v.array(v.string())),
    learningGoals: v.optional(v.array(v.string())),
    primaryGoal: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("We couldn't find your account.");

    if (args.name !== undefined && args.name.trim().length === 0) {
      throw new Error("Your name can't be empty.");
    }
    if (args.primarySubjects !== undefined && args.primarySubjects.length > 3) {
      throw new Error("You can pick up to 3 main subjects.");
    }

    await ctx.db.patch(
      userId,
      defined({
        name: args.name?.trim() || undefined,
        className: args.className,
        subjects: args.subjects,
        primarySubjects: args.primarySubjects,
        learningGoals: args.learningGoals,
        primaryGoal: args.primaryGoal,
      }),
    );

    const updated = await ctx.db.get(userId);
    return updated;
  },
});

/* ------------------------------------------------------------------ */
/* Password                                                            */
/* ------------------------------------------------------------------ */

/**
 * Whether the signed-in account has a password credential yet. Accounts
 * created with an email sign-in code (email-otp provider) have none until
 * the user sets one — see `setPassword`.
 */
export const passwordStatus = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const account = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) =>
        q.eq("userId", userId).eq("provider", PASSWORD_PROVIDER),
      )
      .first();
    return { hasPassword: account !== null && !!account.secret };
  },
});

/**
 * Set a password on an account that was created with an email sign-in
 * code. Creates the password credential for the existing user (never a
 * new profile) so email + password sign-in works from then on. Passwords
 * are stored only as Scrypt hashes in `authAccounts`.
 */
export const setPassword = mutation({
  args: {
    newPassword: v.string(),
  },
  handler: async (ctx, { newPassword }) => {
    const userId = await requireUserId(ctx);

    if (newPassword.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    const existing = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) =>
        q.eq("userId", userId).eq("provider", PASSWORD_PROVIDER),
      )
      .first();
    if (existing && existing.secret) {
      throw new Error(
        "This account already has a password — use \"Change password\" instead.",
      );
    }

    // The password provider stores the account id as the normalized
    // (trimmed, lowercased) email — match that exactly so sign-in finds
    // this credential. Prefer the users doc email; fall back to any
    // credential the account already has.
    const user = await ctx.db.get(userId);
    let email = typeof user?.email === "string" ? user.email : null;
    if (!email) {
      // Rare fallback: the users doc has no email, so look for any
      // credential this user already has (e.g. the email-otp account).
      const rows = await ctx.db
        .query("authAccounts")
        .filter((q) => q.eq(q.field("userId"), userId))
        .collect();
      email = rows[0]?.providerAccountId ?? null;
    }
    if (!email) {
      throw new Error("We couldn't find an email for this account.");
    }
    const providerAccountId = email.trim().toLowerCase();

    // Same Scrypt implementation the Password provider uses for hashing.
    const secret = await scrypt.hash(newPassword);
    await ctx.db.insert("authAccounts", {
      userId,
      provider: PASSWORD_PROVIDER,
      providerAccountId,
      secret,
    });

    return { ok: true };
  },
});

/**
 * Change the account password. Requires the current password, hashes the
 * new one with the provider's own Scrypt implementation, and signs out all
 * other devices so a leaked credential stops working immediately.
 */
export const changePassword = mutation({
  args: {
    currentPassword: v.string(),
    newPassword: v.string(),
  },
  handler: async (ctx, { currentPassword, newPassword }) => {
    const userId = await requireUserId(ctx);

    if (newPassword.length < 8) {
      throw new Error("New password must be at least 8 characters.");
    }
    if (currentPassword === newPassword) {
      throw new Error(
        "Choose a new password that's different from your current one.",
      );
    }

    const account = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) =>
        q.eq("userId", userId).eq("provider", PASSWORD_PROVIDER),
      )
      .first();

    if (!account || !account.secret) {
      throw new Error(
        "This account has no password yet — sign up with email + password to add one.",
      );
    }

    // Recent-authentication requirement: the current password must match.
    const valid = await scrypt.verify(account.secret, currentPassword);
    if (!valid) throw new Error("Your current password is incorrect.");

    // Hash with the same Scrypt implementation the Password provider uses
    // and store it on the auth account. Passwords only ever exist as
    // hashes — never in the users table, never in plaintext.
    const hash = await scrypt.hash(newPassword);
    await ctx.db.patch(account._id, { secret: hash });

    // Sign out every other device — this session stays signed in.
    // Deleting the authSessions rows invalidates those refresh tokens
    // server-side, so the change takes effect on the other devices.
    const currentSessionId = await getAuthSessionId(ctx);
    const sessions = await ctx.db
      .query("authSessions")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect();
    for (const session of sessions) {
      if (session._id !== currentSessionId) {
        await ctx.db.delete(session._id);
      }
    }

    return { ok: true };
  },
});

/* ------------------------------------------------------------------ */
/* Sessions                                                            */
/* ------------------------------------------------------------------ */

/** The user's active sessions, newest first, with the current one marked. */
export const listSessions = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const currentSessionId = await getAuthSessionId(ctx);
    const rows = await ctx.db
      .query("authSessions")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect();
    return rows
      .sort((a, b) => b._creationTime - a._creationTime)
      .map((s) => ({
        sessionId: s._id,
        current: s._id === currentSessionId,
        createdAt: s._creationTime,
        expiresAt: s.expirationTime,
      }));
  },
});

/** Sign out every other device. This device keeps its session. */
export const revokeOtherSessions = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const currentSessionId = await getAuthSessionId(ctx);
    const rows = await ctx.db
      .query("authSessions")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect();

    let revoked = 0;
    for (const session of rows) {
      if (session._id !== currentSessionId) {
        await ctx.db.delete(session._id);
        revoked += 1;
      }
    }
    return { revoked };
  },
});
