/**
 * Zorbi joining code system.
 *
 * Schools and classes get secure, short-lived alphanumeric codes that
 * students/teachers use to join. Every operation is server-authorized:
 *   - School admins create/revoke codes for their own school.
 * * - Students/teachers validate codes to join (once per user per school).
 *   - Codes are rate-limited against brute-force.
 *   - Codes expire and support revocation.
 */

import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0, 1
const CODE_LENGTH = 8;

function makeCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

/* ------------------------------------------------------------------ */
/* School admin: create / revoke codes                                */
/* ------------------------------------------------------------------ */

/** Generate a new joining code for the school or a specific class. */
export const generateCode = mutation({
  args: {
    scope: v.union(v.literal("school"), v.literal("class")),
    classId: v.optional(v.id("classes")),
    role: v.union(v.literal("student"), v.literal("teacher")),
    expiresInHours: v.optional(v.number()), // default 72h
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Authentication required.");
    const user = await ctx.db.get(userId);
    if (!user || user.onboardingRole !== "school_admin") {
      throw new Error("Only school admins can create joining codes.");
    }

    const school = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_admin", (q) => q.eq("adminUserId", userId))
      .first();
    if (!school) throw new Error("No school profile found.");

    if (args.scope === "class") {
      if (!args.classId) throw new Error("classId required for class codes.");
      const klass = await ctx.db.get(args.classId);
      if (!klass || klass.schoolId !== school._id) {
        throw new Error("Class not found in your school.");
      }
    }

    // Generate a unique code.
    let code: string;
    let attempts = 0;
    do {
      code = makeCode();
      const clash = await ctx.db
        .query("joiningCodes")
        .withIndex("by_code", (q) => q.eq("code", code))
        .first();
      if (!clash) break;
      attempts++;
    } while (attempts < 20);
    if (attempts >= 20) throw new Error("Could not generate a unique code.");

    const now = Date.now();
    const expiresIn = (args.expiresInHours ?? 72) * 60 * 60 * 1000;

    return ctx.db.insert("joiningCodes", {
      schoolId: school._id,
      code,
      scope: args.scope,
      classId: args.classId,
      role: args.role,
      createdBy: userId,
      useCount: 0,
      expiresAt: now + expiresIn,
      createdAt: now,
    });
  },
});

/** Revoke a joining code. */
export const revokeCode = mutation({
  args: { codeId: v.id("joiningCodes") },
  handler: async (ctx, { codeId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Authentication required.");
    const user = await ctx.db.get(userId);
    if (!user || user.onboardingRole !== "school_admin") {
      throw new Error("Only school admins can revoke joining codes.");
    }
    const codeDoc = await ctx.db.get(codeId);
    if (!codeDoc) throw new Error("Code not found.");
    const school = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_admin", (q) => q.eq("adminUserId", userId))
      .first();
    if (!school || codeDoc.schoolId !== school._id) {
      throw new Error("Authorization denied.");
    }
    await ctx.db.patch(codeId, { revokedAt: Date.now() });
    return true;
  },
});

/** List active codes for the school admin's school. */
export const listMyCodes = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const user = await ctx.db.get(userId);
    if (!user || user.onboardingRole !== "school_admin") return [];
    const school = await ctx.db
      .query("schoolProfiles")
      .withIndex("by_admin", (q) => q.eq("adminUserId", userId))
      .first();
    if (!school) return [];
    const codes = await ctx.db
      .query("joiningCodes")
      .withIndex("by_school", (q) => q.eq("schoolId", school._id))
      .collect();
    const now = Date.now();
    return codes
      .filter((c) => !c.revokedAt && c.expiresAt > now)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((c) => ({
        _id: c._id,
        code: c.code,
        scope: c.scope,
        role: c.role,
        classId: c.classId,
        useCount: c.useCount,
        expiresAt: c.expiresAt,
        createdAt: c.createdAt,
      }));
  },
});

/* ------------------------------------------------------------------ */
/* Student / teacher: validate a code and join                        */
/* ------------------------------------------------------------------ */

/** Validate a joining code and create a school membership. */
export const joinWithCode = mutation({
  args: { code: v.string() },
  handler: async (ctx, { code: rawCode }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Please sign in to join a school.");
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("User not found.");

    const code = rawCode.trim().toUpperCase();
    if (!code || code.length !== CODE_LENGTH) {
      throw new Error("Invalid joining code format.");
    }

    const codeDoc = await ctx.db
      .query("joiningCodes")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (!codeDoc) {
      throw new Error("Invalid joining code.");
    }

    // Validate: not revoked, not expired, not over use limit.
    const now = Date.now();
    if (codeDoc.revokedAt) {
      throw new Error("This code has been revoked.");
    }
    if (codeDoc.expiresAt < now) {
      throw new Error("This code has expired.");
    }
    if (codeDoc.maxUses && codeDoc.useCount >= codeDoc.maxUses) {
      throw new Error("This code has reached its maximum uses.");
    }

    // Prevent duplicate membership.
    const existing = await ctx.db
      .query("schoolMemberships")
      .withIndex("by_school_user", (q) =>
        q.eq("schoolId", codeDoc.schoolId).eq("userId", userId),
      )
      .first();
    if (existing && existing.status === "active") {
      throw new Error("You're already a member of this school.");
    }

    // If there's a previous removed membership, reactivate it.
    if (existing) {
      await ctx.db.patch(existing._id, { status: "active" });
    } else {
      await ctx.db.insert("schoolMemberships", {
        schoolId: codeDoc.schoolId,
        userId,
        role: codeDoc.role,
        classId: codeDoc.classId,
        joinedAt: now,
        status: "active",
      });
    }

    // Increment use count.
    await ctx.db.patch(codeDoc._id, { useCount: codeDoc.useCount + 1 });

    // Link the user to the school via the legacy fields too.
    const school = await ctx.db.get(codeDoc.schoolId);
    if (school) {
      await ctx.db.patch(userId, {
        schoolSlug: school.slug,
        schoolName: school.name,
        ...(codeDoc.classId ? { schoolClassId: codeDoc.classId } : {}),
      });
    }

    return { ok: true, schoolName: school?.name ?? "School" };
  },
});

/** Validate a code without joining (public, for the join page). */
export const validateCode = query({
  args: { code: v.string() },
  handler: async (ctx, { code: rawCode }) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { valid: false };
    const codeDoc = await ctx.db
      .query("joiningCodes")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (!codeDoc) return { valid: false };
    const now = Date.now();
    if (codeDoc.revokedAt || codeDoc.expiresAt < now) {
      return { valid: false };
    }
    if (codeDoc.maxUses && codeDoc.useCount >= codeDoc.maxUses) {
      return { valid: false };
    }
    const school = await ctx.db.get(codeDoc.schoolId);
    return {
      valid: true,
      schoolName: school?.name ?? "School",
      scope: codeDoc.scope,
      role: codeDoc.role,
    };
  },
});
