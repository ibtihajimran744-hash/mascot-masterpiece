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

export const roleValidator = v.union(
  v.literal("student"),
  v.literal("parent"),
  v.literal("teacher"),
  v.literal("school_admin"),
  v.literal("counsellor"),
  v.literal("other"),
);

/** Drop undefined keys so db.patch only ever writes real values. */
function defined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) out[key] = value;
  }
  return out as Partial<T>;
}

const sharedArgs = {
  name: v.optional(v.string()),
  country: v.optional(v.string()),
  city: v.optional(v.string()),
  educationLevel: v.optional(v.string()),
  classOrYear: v.optional(v.string()),
  biggestChallenge: v.optional(v.string()),
  studyInterests: v.optional(v.array(v.string())),
  targetCountries: v.optional(v.array(v.string())),
  referralCode: v.optional(v.string()),
  phone: v.optional(v.string()),

  // Parent-specific
  childName: v.optional(v.string()),
  childSchool: v.optional(v.string()),
  childEducationLevel: v.optional(v.string()),
  childClass: v.optional(v.string()),
  childrenCount: v.optional(v.number()),
  biggestConcern: v.optional(v.string()),

  // Teacher-specific
  teachingRole: v.optional(v.string()),
  subjectsTaught: v.optional(v.array(v.string())),
  educationLevelsTaught: v.optional(v.array(v.string())),
  studentsTaughtCount: v.optional(v.number()),
  yearsExperience: v.optional(v.number()),
  institutionName: v.optional(v.string()),
  institutionWebsite: v.optional(v.string()),

  // School admin-specific
  institutionRole: v.optional(v.string()),
  institutionType: v.optional(v.string()),
  institutionAddress: v.optional(v.string()),
  curriculum: v.optional(v.string()),
  educationLevelsOffered: v.optional(v.array(v.string())),
  studentCount: v.optional(v.number()),
  teachingStaffCount: v.optional(v.number()),
  totalStaffCount: v.optional(v.number()),
  staffRoleCategories: v.optional(v.array(v.string())),
  schoolContactEmail: v.optional(v.string()),
  schoolGoals: v.optional(v.string()),
  institutionalChallenge: v.optional(v.string()),
  preferredSlug: v.optional(v.string()),
  schoolDescription: v.optional(v.string()),
  foundingPartnerInterest: v.optional(v.boolean()),

  // Counsellor-specific
  organizationName: v.optional(v.string()),
  organizationWebsite: v.optional(v.string()),
  counsellingArea: v.optional(v.string()),
  studentsSupportedCount: v.optional(v.number()),
  targetRegions: v.optional(v.array(v.string())),

  // Other-specific
  educationRelationship: v.optional(v.string()),
  joinReason: v.optional(v.string()),
};

/**
 * Persist partial onboarding answers. Every call patches only the fields
 * the wizard currently knows about, so answers accumulate safely across
 * refreshes.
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
    ...sharedArgs,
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

    // Never let onboarding overwrite an already completed profile unless explicitly updating
    if (user.onboardingCompleted) {
      return user;
    }

    const patchData: Record<string, unknown> = {
      onboardingRole: args.onboardingRole,
      schoolSlug: args.schoolSlug,
      schoolName: args.schoolName || args.institutionName,
      className: args.className || args.classOrYear,
      classOrYear: args.classOrYear || args.className,
      subjects: args.subjects,
      primarySubjects: args.primarySubjects,
      learningGoals: args.learningGoals,
      primaryGoal: args.primaryGoal,
      name: args.name,
      country: args.country,
      city: args.city,
      educationLevel: args.educationLevel,
      biggestChallenge: args.biggestChallenge,
      studyInterests: args.studyInterests,
      targetCountries: args.targetCountries,
      referralCode: args.referralCode,
      phone: args.phone,
      childName: args.childName,
      childSchool: args.childSchool,
      childEducationLevel: args.childEducationLevel,
      childClass: args.childClass,
      childrenCount: args.childrenCount,
      biggestConcern: args.biggestConcern,
      teachingRole: args.teachingRole,
      subjectsTaught: args.subjectsTaught,
      educationLevelsTaught: args.educationLevelsTaught,
      studentsTaughtCount: args.studentsTaughtCount,
      yearsExperience: args.yearsExperience,
      institutionName: args.institutionName || args.schoolName,
      institutionWebsite: args.institutionWebsite,
      institutionRole: args.institutionRole,
      institutionType: args.institutionType,
      institutionAddress: args.institutionAddress,
      curriculum: args.curriculum,
      educationLevelsOffered: args.educationLevelsOffered,
      studentCount: args.studentCount,
      teachingStaffCount: args.teachingStaffCount,
      totalStaffCount: args.totalStaffCount,
      staffRoleCategories: args.staffRoleCategories,
      schoolContactEmail: args.schoolContactEmail,
      schoolGoals: args.schoolGoals,
      institutionalChallenge: args.institutionalChallenge,
      preferredSlug: args.preferredSlug,
      schoolDescription: args.schoolDescription,
      foundingPartnerInterest: args.foundingPartnerInterest,
      organizationName: args.organizationName,
      organizationWebsite: args.organizationWebsite,
      counsellingArea: args.counsellingArea,
      studentsSupportedCount: args.studentsSupportedCount,
      targetRegions: args.targetRegions,
      educationRelationship: args.educationRelationship,
      joinReason: args.joinReason,
    };

    await ctx.db.patch(userId, defined(patchData));

    const updated = await ctx.db.get(userId);
    return updated;
  },
});

/**
 * Finalize onboarding.
 * Validates role-specific requirements, writes to users table, links with
 * waitlist, processes referrals, sets up school application if needed, and
 * marks onboardingCompleted: true.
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
    ...sharedArgs,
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

    // Every authenticated profile must contain the shared identity fields.
    // The UI validates these too, but the server must remain the final gate.
    const requireText = (value: unknown, label: string) => {
      if (typeof value !== "string" || value.trim().length === 0) {
        throw new Error(`Please provide ${label}.`);
      }
    };
    const requireList = (value: unknown, label: string) => {
      if (!Array.isArray(value) || value.length === 0) {
        throw new Error(`Please select at least one ${label}.`);
      }
    };

    requireText(args.name, "your full name");
    requireText(args.country, "your country");
    requireText(args.city, "your city");

    // Role-specific validation. Keep this list aligned with RoleSteps.tsx.
    if (args.onboardingRole === "student") {
      requireText(args.className || args.classOrYear, "your class or year");
      requireList(args.subjects, "subject");
      requireList(args.primarySubjects ?? args.subjects, "main subject");
      requireList(args.learningGoals, "learning goal");
      requireText(args.primaryGoal, "your primary learning goal");
      requireText(args.biggestChallenge, "your biggest academic challenge");
      requireList(args.studyInterests, "study interest");
      requireList(args.targetCountries, "target country or region");
    } else if (args.onboardingRole === "parent") {
      requireText(args.childName, "your child's name or identifier");
      requireText(args.childSchool, "your child's school");
      requireText(args.childEducationLevel, "your child's education level");
      requireText(args.childClass, "your child's class or grade");
      if (!args.childrenCount || args.childrenCount < 1) throw new Error("Please enter the number of children.");
      requireList(args.learningGoals, "main goal");
      requireText(args.primaryGoal, "your primary goal");
      requireText(args.biggestConcern, "your biggest academic concern");
    } else if (args.onboardingRole === "teacher") {
      requireText(args.institutionName, "your school or institution");
      requireText(args.teachingRole, "your teaching role");
      requireList(args.subjectsTaught, "subject taught");
      requireList(args.educationLevelsTaught, "education level taught");
      if (args.studentsTaughtCount === undefined || args.studentsTaughtCount < 1) throw new Error("Please enter the approximate number of students you teach.");
      if (args.yearsExperience === undefined || args.yearsExperience < 0) throw new Error("Please enter your years of experience.");
      requireText(args.primaryGoal, "your primary teaching goal");
      requireText(args.biggestChallenge, "your biggest teaching challenge");
    } else if (args.onboardingRole === "school_admin") {
      requireText(args.schoolName || args.institutionName, "your school or institution name");
      requireText(args.institutionRole, "your role at the institution");
      requireText(args.institutionType, "your institution type");
      requireText(args.institutionAddress, "your institution's full address");
      requireText(args.curriculum, "your curriculum or education board");
      requireList(args.educationLevelsOffered, "education level offered");
      if (args.studentCount === undefined || args.studentCount < 1) throw new Error("Please enter the number of students.");
      if (args.teachingStaffCount === undefined || args.teachingStaffCount < 1) throw new Error("Please enter the number of teaching staff.");
      if (args.totalStaffCount === undefined || args.totalStaffCount < 1) throw new Error("Please enter the total staff count.");
      requireList(args.staffRoleCategories, "staff department");
      requireText(args.schoolContactEmail, "the school's official contact email");
      if (!args.schoolContactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(args.schoolContactEmail.trim())) throw new Error("Please enter a valid school contact email.");
      requireText(args.schoolGoals, "your school's goals");
      requireText(args.institutionalChallenge, "your institution's biggest challenge");
      requireText(args.preferredSlug, "your preferred school URL slug");
      requireText(args.schoolDescription, "your public school description");
    } else if (args.onboardingRole === "counsellor") {
      requireText(args.organizationName, "your organization or practice name");
      requireText(args.counsellingArea, "your counselling area");
      if (args.studentsSupportedCount === undefined || args.studentsSupportedCount < 1) throw new Error("Please enter the number of students you support.");
      requireList(args.targetRegions, "target country or region");
      requireText(args.primaryGoal, "your primary counselling goal");
      requireText(args.biggestChallenge, "your biggest counselling challenge");
    } else if (args.onboardingRole === "other") {
      requireText(args.educationRelationship, "your relationship to education");
      requireText(args.joinReason, "why you are joining Zorbi");
      requireText(args.primaryGoal, "your goal on Zorbi");
    }

    const primarySubjects =
      args.primarySubjects && args.primarySubjects.length > 0
        ? args.primarySubjects.slice(0, MAX_PRIMARY_SUBJECTS)
        : args.subjects?.slice(0, MAX_PRIMARY_SUBJECTS);

    const patchData: Record<string, unknown> = {
      name: args.name || user.name,
      onboardingRole: args.onboardingRole,
      schoolSlug: args.schoolSlug,
      schoolName: args.schoolName || args.institutionName,
      className: args.className || args.classOrYear,
      classOrYear: args.classOrYear || args.className,
      subjects: args.subjects,
      primarySubjects,
      learningGoals: args.learningGoals ?? [],
      primaryGoal: args.primaryGoal,
      initialQuest: args.initialQuest,
      country: args.country,
      city: args.city,
      educationLevel: args.educationLevel,
      biggestChallenge: args.biggestChallenge,
      studyInterests: args.studyInterests,
      targetCountries: args.targetCountries,
      referralCode: args.referralCode,
      phone: args.phone,
      childName: args.childName,
      childSchool: args.childSchool,
      childEducationLevel: args.childEducationLevel,
      childClass: args.childClass,
      childrenCount: args.childrenCount,
      biggestConcern: args.biggestConcern,
      teachingRole: args.teachingRole,
      subjectsTaught: args.subjectsTaught,
      educationLevelsTaught: args.educationLevelsTaught,
      studentsTaughtCount: args.studentsTaughtCount,
      yearsExperience: args.yearsExperience,
      institutionName: args.institutionName || args.schoolName,
      institutionWebsite: args.institutionWebsite,
      institutionRole: args.institutionRole,
      institutionType: args.institutionType,
      institutionAddress: args.institutionAddress,
      curriculum: args.curriculum,
      educationLevelsOffered: args.educationLevelsOffered,
      studentCount: args.studentCount,
      teachingStaffCount: args.teachingStaffCount,
      totalStaffCount: args.totalStaffCount,
      staffRoleCategories: args.staffRoleCategories,
      schoolContactEmail: args.schoolContactEmail,
      schoolGoals: args.schoolGoals,
      institutionalChallenge: args.institutionalChallenge,
      preferredSlug: args.preferredSlug,
      schoolDescription: args.schoolDescription,
      foundingPartnerInterest: args.foundingPartnerInterest,
      organizationName: args.organizationName,
      organizationWebsite: args.organizationWebsite,
      counsellingArea: args.counsellingArea,
      studentsSupportedCount: args.studentsSupportedCount,
      targetRegions: args.targetRegions,
      educationRelationship: args.educationRelationship,
      joinReason: args.joinReason,
      onboardingCompleted: true,
      onboardingVersion: ONBOARDING_VERSION,
      onboardingCompletedAt: Date.now(),
      verificationStatus: user.verificationStatus || "pending",
    };

    await ctx.db.patch(userId, defined(patchData));

    // Link with waitlist by email if matching record exists
    if (user.email) {
      const waitlistRecord = await ctx.db
        .query("waitlist")
        .withIndex("by_email", (q) => q.eq("email", user.email!.toLowerCase()))
        .first();
      if (waitlistRecord) {
        await ctx.db.patch(waitlistRecord._id, {
          userId,
        });
        if (waitlistRecord.verified) {
          await ctx.db.patch(userId, { verificationStatus: "verified" });
        }
      }
    }

    // Link affiliate referral if referral code was supplied
    if (args.referralCode?.trim()) {
      const code = args.referralCode.trim().toUpperCase();
      const affiliate = await ctx.db
        .query("affiliates")
        .withIndex("by_code", (q) => q.eq("code", code))
        .first();
      if (affiliate && affiliate.userId !== userId) {
        await ctx.db.patch(userId, { referredBy: affiliate.userId });
        await ctx.db.insert("referralEvents", {
          affiliateUserId: affiliate.userId,
          kind: "signup",
          refCode: code,
          status: "pending",
        });
      }
    }

    // If school admin, register founding application
    if (args.onboardingRole === "school_admin") {
      const existingApp = await ctx.db
        .query("foundingApplications")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();

      const schoolName = args.schoolName || args.institutionName || "My School";
      const officialEmail = args.schoolContactEmail || user.email || "";

      if (!existingApp) {
        await ctx.db.insert("foundingApplications", {
          userId,
          schoolName,
          institutionType: args.institutionType || "School",
          country: args.country || "Pakistan",
          city: args.city || "",
          website: args.institutionWebsite,
          adminFullName: args.name || user.name || "School Administrator",
          adminPosition: args.institutionRole || "Administrator",
          officialEmail,
          phone: args.phone,
          institutionAddress: args.institutionAddress,
          curriculum: args.curriculum,
          studentCount: args.studentCount,
          teacherCount: args.teachingStaffCount,
          totalStaffCount: args.totalStaffCount,
          staffRoleCategories: args.staffRoleCategories,
          schoolContactEmail: args.schoolContactEmail,
          schoolGoals: args.schoolGoals,
          institutionalChallenge: args.institutionalChallenge,
          foundingPartnerInterest: args.foundingPartnerInterest ?? true,
          referralCode: args.referralCode,
          educationLevels: args.educationLevelsOffered || [],
          description: args.schoolDescription,
          preferredSlug: args.preferredSlug,
          agreedToTerms: true,
          consentToContact: true,
          status: "payment_pending",
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
    }

    // Award welcome XP for students
    let xpAwarded = 0;
    if (args.onboardingRole === "student") {
      xpAwarded = await awardXp(
        ctx,
        userId,
        ONBOARDING_XP,
        "Welcome bonus — onboarding completed",
        "onboarding",
        `onboarding:${userId}`,
      );
    }

    const updated = await ctx.db.get(userId);

    // Route determination
    const destinations: Record<string, string> = {
      student: "/app",
      parent: "/parent",
      teacher: "/tutors/workspace",
      counsellor: "/counsellor",
      school_admin: "/founding-schools",
      other: "/app",
    };

    return {
      status: "completed" as const,
      xpAwarded,
      user: updated,
      destination: destinations[args.onboardingRole] || "/app",
    };
  },
});
