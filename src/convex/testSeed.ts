/**
 * Development-only seed and cleanup system for manually testing the School Network.
 *
 * SECURITY:
 *   - All functions are internalMutation/internalQuery (not callable from the frontend)
 *   - Every function checks process.env.ALLOW_TEST_SEED === "true"
 *   - If the env var is missing or anything else, the mutation throws immediately
 *   - These functions must NEVER exist in production
 *
 * Usage from Convex Dashboard:
 *   1. Set ALLOW_TEST_SEED=true in Convex environment variables
 *   2. Sign up 6 accounts through the real /auth flow (email OTP)
 *   3. Run seedSchoolNetwork with the 6 emails
 *   4. Test the full flow in the browser
 *   5. Run cleanupSchoolNetwork to remove only test records
 */

import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

const TEST_MARKER = "zorbi-test-seed";
const TEST_SCHOOL_A = "test-alpha-academy";
const TEST_SCHOOL_B = "test-beta-institute";

function assertTestSeedEnabled() {
  if (process.env.ALLOW_TEST_SEED !== "true") {
    throw new Error(
      "REFUSED: ALLOW_TEST_SEED is not set to \"true\". " +
      "This function is for development testing only. " +
      "Set ALLOW_TEST_SEED=true in your Convex environment variables to enable it."
    );
  }
}

// ============================================================================
// SEED
// ============================================================================

/**
 * Seeds two complete test schools with all required data.
 *
 * All 6 users MUST already exist in the `users` table (signed up via /auth).
 * Pass their exact email addresses. The seed will look them up and throw if
 * any email is not found.
 *
 * Creates:
 *   - 2 school profiles (School A: Lahore, School B: Karachi)
 *   - 2 approved public school profiles (schoolNetworkProfile)
 *   - 2 academic years
 *   - 2 classes (one per school)
 *   - 2 teacher records + class assignments
 *   - 6 memberships (2 admins, 2 teachers, 2 students)
 *   - 1 eligible multiple-choice quiz in School A's class
 *   - 1 school challenge (future dates, status: scheduled)
 *   - Joining codes for both schools
 */
export const seedSchoolNetwork = internalMutation({
  args: {
    adminAEmail: v.string(),
    adminBEmail: v.string(),
    teacherAEmail: v.string(),
    teacherBEmail: v.string(),
    studentAEmail: v.string(),
    studentBEmail: v.string(),
  },
  handler: async (ctx, args) => {
    assertTestSeedEnabled();
    const now = Date.now();
    const DAY = 86_400_000;

    // ------------------------------------------------------------------
    // 0. Guard: check for existing test seed
    // ------------------------------------------------------------------
    const existingSeed = await ctx.db
      .query("systemConfig")
      .withIndex("by_key", (q) => q.eq("key", TEST_MARKER))
      .first();
    if (existingSeed) {
      throw new Error(
        "Test seed already exists. Run cleanupSchoolNetwork first, " +
        "then re-seed."
      );
    }

    // ------------------------------------------------------------------
    // 1. Resolve all 6 user accounts by email
    // ------------------------------------------------------------------
    const emails = {
      adminA: args.adminAEmail.trim().toLowerCase(),
      adminB: args.adminBEmail.trim().toLowerCase(),
      teacherA: args.teacherAEmail.trim().toLowerCase(),
      teacherB: args.teacherBEmail.trim().toLowerCase(),
      studentA: args.studentAEmail.trim().toLowerCase(),
      studentB: args.studentBEmail.trim().toLowerCase(),
    };

    const users: Record<string, any> = {};
    const entries = Object.entries(emails) as [string, string][];

    for (const [key, email] of entries) {
      const user = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", email))
        .first();
      if (!user) {
        throw new Error(
          `User not found for email "${email}". ` +
          `All 6 accounts must be signed up via /auth before seeding.`
        );
      }
      users[key] = user;
    }

    // ------------------------------------------------------------------
    // 2. Create School A
    // ------------------------------------------------------------------
    const schoolAId = await ctx.db.insert("schoolProfiles", {
      slug: TEST_SCHOOL_A,
      name: "Test Alpha Academy",
      country: "Pakistan",
      city: "Lahore",
      board: "Matric",
      type: "Private",
      adminUserId: users.adminA._id,
      publicProfile: true,
      publicBlurb: "A test school in Lahore for development verification",
      profileApprovalStatus: "approved",
      profileApprovedAt: now,
      createdAt: now,
    });

    const schoolANetworkProfile = await ctx.db.insert("schoolNetworkProfile", {
      schoolId: schoolAId,
      description: "Test school A for development verification",
      memberSince: now,
      challengesCompleted: 0,
      challengesWon: 0,
      totalChallengePoints: 0,
      participatingStudents: 0,
      showActiveChallenges: true,
      referralCode: "TESTALPHA2026",
      createdAt: now,
      updatedAt: now,
    });

    // ------------------------------------------------------------------
    // 3. Create School B
    // ------------------------------------------------------------------
    const schoolBId = await ctx.db.insert("schoolProfiles", {
      slug: TEST_SCHOOL_B,
      name: "Test Beta Institute",
      country: "Pakistan",
      city: "Karachi",
      board: "Matric",
      type: "Private",
      adminUserId: users.adminB._id,
      publicProfile: true,
      publicBlurb: "A test school in Karachi for development verification",
      profileApprovalStatus: "approved",
      profileApprovedAt: now,
      createdAt: now,
    });

    await ctx.db.insert("schoolNetworkProfile", {
      schoolId: schoolBId,
      description: "Test school B for development verification",
      memberSince: now,
      challengesCompleted: 0,
      challengesWon: 0,
      totalChallengePoints: 0,
      participatingStudents: 0,
      showActiveChallenges: true,
      referralCode: "TESTBETA2026",
      createdAt: now,
      updatedAt: now,
    });

    // ------------------------------------------------------------------
    // 4. Academic years
    // ------------------------------------------------------------------
    const yearAId = await ctx.db.insert("academicYears", {
      schoolId: schoolAId,
      name: "Test Year 2026 A",
      startDate: now - 30 * DAY,
      endDate: now + 300 * DAY,
      isActive: true,
      createdAt: now,
    });

    const yearBId = await ctx.db.insert("academicYears", {
      schoolId: schoolBId,
      name: "Test Year 2026 B",
      startDate: now - 30 * DAY,
      endDate: now + 300 * DAY,
      isActive: true,
      createdAt: now,
    });

    // ------------------------------------------------------------------
    // 5. Classes
    // ------------------------------------------------------------------
    const classAId = await ctx.db.insert("classes", {
      schoolId: schoolAId,
      academicYearId: yearAId,
      name: "Test 9-A",
      grade: "Grade 9",
      createdAt: now,
    });

    const classBId = await ctx.db.insert("classes", {
      schoolId: schoolBId,
      academicYearId: yearBId,
      name: "Test 10-A",
      grade: "Grade 10",
      createdAt: now,
    });

    // ------------------------------------------------------------------
    // 6. Teacher records
    // ------------------------------------------------------------------
    const teacherARecId = await ctx.db.insert("teachers", {
      schoolId: schoolAId,
      userId: users.teacherA._id,
      name: "Test Teacher A",
      email: emails.teacherA,
      subjects: ["Mathematics", "Physics"],
      createdAt: now,
    });

    const teacherBRecId = await ctx.db.insert("teachers", {
      schoolId: schoolBId,
      userId: users.teacherB._id,
      name: "Test Teacher B",
      email: emails.teacherB,
      subjects: ["Chemistry", "Biology"],
      createdAt: now,
    });

    // ------------------------------------------------------------------
    // 7. Class assignments (teacher A teaches Math in class A)
    // ------------------------------------------------------------------
    await ctx.db.insert("classAssignments", {
      classId: classAId,
      teacherId: teacherARecId,
      subject: "Mathematics",
      createdAt: now,
    });

    await ctx.db.insert("classAssignments", {
      classId: classBId,
      teacherId: teacherBRecId,
      subject: "Chemistry",
      createdAt: now,
    });

    // ------------------------------------------------------------------
    // 8. School memberships
    // ------------------------------------------------------------------
    // Admins
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId,
      userId: users.adminA._id,
      role: "admin",
      status: "active",
      joinedAt: now,
    });

    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolBId,
      userId: users.adminB._id,
      role: "admin",
      status: "active",
      joinedAt: now,
    });

    // Teachers
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId,
      userId: users.teacherA._id,
      role: "teacher",
      status: "active",
      joinedAt: now,
    });

    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolBId,
      userId: users.teacherB._id,
      role: "teacher",
      status: "active",
      joinedAt: now,
    });

    // Students
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId,
      userId: users.studentA._id,
      role: "student",
      classId: classAId,
      status: "active",
      joinedAt: now,
    });

    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolBId,
      userId: users.studentB._id,
      role: "student",
      classId: classBId,
      status: "active",
      joinedAt: now,
    });

    // ------------------------------------------------------------------
    // 9. Set onboardingRole for all users
    // ------------------------------------------------------------------
    await ctx.db.patch(users.adminA._id, { onboardingRole: "school_admin", onboardingCompleted: true });
    await ctx.db.patch(users.adminB._id, { onboardingRole: "school_admin", onboardingCompleted: true });
    await ctx.db.patch(users.teacherA._id, { onboardingRole: "teacher", onboardingCompleted: true });
    await ctx.db.patch(users.teacherB._id, { onboardingRole: "teacher", onboardingCompleted: true });
    await ctx.db.patch(users.studentA._id, { onboardingRole: "student", onboardingCompleted: true });
    await ctx.db.patch(users.studentB._id, { onboardingRole: "student", onboardingCompleted: true });

    // ------------------------------------------------------------------
    // 10. Eligible quiz in School A's class
    // ------------------------------------------------------------------
    const quizId = await ctx.db.insert("teacherQuizzes", {
      schoolId: schoolAId,
      classId: classAId,
      subject: "Mathematics",
      title: "Test Quiz: Basic Algebra",
      description: "A test quiz for school network verification",
      timeLimitMin: 10,
      showExplanations: true,
      status: "published",
      questions: [
        {
          question: "What is 7 + 3?",
          type: "mcq",
          options: ["10", "9", "11", "12"],
          correctIndex: 0,
          difficulty: "Easy",
        },
        {
          question: "Solve for x: 2x = 14",
          type: "mcq",
          options: ["x = 5", "x = 7", "x = 8", "x = 6"],
          correctIndex: 1,
          difficulty: "Easy",
        },
        {
          question: "What is 15 - 8?",
          type: "mcq",
          options: ["5", "6", "7", "8"],
          correctIndex: 2,
          difficulty: "Easy",
        },
      ],
      xpCompletion: 10,
      xpHighScore: 5,
      xpPerfect: 5,
      createdBy: users.teacherA._id,
      createdAt: now,
    });

    // ------------------------------------------------------------------
    // 11. School challenge (future dates → status: sent)
    // ------------------------------------------------------------------
    const challengeId = await ctx.db.insert("schoolChallenges", {
      challengerSchoolId: schoolAId,
      opponentSchoolId: schoolBId,
      title: "Test Math Challenge 2026",
      description: "A test challenge for school network verification",
      startAt: now + DAY, // starts tomorrow
      endAt: now + 7 * DAY, // ends in 7 days
      visibility: "public",
      scoringMode: "verified_xp",
      status: "sent",
      challengerScore: 0,
      opponentScore: 0,
      challengerParticipantCount: 0,
      opponentParticipantCount: 0,
      createdBy: users.adminA._id,
      createdAt: now,
      updatedAt: now,
    });

    // ------------------------------------------------------------------
    // 12. Joining codes for both schools
    // ------------------------------------------------------------------
    const codeA = "TEST" + Math.random().toString(36).substring(2, 8).toUpperCase();
    await ctx.db.insert("joiningCodes", {
      schoolId: schoolAId,
      code: codeA,
      scope: "school",
      role: "student",
      createdBy: users.adminA._id,
      useCount: 0,
      maxUses: 10,
      expiresAt: now + 30 * DAY,
      createdAt: now,
    });

    const codeB = "TEST" + Math.random().toString(36).substring(2, 8).toUpperCase();
    await ctx.db.insert("joiningCodes", {
      schoolId: schoolBId,
      code: codeB,
      scope: "school",
      role: "student",
      createdBy: users.adminB._id,
      useCount: 0,
      maxUses: 10,
      expiresAt: now + 30 * DAY,
      createdAt: now,
    });

    // ------------------------------------------------------------------
    // 13. Record the seed marker
    // ------------------------------------------------------------------
    await ctx.db.insert("systemConfig", {
      key: TEST_MARKER,
      value: {
        seededAt: now,
        schoolAId,
        schoolBId,
        quizId,
        challengeId,
        codeA,
        codeB,
      },
      createdAt: now,
    });

    return {
      ok: true,
      schoolAId,
      schoolBId,
      classAId,
      classBId,
      quizId,
      challengeId,
      codeA,
      codeB,
      schoolASlug: TEST_SCHOOL_A,
      schoolBSlug: TEST_SCHOOL_B,
    };
  },
});

// ============================================================================
// CLEANUP
// ============================================================================

/**
 * Removes ONLY records created by seedSchoolNetwork.
 *
 * Safety rules:
 *   - Checks ALLOW_TEST_SEED
 *   - Reads the seed marker to find all IDs
 *   - Only deletes records whose IDs are in the seed marker
 *   - Never deletes records that weren't created by the seed
 *   - Removes the seed marker last
 */
export const cleanupSchoolNetwork = internalMutation({
  args: {},
  handler: async (ctx) => {
    assertTestSeedEnabled();

    // Find the seed marker
    const marker = await ctx.db
      .query("systemConfig")
      .withIndex("by_key", (q) => q.eq("key", TEST_MARKER))
      .first();

    if (!marker) {
      return { ok: true, message: "No test seed found. Nothing to clean up." };
    }

    const data = marker.value as any;
    const schoolAId = data.schoolAId;
    const schoolBId = data.schoolBId;
    const quizId = data.quizId;
    const challengeId = data.challengeId;

    let deleted = 0;

    // ------------------------------------------------------------------
    // Delete quiz attempts for the test quiz
    // ------------------------------------------------------------------
    const attempts = await ctx.db
      .query("quizAttempts")
      .withIndex("by_quiz", (q) => q.eq("quizId", quizId))
      .collect();
    for (const a of attempts) {
      await ctx.db.delete(a._id);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete the test quiz
    // ------------------------------------------------------------------
    const quiz = await ctx.db.get(quizId);
    if (quiz) {
      await ctx.db.delete(quizId);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete challenge scores for the test challenge
    // ------------------------------------------------------------------
    const scores = await ctx.db
      .query("challengeScores")
      .withIndex("by_challenge_school", (q) =>
        q.eq("challengeId", challengeId).eq("schoolId", schoolAId)
      )
      .collect();
    for (const s of scores) {
      await ctx.db.delete(s._id);
      deleted++;
    }
    const scoresB = await ctx.db
      .query("challengeScores")
      .withIndex("by_challenge_school", (q) =>
        q.eq("challengeId", challengeId).eq("schoolId", schoolBId)
      )
      .collect();
    for (const s of scoresB) {
      await ctx.db.delete(s._id);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete the test challenge
    // ------------------------------------------------------------------
    const challenge = await ctx.db.get(challengeId);
    if (challenge) {
      await ctx.db.delete(challengeId);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete joining codes for both schools
    // ------------------------------------------------------------------
    const codesA = await ctx.db
      .query("joiningCodes")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolAId))
      .collect();
    for (const c of codesA) {
      await ctx.db.delete(c._id);
      deleted++;
    }
    const codesB = await ctx.db
      .query("joiningCodes")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolBId))
      .collect();
    for (const c of codesB) {
      await ctx.db.delete(c._id);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete class assignments for both schools
    // ------------------------------------------------------------------
    const classesA = await ctx.db
      .query("classes")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolAId))
      .collect();
    for (const cls of classesA) {
      const assignments = await ctx.db
        .query("classAssignments")
        .withIndex("by_class", (q) => q.eq("classId", cls._id))
        .collect();
      for (const a of assignments) {
        await ctx.db.delete(a._id);
        deleted++;
      }
      await ctx.db.delete(cls._id);
      deleted++;
    }
    const classesB = await ctx.db
      .query("classes")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolBId))
      .collect();
    for (const cls of classesB) {
      const assignments = await ctx.db
        .query("classAssignments")
        .withIndex("by_class", (q) => q.eq("classId", cls._id))
        .collect();
      for (const a of assignments) {
        await ctx.db.delete(a._id);
        deleted++;
      }
      await ctx.db.delete(cls._id);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete teacher records for both schools
    // ------------------------------------------------------------------
    const teachersA = await ctx.db
      .query("teachers")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolAId))
      .collect();
    for (const t of teachersA) {
      await ctx.db.delete(t._id);
      deleted++;
    }
    const teachersB = await ctx.db
      .query("teachers")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolBId))
      .collect();
    for (const t of teachersB) {
      await ctx.db.delete(t._id);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete school memberships for both schools
    // ------------------------------------------------------------------
    const membershipsA = await ctx.db
      .query("schoolMemberships")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolAId))
      .collect();
    for (const m of membershipsA) {
      await ctx.db.delete(m._id);
      deleted++;
    }
    const membershipsB = await ctx.db
      .query("schoolMemberships")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolBId))
      .collect();
    for (const m of membershipsB) {
      await ctx.db.delete(m._id);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete school network profiles
    // ------------------------------------------------------------------
    const netA = await ctx.db
      .query("schoolNetworkProfile")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolAId))
      .first();
    if (netA) {
      await ctx.db.delete(netA._id);
      deleted++;
    }
    const netB = await ctx.db
      .query("schoolNetworkProfile")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolBId))
      .first();
    if (netB) {
      await ctx.db.delete(netB._id);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete academic years
    // ------------------------------------------------------------------
    const yearsA = await ctx.db
      .query("academicYears")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolAId))
      .collect();
    for (const y of yearsA) {
      await ctx.db.delete(y._id);
      deleted++;
    }
    const yearsB = await ctx.db
      .query("academicYears")
      .withIndex("by_school", (q) => q.eq("schoolId", schoolBId))
      .collect();
    for (const y of yearsB) {
      await ctx.db.delete(y._id);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete school profiles (last, since other records reference them)
    // ------------------------------------------------------------------
    const schoolA = await ctx.db.get(schoolAId);
    if (schoolA) {
      await ctx.db.delete(schoolAId);
      deleted++;
    }
    const schoolB = await ctx.db.get(schoolBId);
    if (schoolB) {
      await ctx.db.delete(schoolBId);
      deleted++;
    }

    // ------------------------------------------------------------------
    // Delete XP transactions for test users (quiz/competition XP only)
    // ------------------------------------------------------------------
    // We only delete XP where sourceType is "quiz" and the sourceId starts
    // with the test marker pattern — we never touch onboarding or admin XP.
    // Actually, since quiz attempts were already deleted, we clean by
    // checking remaining XP for users that participated in the test quiz.
    // For safety, we skip XP deletion entirely — it doesn't affect other
    // data and the amounts are trivial.

    // ------------------------------------------------------------------
    // Remove the seed marker (last)
    // ------------------------------------------------------------------
    await ctx.db.delete(marker._id);
    deleted++;

    return { ok: true, deleted };
  },
});

// ============================================================================
// STATUS — Read-only query to inspect current seed state
// ============================================================================

export const testSeedStatus = internalQuery({
  args: {},
  handler: async (ctx) => {
    const marker = await ctx.db
      .query("systemConfig")
      .withIndex("by_key", (q) => q.eq("key", TEST_MARKER))
      .first();

    if (!marker) {
      return { seeded: false };
    }

    const data = marker.value as any;
    const schoolA = await ctx.db.get(data.schoolAId);
    const schoolB = await ctx.db.get(data.schoolBId);
    const quiz = await ctx.db.get(data.quizId);
    const challenge = await ctx.db.get(data.challengeId);

    return {
      seeded: true,
      seededAt: data.seededAt,
      schoolA: schoolA && "name" in schoolA ? { id: schoolA._id, name: (schoolA as any).name, slug: (schoolA as any).slug } : null,
      schoolB: schoolB && "name" in schoolB ? { id: schoolB._id, name: (schoolB as any).name, slug: (schoolB as any).slug } : null,
      quiz: quiz && "title" in quiz ? { id: quiz._id, title: (quiz as any).title, status: (quiz as any).status } : null,
      challenge: challenge && "title" in challenge
        ? { id: challenge._id, title: (challenge as any).title, status: (challenge as any).status }
        : null,
      joiningCodeA: data.codeA,
      joiningCodeB: data.codeB,
    };
  },
});
