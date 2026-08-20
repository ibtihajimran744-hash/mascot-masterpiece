/**
 * School waitlist — public application form + admin management.
 *
 * Security model:
 *   - apply: public (no auth required), rate-limited, dedupes by email.
 *   - getStatus: public (by referenceId) — shows status only, no sensitive data.
 *   - admin* functions: require admin auth server-side.
 */

import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { isAdminUser } from "../lib/admin";
import { checkInMemoryRateLimit } from "./lib/auth";
import { sanitizeString } from "./lib/auth";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateReferenceId(): string {
  const year = new Date().getFullYear();
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `ZW-${year}-${random}`;
}

async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("Authentication required.");
  const user = await ctx.db.get(userId);
  if (!user || !isAdminUser(user)) {
    throw new Error("Authorization denied.");
  }
  return user;
}

// ---------------------------------------------------------------------------
// Public: Apply to the school waitlist
// ---------------------------------------------------------------------------

export const apply = mutation({
  args: {
    schoolName: v.string(),
    schoolType: v.string(),
    city: v.string(),
    country: v.string(),
    website: v.optional(v.string()),
    numberOfStudents: v.number(),
    contactName: v.string(),
    contactRole: v.string(),
    contactEmail: v.string(),
    contactPhone: v.optional(v.string()),
    helpWith: v.string(),
    message: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const email = args.contactEmail.trim().toLowerCase();

    // Input validation
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please enter a valid email address.");
    }
    if (args.schoolName.trim().length < 2) {
      throw new Error("Please enter your school name.");
    }
    if (args.contactName.trim().length < 2) {
      throw new Error("Please enter the contact person's name.");
    }
    if (args.numberOfStudents < 1 || args.numberOfStudents > 100000) {
      throw new Error("Please enter a valid number of students.");
    }

    // Rate limit: max 3 applications per email per 10 minutes
    if (!checkInMemoryRateLimit(`school-wl:${email}`, 3, 10 * 60_000)) {
      throw new Error("Too many attempts. Please try again later.");
    }

    // Dedup: same email can't apply twice
    const existing = await ctx.db
      .query("schoolWaitlist")
      .withIndex("by_email", (q) => q.eq("contactEmail", email))
      .first();
    if (existing) {
      return {
        status: "already_applied" as const,
        referenceId: existing.referenceId,
      };
    }

    const now = Date.now();
    const referenceId = generateReferenceId();

    const id = await ctx.db.insert("schoolWaitlist", {
      referenceId,
      schoolName: sanitizeString(args.schoolName, 200),
      schoolType: sanitizeString(args.schoolType, 50),
      city: sanitizeString(args.city, 100),
      country: sanitizeString(args.country, 100),
      website: args.website?.trim() || undefined,
      numberOfStudents: args.numberOfStudents,
      contactName: sanitizeString(args.contactName, 200),
      contactRole: sanitizeString(args.contactRole, 100),
      contactEmail: email,
      contactPhone: args.contactPhone?.trim() || undefined,
      helpWith: sanitizeString(args.helpWith, 1000),
      message: args.message ? sanitizeString(args.message, 2000) : undefined,
      status: "pending",
      statusHistory: [{ status: "pending", changedAt: now }],
      createdAt: now,
      updatedAt: now,
    });

    return { status: "submitted" as const, referenceId, id };
  },
});

// ---------------------------------------------------------------------------
// Public: Check application status by reference ID
// ---------------------------------------------------------------------------

export const getStatus = query({
  args: { referenceId: v.string() },
  handler: async (ctx, { referenceId }) => {
    const id = referenceId.trim().toUpperCase();
    if (!id || id.length < 5) return null;

    const app = await ctx.db
      .query("schoolWaitlist")
      .withIndex("by_reference", (q) => q.eq("referenceId", id))
      .first();
    if (!app) return null;

    // Return only safe fields — no internal notes, no contact details
    return {
      referenceId: app.referenceId,
      schoolName: app.schoolName,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
    };
  },
});

// ---------------------------------------------------------------------------
// Admin: List all applications with filters
// ---------------------------------------------------------------------------

export const adminListApplications = query({
  args: {
    status: v.optional(v.string()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, { status, search }) => {
    await requireAdmin(ctx);

    let apps = await ctx.db.query("schoolWaitlist").collect();

    if (status && status !== "all") {
      apps = apps.filter((a) => a.status === status);
    }

    if (search) {
      const q = search.toLowerCase();
      apps = apps.filter(
        (a) =>
          a.schoolName.toLowerCase().includes(q) ||
          a.contactEmail.toLowerCase().includes(q) ||
          a.contactName.toLowerCase().includes(q) ||
          a.city.toLowerCase().includes(q) ||
          a.country.toLowerCase().includes(q) ||
          a.referenceId.toLowerCase().includes(q),
      );
    }

    return apps
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((a) => ({
        _id: a._id,
        referenceId: a.referenceId,
        schoolName: a.schoolName,
        schoolType: a.schoolType,
        city: a.city,
        country: a.country,
        numberOfStudents: a.numberOfStudents,
        contactName: a.contactName,
        contactEmail: a.contactEmail,
        contactRole: a.contactRole,
        helpWith: a.helpWith,
        message: a.message,
        website: a.website,
        status: a.status,
        internalNotes: a.internalNotes,
        statusHistory: a.statusHistory,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
      }));
  },
});

// ---------------------------------------------------------------------------
// Admin: Update application status
// ---------------------------------------------------------------------------

export const adminUpdateStatus = mutation({
  args: {
    applicationId: v.id("schoolWaitlist"),
    status: v.union(
      v.literal("pending"),
      v.literal("under_review"),
      v.literal("contacted"),
      v.literal("approved"),
      v.literal("pilot"),
      v.literal("rejected"),
    ),
    note: v.optional(v.string()),
  },
  handler: async (ctx, { applicationId, status, note }) => {
    await requireAdmin(ctx);

    const app = await ctx.db.get(applicationId);
    if (!app) throw new Error("Application not found.");

    const now = Date.now();
    await ctx.db.patch(applicationId, {
      status,
      internalNotes: note !== undefined ? sanitizeString(note, 2000) : app.internalNotes,
      updatedAt: now,
      statusHistory: [
        ...app.statusHistory,
        { status, changedAt: now, note: note ? sanitizeString(note, 500) : undefined },
      ],
    });

    return { ok: true };
  },
});

// ---------------------------------------------------------------------------
// Admin: Application stats for the dashboard
// ---------------------------------------------------------------------------

export const adminStats = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const all = await ctx.db.query("schoolWaitlist").collect();
    const weekAgo = Date.now() - 7 * 86_400_000;

    return {
      total: all.length,
      pending: all.filter((a) => a.status === "pending").length,
      underReview: all.filter((a) => a.status === "under_review").length,
      contacted: all.filter((a) => a.status === "contacted").length,
      approved: all.filter((a) => a.status === "approved").length,
      pilot: all.filter((a) => a.status === "pilot").length,
      rejected: all.filter((a) => a.status === "rejected").length,
      thisWeek: all.filter((a) => a.createdAt >= weekAgo).length,
      totalStudents: all.reduce((sum, a) => sum + a.numberOfStudents, 0),
    };
  },
});
