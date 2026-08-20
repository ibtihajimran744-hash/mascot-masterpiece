/**
 * Zorbi public waitlist.
 *
 * Zorbi is pre-launch: nobody can create an account yet — visitors join the
 * waitlist with an email and nothing else. The join mutation is public (no
 * auth), validates the email, dedupes by normalized address, and records an
 * optional source (e.g. which page or referral flow they came from).
 */

import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { query, QueryCtx, mutation, MutationCtx } from "./_generated/server";
import { isAdminUser } from "../lib/admin";
import { checkInMemoryRateLimit } from "./lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Require a signed-in Zorbi admin (role "admin" or the founder address). */
async function requireAdmin(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new Error("Please sign in first.");
  }
  const user = await ctx.db.get(userId);
  if (!user || !isAdminUser(user)) {
    throw new Error("Only Zorbi team admins can view waitlist data.");
  }
  return user;
}

/**
 * Best-effort school detection for waitlist rows: either the signup source
 * mentions a school page, or the email domain is an education address
 * (.edu, .ac.uk, .edu.pk, .school.*, etc.).
 */
function looksLikeSchool(email: string, source?: string | null): boolean {
  if (source && /school/i.test(source)) return true;
  const domain = email.toLowerCase().split("@")[1] ?? "";
  return (
    /(^|\.)edu(\.[a-z]{2})?$/i.test(domain) ||
    /(^|\.)ac(\.[a-z]{2})$/i.test(domain) ||
    /(^|\.)school(\.[a-z]{2})?$/i.test(domain)
  );
}

/** Register an email for launch notifications. Idempotent, no account needed. */
export const join = mutation({
  args: {
    email: v.string(),
    source: v.optional(v.string()),
  },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) {
      throw new Error("Please enter a valid email address.");
    }

    // Rate limit: max 3 waitlist signups per minute per email
    // (prevents automated spam signups)
    if (!checkInMemoryRateLimit(`waitlist:${normalized}`, 3, 60_000)) {
      throw new Error("Too many attempts. Please try again in a minute.");
    }
    const existing = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();
    const total = await ctx.db.query("waitlist").collect();
    if (existing) {
      return {
        status: "already_registered" as const,
        position: total.length,
        createdAt: existing.createdAt,
      };
    }
    const createdAt = Date.now();
    await ctx.db.insert("waitlist", { email: normalized, source, createdAt });
    return { status: "registered" as const, position: total.length + 1, createdAt };
  },
});

/** Total number of people on the waitlist (drives social-proof counters). */
export const waitlistCount = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("waitlist").collect();
    return all.length;
  },
});

/**
 * Admin-only waitlist overview for the Zorbi portal: totals, growth and the
 * most recent signups, plus how many schools have registered on the
 * platform (schoolProfiles) so the team sees demand at a glance.
 */
export const adminStats = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const all = await ctx.db.query("waitlist").collect();
    const weekAgo = Date.now() - 7 * 86_400_000;
    const schools = await ctx.db.query("schoolProfiles").collect();
    const recent = all
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 30)
      .map((row) => ({
        email: row.email,
        source: row.source ?? null,
        createdAt: row.createdAt,
      }));
    return {
      total: all.length,
      thisWeek: all.filter((row) => row.createdAt >= weekAgo).length,
      schoolSignups: all.filter((row) =>
        looksLikeSchool(row.email, row.source),
      ).length,
      registeredSchools: schools.length,
      recent,
    };
  },
});
