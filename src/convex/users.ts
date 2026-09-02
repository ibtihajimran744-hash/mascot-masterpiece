import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { query, QueryCtx } from "./_generated/server";
import { requirePlatformAdmin } from "./lib/auth";

/**
 * Get the current signed in user. Returns null if the user is not signed in.
 * Usage: const signedInUser = await ctx.runQuery(api.authHelpers.currentUser);
 * THIS FUNCTION IS READ-ONLY. DO NOT MODIFY.
 */
export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);

    if (user === null) {
      return null;
    }

    return user;
  },
});

/**
 * Use this function internally to get the current user data. Remember to handle the null user case.
 * @param ctx
 * @returns
 */
export const getCurrentUser = async (ctx: QueryCtx) => {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    return null;
  }
  return await ctx.db.get(userId);
};

/**
 * Platform-admin view of registered accounts.
 *
 * Only non-sensitive profile fields are returned. Auth accounts, sessions,
 * OTPs and other credentials are never exposed to the browser.
 */
export const adminListUsers = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);

    const search = args.search?.trim().toLowerCase().slice(0, 100) ?? "";
    return (await ctx.db.query("users").collect())
      // Anonymous guest rows are useful internally but are not signups.
      .filter((user) => user.isAnonymous !== true)
      .filter((user) => {
        if (!search) return true;
        return [user.name, user.email, user.role, user.onboardingRole]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 250)
      .map((user) => ({
        _id: user._id,
        name: user.name ?? null,
        email: user.email ?? null,
        role: user.role ?? null,
        onboardingRole: user.onboardingRole ?? null,
        onboardingCompleted: user.onboardingCompleted === true,
        createdAt: user._creationTime,
      }));
  },
});
