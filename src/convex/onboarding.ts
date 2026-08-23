import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation } from "./_generated/server";
import {
  MAX_PRIMARY_SUBJECTS,
  ONBOARDING_XP,
  ONBOARDING_VERSION,
  levelForXp,
} from "../lib/onboarding";
import { awardXp } from "./lib/auth";

/**
 * Gamified student onboarding.
 *
 * Two server mutations:
 *  - saveOnboardingProgress — persists answers as the student moves through
 *    the wizard, so refreshing mid-onboarding never loses their answers.
 *  - completeOnboarding     — finalizes the profile, marks it completed and
 *    awards the +50 XP welcome reward. It is idempotent: onboarding can
 *    only be completed once, so XP is never awarded twice.
 *
 * Nothing here trusts client-side state for the XP or level — they are
 * computed and written server-side.
 */

const roleValidator = v.union(
  v.literal("student"),
  v.literal("teacher"),
  v.literal("school_admin"),
);

/** Drop undefined keys so db.patch only ever writes real values. */
function defined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) out[key] = value;
  }
  return out as Partial<T>;
}

/**
 * Persist partial onboarding answers. Every call patches only the fields
 * the wizard currently knows about, so answers accumulate safely across
 * refreshes. Throws a friendly error if anything fails — the client keeps
 * its local answers and offers a retry.
 */
export const saveOnboardingProgress = mutation({
  args: {
    onboardingRole: v.optional(roleValidator),
    schoolSlug: v.optional(v.string()),
    schoolName: v.optional(v.string()),
    className: v.optional(v.string()),
    subjects: v.optional(v.array(v.string())),
    primarySubjects: v.optional(v.array(v.string())),
    learningGoals: v.optional(v.array(v.string())),
    primaryGoal: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in to set up your Zorbi profile.");
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error("We couldn't find your account. Please sign in again.");
    }

    // Never let onboarding overwrite a completed profile.
    if (user.onboardingCompleted) {
      return user;
    }

    await ctx.db.patch(
      userId,
      defined({
        onboardingRole: args.onboardingRole,
        schoolSlug: args.schoolSlug,
        schoolName: args.schoolName,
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

/**
 * Finalize onboarding.
 *
 * - student: requires class, at least one subject and a primary goal.
 *   Awards ONBOARDING_XP and sets level 1 (New Learner) exactly once.
 * - teacher / school_admin: records the role and marks onboarding done so
 *   they are routed to the existing teacher/school flows, never the student
 *   wizard again. No XP (that reward is for the student experience).
 *
 * Returns the persisted user so the client can move straight to the
 * dashboard without a refetch.
 */
export const completeOnboarding = mutation({
  args: {
    onboardingRole: roleValidator,
    schoolSlug: v.optional(v.string()),
    schoolName: v.optional(v.string()),
    className: v.optional(v.string()),
    subjects: v.optional(v.array(v.string())),
    primarySubjects: v.optional(v.array(v.string())),
    learningGoals: v.optional(v.array(v.string())),
    primaryGoal: v.optional(v.string()),
    initialQuest: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in to complete your Zorbi profile.");
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error("We couldn't find your account. Please sign in again.");
    }

    // Idempotency guard — a returning user is never forced through
    // onboarding again, and XP is never double-awarded.
    if (user.onboardingCompleted) {
      return { status: "already_completed" as const, xpAwarded: 0, user };
    }

    const isStudent = args.onboardingRole === "student";

    if (isStudent) {
      if (!args.className) {
        throw new Error("Tell us what class you're in to finish setting up.");
      }
      if (!args.subjects || args.subjects.length === 0) {
        throw new Error("Pick at least one subject you're studying.");
      }
      if (!args.primaryGoal) {
        throw new Error("Choose your main learning goal to finish setting up.");
      }

      const primarySubjects =
        args.primarySubjects && args.primarySubjects.length > 0
          ? args.primarySubjects.slice(0, MAX_PRIMARY_SUBJECTS)
          : args.subjects.slice(0, MAX_PRIMARY_SUBJECTS);

      // First: update profile (before XP, so if XP fails we still have the data).
      await ctx.db.patch(userId, {
        onboardingRole: "student",
        schoolSlug: args.schoolSlug,
        schoolName: args.schoolName,
        className: args.className,
        subjects: args.subjects,
        primarySubjects,
        learningGoals: args.learningGoals ?? [],
        primaryGoal: args.primaryGoal,
        initialQuest: args.initialQuest,
        onboardingCompleted: true,
        onboardingVersion: ONBOARDING_VERSION,
        onboardingCompletedAt: Date.now(),
      });

      // Award XP through authoritative ledger — idempotent (sourceId prevents double-award).
      const xpAwarded = await awardXp(
        ctx,
        userId,
        ONBOARDING_XP,
        "Welcome bonus — onboarding completed",
        "onboarding",
        `onboarding:${userId}`,
      );

      const updated = await ctx.db.get(userId);
      return { status: "completed" as const, xpAwarded, user: updated };
    }

    // Teacher / school admin — routed to their own flows afterwards.
    await ctx.db.patch(userId, {
      onboardingRole: args.onboardingRole,
      onboardingCompleted: true,
      onboardingVersion: ONBOARDING_VERSION,
      onboardingCompletedAt: Date.now(),
    });

    const updated = await ctx.db.get(userId);
    return { status: "completed" as const, xpAwarded: 0, user: updated };
  },
});
