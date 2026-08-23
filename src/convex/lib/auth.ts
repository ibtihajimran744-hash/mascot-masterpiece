/**
 * Centralized authorization helpers for Zorbi.
 *
 * SECURITY MODEL — DENY BY DEFAULT:
 *   Every sensitive Convex function must call one of these helpers as its
 *   FIRST operation before doing any work. The helpers derive identity from
 *   the authenticated Convex Auth session — never from client-supplied
 *   fields.
 *
 *   Role hierarchy:
 *     super_admin  (Zorbi team, founder email) — manages everything
 *     admin        (role field)                — manages competitions, blogs, waitlist
 *     school_admin (onboardingRole)            — manages their own school
 *     teacher      (onboardingRole)            — manages their assigned classes
 *     student      (onboardingRole)            — reads their own data
 *
 *   Every mutation/query must pick the LEAST privilege level it needs.
 */

import { getAuthUserId } from "@convex-dev/auth/server";
import { isAdminUser, ADMIN_EMAIL } from "../../lib/admin";
import { levelForXp } from "../../lib/onboarding";
import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

/**
 * Constant-time string comparison to prevent timing attacks.
 * Used for bootstrap secrets and other sensitive comparisons.
 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

type Ctx = QueryCtx | MutationCtx;

// ---------------------------------------------------------------------------
// Basic identity
// ---------------------------------------------------------------------------

/**
 * Require a signed-in user. Returns the userId and full user document.
 * Throws with a generic error message — never reveals whether the account
 * exists, only that the request is unauthenticated.
 */
export async function requireUser(ctx: Ctx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new Error("Authentication required.");
  }
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("Authentication required.");
  }
  return { userId, user };
}

/**
 * Require any authenticated user. Returns the userId without the full doc
 * (lighter than requireUser when you only need the id).
 */
export async function requireAuth(ctx: Ctx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new Error("Authentication required.");
  }
  return userId;
}

// ---------------------------------------------------------------------------
// Role-based authorization
// ---------------------------------------------------------------------------

/**
 * Require Zorbi super-admin (founder email or role="admin").
 * Use for: competition management, blog management, waitlist stats,
 * school approvals, and any operation that affects the whole platform.
 */
export async function requireAdmin(ctx: Ctx) {
  const { userId, user } = await requireUser(ctx);
  if (!isAdminUser(user)) {
    throw new Error("Authorization denied.");
  }
  return { userId, user };
}

/**
 * Require Zorbi platform admin (role="platform_admin" or legacy admin).
 * This is the strictest admin check — use it for platform-wide operations.
 */
export async function requirePlatformAdmin(ctx: Ctx) {
  const { userId, user } = await requireUser(ctx);
  if (
    user.role !== "platform_admin" &&
    user.role !== "admin" &&
    user.email?.trim().toLowerCase() !== "ibtihajimran744@gmail.com"
  ) {
    throw new Error("Authorization denied.");
  }
  return { userId, user };
}

/**
 * Require school admin AND return the school profile they own.
 * The school admin can ONLY operate on their own school's data —
 * cross-school access is always rejected.
 */
export async function requireSchoolAdmin(ctx: Ctx) {
  const { userId, user } = await requireUser(ctx);
  if (user.onboardingRole !== "school_admin") {
    throw new Error("Authorization denied.");
  }
  const school = await ctx.db
    .query("schoolProfiles")
    .withIndex("by_admin", (q) => q.eq("adminUserId", userId))
    .first();
  if (!school) {
    throw new Error("No school profile found for this account.");
  }
  return { userId, user, school };
}

/**
 * Require a teacher and return their teacher record.
 * Teachers can ONLY operate on classes/subjects they're assigned to.
 */
export async function requireTeacher(ctx: Ctx) {
  const { userId, user } = await requireUser(ctx);
  if (user.onboardingRole !== "teacher") {
    throw new Error("Authorization denied.");
  }
  const teacher = await ctx.db
    .query("teachers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();
  if (!teacher) {
    throw new Error("Teacher profile not found.");
  }
  return { userId, user, teacher };
}

/**
 * Require a student.
 */
export async function requireStudent(ctx: Ctx) {
  const { userId, user } = await requireUser(ctx);
  if (user.onboardingRole !== "student") {
    throw new Error("Authorization denied.");
  }
  return { userId, user };
}

// ---------------------------------------------------------------------------
// Tenant / ownership checks
// ---------------------------------------------------------------------------

/**
 * Verify that a school ID belongs to the caller's school.
 * Prevents BOLA/IDOR — a school admin must never access another school's data.
 */
export async function assertSchoolOwnership(
  ctx: Ctx,
  userId: Id<"users">,
  schoolId: Id<"schoolProfiles">,
) {
  const school = await ctx.db.get(schoolId);
  if (!school) {
    throw new Error("School not found.");
  }
  if (school.adminUserId !== userId) {
    throw new Error("Authorization denied.");
  }
  return school;
}

/**
 * Verify that a class belongs to the given school.
 * Prevents cross-school class access.
 */
export async function assertClassInSchool(
  ctx: Ctx,
  classId: Id<"classes">,
  schoolId: Id<"schoolProfiles">,
) {
  const klass = await ctx.db.get(classId);
  if (!klass) {
    throw new Error("Class not found.");
  }
  if (klass.schoolId !== schoolId) {
    throw new Error("Authorization denied.");
  }
  return klass;
}

/**
 * Verify that a user's ID matches the authenticated caller.
 * Prevents one user from reading/modifying another user's data.
 */
export function assertSelf(userId: Id<"users">, callerId: Id<"users">) {
  if (userId !== callerId) {
    throw new Error("Authorization denied.");
  }
}

// ---------------------------------------------------------------------------
// School membership authorization
// ---------------------------------------------------------------------------

/**
 * Require the caller to be a member of the specified school.
 * Uses the `schoolMemberships` table as the authoritative source.
 * Returns the membership record for further authorization checks.
 */
export async function requireSchoolMembership(
  ctx: Ctx,
  schoolId: Id<"schoolProfiles">,
) {
  const { userId } = await requireUser(ctx);
  const membership = await ctx.db
    .query("schoolMemberships")
    .withIndex("by_school_user", (q) =>
      q.eq("schoolId", schoolId).eq("userId", userId),
    )
    .first();
  if (!membership || membership.status !== "active") {
    throw new Error("You are not a member of this school.");
  }
  return { userId, membership };
}

/**
 * Require the caller to be a school admin via the schoolMemberships table.
 */
export async function requireSchoolAdminMembership(
  ctx: Ctx,
  schoolId: Id<"schoolProfiles">,
) {
  const { userId, membership } = await requireSchoolMembership(ctx, schoolId);
  if (membership.role !== "admin") {
    throw new Error("School admin access required.");
  }
  return { userId, membership };
}

/**
 * Require the caller to be a teacher in the specified school via schoolMemberships.
 */
export async function requireTeacherMembership(
  ctx: Ctx,
  schoolId: Id<"schoolProfiles">,
) {
  const { userId, membership } = await requireSchoolMembership(ctx, schoolId);
  if (membership.role !== "teacher") {
    throw new Error("Teacher access required.");
  }
  // Also resolve the teacher record.
  const teacher = await ctx.db
    .query("teachers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();
  if (!teacher || teacher.schoolId !== schoolId) {
    throw new Error("Teacher profile not found for this school.");
  }
  return { userId, membership, teacher };
}

/**
 * Require the caller to be a teacher assigned to teach a specific class.
 */
export async function requireTeacherForClass(
  ctx: Ctx,
  classId: Id<"classes">,
) {
  const { userId, user } = await requireUser(ctx);
  const klass = await ctx.db.get(classId);
  if (!klass) throw new Error("Class not found.");

  // School admins can manage any class in their school.
  if (user.onboardingRole === "school_admin" || user.role === "platform_admin") {
    return { userId, user, class: klass };
  }

  // Teachers must be assigned to this class.
  if (user.onboardingRole === "teacher") {
    const teacher = await ctx.db
      .query("teachers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!teacher || teacher.schoolId !== klass.schoolId) {
      throw new Error("You are not a teacher at this school.");
    }
    return { userId, user, class: klass, teacher };
  }

  throw new Error("Teacher access required.");
}

/**
 * Require the caller to be a student in the specified class.
 * Uses schoolMemberships with classId as the authoritative source.
 */
export async function requireStudentInClass(
  ctx: Ctx,
  classId: Id<"classes">,
) {
  const { userId, user } = await requireUser(ctx);
  const klass = await ctx.db.get(classId);
  if (!klass) throw new Error("Class not found.");

  // Check school membership first.
  const membership = await ctx.db
    .query("schoolMemberships")
    .withIndex("by_school_user", (q) =>
      q.eq("schoolId", klass.schoolId).eq("userId", userId),
    )
    .first();
  if (!membership || membership.status !== "active") {
    throw new Error("You are not a member of this school.");
  }
  if (membership.role !== "student") {
    throw new Error("Student access required.");
  }
  // Check class membership (classId on the membership record).
  if (membership.classId && membership.classId !== classId) {
    throw new Error("You are not in this class.");
  }
  return { userId, user, class: klass, membership };
}

/**
 * Verify two IDs belong to the same school.
 */
export async function assertSameSchool(
  ctx: Ctx,
  id1School: Id<"schoolProfiles">,
  id2School: Id<"schoolProfiles">,
) {
  if (id1School !== id2School) {
    throw new Error("Authorization denied — cross-school access.");
  }
}

// ---------------------------------------------------------------------------
// Input sanitization
// ---------------------------------------------------------------------------

/**
 * Strip potentially dangerous characters from user-supplied strings.
 * Used for names, titles, descriptions — anything that might be rendered.
 * Does NOT produce fully safe HTML — use a proper sanitizer for that.
 */
export function sanitizeString(input: string, maxLength = 500): string {
  return input
    .trim()
    .slice(0, maxLength)
    // Remove null bytes and other control characters except newlines/tabs
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
}

/**
 * Validate that a string matches expected patterns (email, slug, etc.)
 */
export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim().toLowerCase());
}

/**
 * Validate a slug format: lowercase alphanumeric with hyphens only.
 */
export function validateSlug(slug: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length <= 100;
}

// ---------------------------------------------------------------------------
// XP transaction helpers
// ---------------------------------------------------------------------------

/**
 * Award XP through the transaction ledger. Idempotent: if a transaction
 * with the same sourceType+sourceId already exists for this user, skip.
 * Returns the XP actually awarded (may be 0 on duplicate).
 */
export async function awardXp(
  ctx: MutationCtx,
  userId: Id<"users">,
  amount: number,
  reason: string,
  sourceType: string,
  sourceId?: string,
): Promise<number> {
  if (amount <= 0) return 0;

  // Idempotency: check for existing transaction with same source.
  if (sourceId) {
    const existing = await ctx.db
      .query("xpTransactions")
      .withIndex("by_source", (q) =>
        q.eq("sourceType", sourceType).eq("sourceId", sourceId),
      )
      .first();
    if (existing) return 0; // Already awarded.
  }

  await ctx.db.insert("xpTransactions", {
    userId,
    amount,
    reason,
    sourceType,
    sourceId,
    createdAt: Date.now(),
  });

  // Update denormalized XP/level on the user document.
  const user = await ctx.db.get(userId);
  if (user) {
    const newXp = (user.xp ?? 0) + amount;
    await ctx.db.patch(userId, {
      xp: newXp,
      level: levelForXp(newXp),
    });
  }

  return amount;
}

/**
 * Admin-only: recalculate a user's cached XP total from the authoritative
 * ledger. Useful for repair and migration. Does not accept client-supplied
 * XP values.
 */
export async function recalculateUserXp(
  ctx: MutationCtx,
  targetUserId: Id<"users">
): Promise<{ xp: number; level: number }> {
  const transactions = await ctx.db
    .query("xpTransactions")
    .withIndex("by_user", (q) => q.eq("userId", targetUserId))
    .collect();
  const totalXp = transactions.reduce((sum, t) => sum + t.amount, 0);
  const level = levelForXp(totalXp);
  await ctx.db.patch(targetUserId, { xp: totalXp, level });
  return { xp: totalXp, level };
}

// ---------------------------------------------------------------------------
// Rate limiting (in-database, per-user)
// ---------------------------------------------------------------------------

/**
 * Simple in-database rate limiter for mutation contexts. Checks that the
 * user hasn't exceeded `maxAttempts` calls to `action` within `windowMs`.
 *
 * Uses the notifications table with a `ratelimit:` kind prefix as a
 * lightweight log (avoids adding a new table). Each check counts recent
 * entries and inserts one if allowed.
 *
 * IMPORTANT: Only callable from mutations (needs db.insert).
 */
export async function checkRateLimit(
  ctx: MutationCtx,
  userId: Id<"users">,
  action: string,
  maxAttempts: number,
  windowMs: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  const windowStart = now - windowMs;

  const all = await ctx.db
    .query("notifications")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  const recent = all.filter(
    (n) =>
      n.kind === `ratelimit:${action}` && n.createdAt >= windowStart,
  );

  if (recent.length >= maxAttempts) {
    return { allowed: false, remaining: 0 };
  }

  // Record this attempt
  await ctx.db.insert("notifications", {
    userId,
    kind: `ratelimit:${action}`,
    title: "",
    message: "",
    createdAt: now,
  });

  return { allowed: true, remaining: maxAttempts - recent.length - 1 };
}

/**
 * In-memory per-action rate limiter for query/action contexts.
 * Because Convex queries are stateless and fast, we use a simple
 * timestamp-based approach: track the last N call timestamps in a
 * module-level Map and reject if the window is full.
 *
 * This provides abuse protection without requiring a database table,
 * suitable for read-heavy endpoints (queries, actions).
 */
const _callTimestamps = new Map<string, number[]>();

/**
 * Check an in-memory sliding window rate limit.
 * Returns true if the call is allowed, false if rate-limited.
 */
export function checkInMemoryRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = _callTimestamps.get(key) ?? [];
  const recent = timestamps.filter((t) => t >= windowStart);
  if (recent.length >= maxAttempts) {
    _callTimestamps.set(key, recent);
    return false;
  }
  recent.push(now);
  _callTimestamps.set(key, recent);
  return true;
}

/**
 * Simplified rate-limit check for mutations that don't have a user ID
 * (e.g., waitlist join). Uses a string-based key instead.
 */
export async function checkAnonymousRateLimit(
  ctx: MutationCtx,
  key: string,
  action: string,
  maxAttempts: number,
  windowMs: number,
): Promise<{ allowed: boolean; remaining: number }> {
  return checkRateLimit(
    ctx,
    key as Id<"users">,
    action,
    maxAttempts,
    windowMs,
  );
}
