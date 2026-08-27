/**
 * Zorbi Security Tests — Real Behavioral Tests
 *
 * These tests exercise ACTUAL Convex production functions through the
 * convex-test harness. No simulate* functions. No hardcoded expected results.
 * Every assertion inspects real return values, real thrown errors, and
 * real database state after calling production mutations/queries.
 */

import { describe, it, expect, beforeAll } from "vitest";
import { convexTest } from "convex-test";
import { api } from "../convex/_generated/api.js";
import schema from "../convex/schema.js";
import { modules } from "./modules.js";
import { timingSafeEqual } from "../convex/lib/auth.js";
import { isAdminUser, isPlatformAdmin } from "../lib/admin.js";
import { levelForXp } from "../lib/onboarding.js";

const t = convexTest(schema, modules);

// ============================================================================
// Fixtures: two schools, users, classes, teachers, students, quizzes
// ============================================================================

type Fixtures = {
  schoolAId: any;
  schoolBId: any;
  adminAUserId: any;
  adminBUserId: any;
  teacherAUserId: any;
  teacherARecId: any;
  teacherBUserId: any;
  teacherBRecId: any;
  studentA1UserId: any;
  studentA2UserId: any;
  studentB1UserId: any;
  classA1Id: any;
  classA2Id: any;
  classB1Id: any;
  quizA1Id: any;
  quizA2DraftId: any;
  quizB1Id: any;
};

let f: Fixtures;

beforeAll(async () => {
  f = await t.run(async (ctx) => {
    const now = Date.now();
    const DAY = 86_400_000;

    // --- Users ---
    const adminAUserId = await ctx.db.insert("users", {
      name: "Admin A",
      email: "adminA@schoola.com",
      role: "platform_admin",
      onboardingRole: "school_admin",
      onboardingCompleted: true,
      xp: 0,
      level: 1,
    });

    const adminBUserId = await ctx.db.insert("users", {
      name: "Admin B",
      email: "adminB@schoolb.com",
      onboardingRole: "school_admin",
      onboardingCompleted: true,
      xp: 0,
      level: 1,
    });

    const teacherAUserId = await ctx.db.insert("users", {
      name: "Teacher A1",
      email: "teacherA@schoola.com",
      onboardingRole: "teacher",
      onboardingCompleted: true,
      xp: 0,
      level: 1,
    });

    const teacherBUserId = await ctx.db.insert("users", {
      name: "Teacher B1",
      email: "teacherB@schoolb.com",
      onboardingRole: "teacher",
      onboardingCompleted: true,
      xp: 0,
      level: 1,
    });

    const studentA1UserId = await ctx.db.insert("users", {
      name: "Student A1",
      email: "studentA1@schoola.com",
      onboardingRole: "student",
      onboardingCompleted: true,
      xp: 0,
      level: 1,
    });

    const studentA2UserId = await ctx.db.insert("users", {
      name: "Student A2",
      email: "studentA2@schoola.com",
      onboardingRole: "student",
      onboardingCompleted: true,
      xp: 0,
      level: 1,
    });

    const studentB1UserId = await ctx.db.insert("users", {
      name: "Student B1",
      email: "studentB1@schoolb.com",
      onboardingRole: "student",
      onboardingCompleted: true,
      xp: 0,
      level: 1,
    });

    // --- Schools ---
    const schoolAId = await ctx.db.insert("schoolProfiles", {
      slug: "school-a-test",
      name: "School Alpha",
      country: "Testland",
      adminUserId: adminAUserId,
      publicProfile: true,
      createdAt: now,
    });

    const schoolBId = await ctx.db.insert("schoolProfiles", {
      slug: "school-b-test",
      name: "School Beta",
      country: "Testland",
      adminUserId: adminBUserId,
      publicProfile: true,
      createdAt: now,
    });

    // --- Academic years ---
    const yearAId = await ctx.db.insert("academicYears", {
      schoolId: schoolAId,
      name: "2026 Year A",
      startDate: now - 30 * DAY,
      endDate: now + 300 * DAY,
      isActive: true,
      createdAt: now,
    });

    const yearBId = await ctx.db.insert("academicYears", {
      schoolId: schoolBId,
      name: "2026 Year B",
      startDate: now - 30 * DAY,
      endDate: now + 300 * DAY,
      isActive: true,
      createdAt: now,
    });

    // --- Classes ---
    const classA1Id = await ctx.db.insert("classes", {
      schoolId: schoolAId,
      academicYearId: yearAId,
      name: "10-A",
      grade: "Grade 10",
      createdAt: now,
    });

    const classA2Id = await ctx.db.insert("classes", {
      schoolId: schoolAId,
      academicYearId: yearAId,
      name: "10-B",
      grade: "Grade 10",
      createdAt: now,
    });

    const classB1Id = await ctx.db.insert("classes", {
      schoolId: schoolBId,
      academicYearId: yearBId,
      name: "10-A",
      grade: "Grade 10",
      createdAt: now,
    });

    // --- Teacher records ---
    const teacherARecId = await ctx.db.insert("teachers", {
      schoolId: schoolAId,
      userId: teacherAUserId,
      name: "Teacher A1",
      email: "teacherA@schoola.com",
      subjects: ["Mathematics", "Physics"],
      createdAt: now,
    });

    const teacherBRecId = await ctx.db.insert("teachers", {
      schoolId: schoolBId,
      userId: teacherBUserId,
      name: "Teacher B1",
      email: "teacherB@schoolb.com",
      subjects: ["Mathematics"],
      createdAt: now,
    });

    // --- Class assignments ---
    await ctx.db.insert("classAssignments", {
      classId: classA1Id,
      teacherId: teacherARecId,
      subject: "Mathematics",
      createdAt: now,
    });

    await ctx.db.insert("classAssignments", {
      classId: classB1Id,
      teacherId: teacherBRecId,
      subject: "Mathematics",
      createdAt: now,
    });

    // --- School memberships ---
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId, userId: adminAUserId, role: "admin", joinedAt: now, status: "active",
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolBId, userId: adminBUserId, role: "admin", joinedAt: now, status: "active",
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId, userId: teacherAUserId, role: "teacher", classId: classA1Id, joinedAt: now, status: "active",
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolBId, userId: teacherBUserId, role: "teacher", classId: classB1Id, joinedAt: now, status: "active",
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId, userId: studentA1UserId, role: "student", classId: classA1Id, joinedAt: now, status: "active",
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId, userId: studentA2UserId, role: "student", classId: classA2Id, joinedAt: now, status: "active",
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolBId, userId: studentB1UserId, role: "student", classId: classB1Id, joinedAt: now, status: "active",
    });

    // --- Quizzes ---
    const quizA1Id = await ctx.db.insert("teacherQuizzes", {
      schoolId: schoolAId,
      classId: classA1Id,
      subject: "Mathematics",
      title: "Algebra Quiz A",
      description: "Test quiz for School A class 10-A",
      timeLimitMin: 10,
      showExplanations: true,
      status: "published",
      questions: [
        {
          question: "What is 2 + 2?",
          type: "mcq" as const,
          options: ["3", "4", "5", "6"],
          correctIndex: 1,
          difficulty: "Easy" as const,
        },
        {
          question: "What is 5 * 3?",
          type: "mcq" as const,
          options: ["15", "10", "20", "8"],
          correctIndex: 0,
          difficulty: "Easy" as const,
        },
      ],
      xpCompletion: 10,
      xpHighScore: 5,
      xpPerfect: 5,
      createdBy: teacherAUserId,
      createdAt: now,
    });

    const quizA2DraftId = await ctx.db.insert("teacherQuizzes", {
      schoolId: schoolAId,
      classId: classA1Id,
      subject: "Mathematics",
      title: "Draft Quiz",
      timeLimitMin: 5,
      showExplanations: false,
      status: "draft",
      questions: [
        {
          question: "Draft question?",
          type: "mcq" as const,
          options: ["A", "B"],
          correctIndex: 0,
          difficulty: "Medium" as const,
        },
      ],
      xpCompletion: 10,
      xpHighScore: 5,
      xpPerfect: 5,
      createdBy: teacherAUserId,
      createdAt: now,
    });

    const quizB1Id = await ctx.db.insert("teacherQuizzes", {
      schoolId: schoolBId,
      classId: classB1Id,
      subject: "Mathematics",
      title: "Algebra Quiz B",
      description: "Test quiz for School B",
      timeLimitMin: 10,
      showExplanations: true,
      status: "published",
      questions: [
        {
          question: "What is 7 + 3?",
          type: "mcq" as const,
          options: ["10", "9", "11", "12"],
          correctIndex: 0,
          difficulty: "Easy" as const,
        },
      ],
      xpCompletion: 10,
      xpHighScore: 5,
      xpPerfect: 5,      createdBy: teacherBUserId,
      createdAt: now,
    });

    // --- School network profiles ---
    await ctx.db.insert("schoolNetworkProfile", {
      schoolId: schoolAId,
      description: "Test school A",
      challengesCompleted: 0,
      challengesWon: 0,
      totalChallengePoints: 0,
      participatingStudents: 0,
      showActiveChallenges: false,
      referralCode: "SCHOOL-A-REF",
      memberSince: now,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("schoolNetworkProfile", {
      schoolId: schoolBId,
      description: "Test school B",
      challengesCompleted: 0,
      challengesWon: 0,
      totalChallengePoints: 0,
      participatingStudents: 0,
      showActiveChallenges: false,
      referralCode: "SCHOOL-B-REF",
      memberSince: now,
      createdAt: now,
      updatedAt: now,
    });

    // --- School memberships (required for requireSchoolAdminMembership) ---
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId,
      userId: adminAUserId,
      role: "admin",
      status: "active",
      joinedAt: now,
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolBId,
      userId: adminBUserId,
      role: "admin",
      status: "active",
      joinedAt: now,
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId,
      userId: studentA1UserId,
      role: "student",
      status: "active",
      classId: classA1Id,
      joinedAt: now,
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolAId,
      userId: studentA2UserId,
      role: "student",
      status: "active",
      classId: classA2Id,
      joinedAt: now,
    });
    await ctx.db.insert("schoolMemberships", {
      schoolId: schoolBId,
      userId: studentB1UserId,
      role: "student",
      status: "active",
      classId: classB1Id,
      joinedAt: now,
    });

    return {
      schoolAId, schoolBId,
      adminAUserId, adminBUserId,
      teacherAUserId, teacherARecId,
      teacherBUserId, teacherBRecId,
      studentA1UserId, studentA2UserId, studentB1UserId,
      classA1Id, classA2Id, classB1Id,
      quizA1Id, quizA2DraftId, quizB1Id,
    };
  });
});

// Helper: create an authenticated identity for a user
function asUser(userId: string, email?: string) {
  return t.withIdentity({
    subject: userId,
    tokenIdentifier: `https://convex.cloud/${userId}`,
    email,
  });
}

// ============================================================================
// SECTION 1: Pure utility tests — real imported functions
// ============================================================================

describe("timingSafeEqual — real production function", () => {
  it("returns true for identical strings", () => {
    expect(timingSafeEqual("secret123", "secret123")).toBe(true);
  });

  it("returns false for different strings", () => {
    expect(timingSafeEqual("secret123", "secret124")).toBe(false);
  });

  it("returns false for different length strings", () => {
    expect(timingSafeEqual("short", "muchlonger")).toBe(false);
  });

  it("is order-independent", () => {
    expect(timingSafeEqual("abcdef", "abcdeg")).toBe(
      timingSafeEqual("abcdeg", "abcdef"),
    );
  });
});

describe("isAdminUser / isPlatformAdmin — email fallback removed", () => {
  it("null user is not admin", () => {
    expect(isPlatformAdmin(null)).toBe(false);
  });

  it("role=platform_admin IS admin", () => {
    expect(isPlatformAdmin({ role: "platform_admin" })).toBe(true);
  });

  it("role=admin IS admin", () => {
    expect(isPlatformAdmin({ role: "admin" })).toBe(true);
  });

  it("role=user is NOT admin", () => {
    expect(isPlatformAdmin({ role: "user" })).toBe(false);
  });

  it("email-only without role is NOT admin (email fallback removed)", () => {
    expect(
      isPlatformAdmin({ role: null, email: "ibtihajimran744@gmail.com" }),
    ).toBe(false);
  });

  it("isAdminUser delegates to isPlatformAdmin", () => {
    expect(isAdminUser({ role: "admin" })).toBe(true);
    expect(isAdminUser({ role: "user" })).toBe(false);
  });
});

describe("levelForXp — real production function", () => {
  it("0 XP = level 1", () => {
    expect(levelForXp(0)).toBe(1);
  });

  it("level is monotonically non-decreasing", () => {
    let prev = 0;
    for (let xp = 0; xp <= 5000; xp += 100) {
      const lv = levelForXp(xp);
      expect(lv).toBeGreaterThanOrEqual(prev);
      prev = lv;
    }
  });
});

// ============================================================================
// SECTION 2: Quiz student authorization — real Convex function calls
// ============================================================================

describe("Quiz student authorization — real Convex queries/mutations", () => {
  it("Student A1 can list published quizzes in their class", async () => {
    const result = await asUser(f.studentA1UserId, "studentA1@schoola.com")
      .query(api.quizzes.myClassQuizzes, {});
    expect(result.length).toBeGreaterThanOrEqual(1);
    const titles = result.map((q: any) => q.title);
    expect(titles).toContain("Algebra Quiz A");
  });

  it("Student A1 cannot see draft quizzes", async () => {
    const result = await asUser(f.studentA1UserId, "studentA1@schoola.com")
      .query(api.quizzes.myClassQuizzes, {});
    const titles = result.map((q: any) => q.title);
    expect(titles).not.toContain("Draft Quiz");
  });

  it("Student A2 (Class A2) cannot see Class A1 quizzes", async () => {
    const result = await asUser(f.studentA2UserId, "studentA2@schoola.com")
      .query(api.quizzes.myClassQuizzes, {});
    const titles = result.map((q: any) => q.title);
    expect(titles).not.toContain("Algebra Quiz A");
  });

  it("Student B1 (School B) cannot start School A quiz", async () => {
    await expect(
      asUser(f.studentB1UserId, "studentB1@schoolb.com")
        .mutation(api.quizzes.startQuiz, { quizId: f.quizA1Id }),
    ).rejects.toThrow();
  });

  it("Student B1 cannot retrieve School A quiz for student", async () => {
    await expect(
      asUser(f.studentB1UserId, "studentB1@schoolb.com")
        .query(api.quizzes.getQuizForStudent, { quizId: f.quizA1Id }),
    ).rejects.toThrow();
  });

  it("Student A1 cannot submit School B quiz", async () => {
    await expect(
      asUser(f.studentA1UserId, "studentA1@schoola.com")
        .mutation(api.quizzes.submitQuiz, {
          quizId: f.quizB1Id,
          answers: ["0"],
        }),
    ).rejects.toThrow();
  });

  it("Unauthenticated caller cannot start a quiz", async () => {
    await expect(
      t.mutation(api.quizzes.startQuiz, { quizId: f.quizA1Id }),
    ).rejects.toThrow();
  });

  it("Unauthenticated caller cannot get quiz for student", async () => {
    await expect(
      t.query(api.quizzes.getQuizForStudent, { quizId: f.quizA1Id }),
    ).rejects.toThrow();
  });

  it("Unauthenticated caller cannot submit a quiz", async () => {
    await expect(
      t.mutation(api.quizzes.submitQuiz, {
        quizId: f.quizA1Id,
        answers: ["1", "0"],
      }),
    ).rejects.toThrow();
  });
});

// ============================================================================
// SECTION 3: Teacher class isolation — real Convex function calls
// ============================================================================

describe("Teacher class isolation — real Convex queries", () => {
  it("Teacher A can preview Class A1 quiz", async () => {
    const result = await asUser(f.teacherAUserId, "teacherA@schoola.com")
      .query(api.quizzes.previewQuiz, { quizId: f.quizA1Id });
    expect(result.title).toBe("Algebra Quiz A");
  });

  it("Teacher A cannot preview School B quiz", async () => {
    await expect(
      asUser(f.teacherAUserId, "teacherA@schoola.com")
        .query(api.quizzes.previewQuiz, { quizId: f.quizB1Id }),
    ).rejects.toThrow();
  });

  it("Teacher B cannot preview School A quiz", async () => {
    await expect(
      asUser(f.teacherBUserId, "teacherB@schoolb.com")
        .query(api.quizzes.previewQuiz, { quizId: f.quizA1Id }),
    ).rejects.toThrow();
  });

  it("Teacher A cannot view School B quiz results", async () => {
    await expect(
      asUser(f.teacherAUserId, "teacherA@schoola.com")
        .query(api.quizzes.quizResults, { quizId: f.quizB1Id }),
    ).rejects.toThrow();
  });

  it("Teacher A can view own class quiz results", async () => {
    const result = await asUser(f.teacherAUserId, "teacherA@schoola.com")
      .query(api.quizzes.quizResults, { quizId: f.quizA1Id });
    expect(Array.isArray(result)).toBe(true);
  });

  it("School A admin can preview School A quiz", async () => {
    const result = await asUser(f.adminAUserId, "adminA@schoola.com")
      .query(api.quizzes.previewQuiz, { quizId: f.quizA1Id });
    expect(result.title).toBe("Algebra Quiz A");
  });

  it("School A admin cannot preview School B quiz", async () => {
    await expect(
      asUser(f.adminAUserId, "adminA@schoola.com")
        .query(api.quizzes.previewQuiz, { quizId: f.quizB1Id }),
    ).rejects.toThrow();
  });
});

// ============================================================================
// SECTION 4: Actual scoring and XP — real Convex mutations
// ============================================================================

describe("Quiz scoring and XP idempotency — real mutations", () => {
  it("Student A1 can start and submit quiz, server calculates score", async () => {
    const student = asUser(f.studentA1UserId, "studentA1@schoola.com");

    // Start the quiz
    const attempt = await student.mutation(api.quizzes.startQuiz, {
      quizId: f.quizA1Id,
    });
    // startQuiz returns the attempt document or an Id
    const attemptDoc = typeof attempt === "string"
      ? await t.run(async (ctx) => await ctx.db.get(attempt as any))
      : attempt;
    expect(attemptDoc).toBeDefined();
    expect((attemptDoc as any).status).toBe("in_progress");

    // Submit both answers correctly
    const result = await student.mutation(api.quizzes.submitQuiz, {
      quizId: f.quizA1Id,
      answers: ["1", "0"],
    });

    expect(result.status).toBe("completed");
    expect(result.score).toBe(2);
    expect(result.total).toBe(2);
    expect(result.accuracy).toBe(100);
    expect(result.xpEarned).toBeGreaterThan(0);
    expect(result.attemptId).toBeDefined();

    // Verify XP transaction exists — query by userId then filter locally
    const xpTxns = await t.run(async (ctx) => {
      const all = await ctx.db.query("xpTransactions").collect();
      return all.filter(
        (t: any) =>
          t.userId === f.studentA1UserId &&
          t.sourceType === "quiz" &&
          t.sourceId === `quiz:${f.quizA1Id}:${f.studentA1UserId}`,
      );
    });
    expect(xpTxns.length).toBe(1);
    expect(xpTxns[0].amount).toBe(result.xpEarned);

    // Verify attempt record persisted
    const attemptRecord = await t.run(async (ctx) => {
      return await ctx.db.get(result.attemptId);
    });
    expect(attemptRecord).toBeDefined();
    expect(attemptRecord!.status).toBe("completed");
    expect(attemptRecord!.score).toBe(2);
  });

  it("Retrying submission returns existing result without double XP", async () => {
    const student = asUser(f.studentA1UserId, "studentA1@schoola.com");

    const retry = await student.mutation(api.quizzes.submitQuiz, {
      quizId: f.quizA1Id,
      answers: ["1", "0"],
    });

    expect(retry.status).toBe("already_completed");
    expect(retry.score).toBe(2);

    // Only ONE XP transaction (no duplicates)
    const xpTxns = await t.run(async (ctx) => {
      const all = await ctx.db.query("xpTransactions").collect();
      return all.filter(
        (t: any) =>
          t.userId === f.studentA1UserId &&
          t.sourceType === "quiz" &&
          t.sourceId === `quiz:${f.quizA1Id}:${f.studentA1UserId}`,
      );
    });
    expect(xpTxns.length).toBe(1);

    // Cached XP matches single transaction
    const user = await t.run(async (ctx) => {
      return await ctx.db.get(f.studentA1UserId);
    }) as any;
    expect(user!.xp).toBe(xpTxns[0].amount);
  });

  it("Wrong answers produce score 0 with completion XP only", async () => {
    const quizId = await t.run(async (ctx) => {
      return await ctx.db.insert("teacherQuizzes", {
        schoolId: f.schoolAId,
        classId: f.classA2Id,
        subject: "Mathematics",
        title: "Wrong Answer Quiz",
        timeLimitMin: 5,
        showExplanations: false,
        status: "published",
        questions: [
          {
            question: "What is 2 + 2?",
            type: "mcq" as const,
            options: ["3", "4", "5", "6"],
            correctIndex: 1,
            difficulty: "Easy" as const,
          },
        ],
        xpCompletion: 10,
        xpHighScore: 5,
        xpPerfect: 5,
        createdBy: f.teacherAUserId,
        createdAt: Date.now(),
      });
    });

    const student = asUser(f.studentA2UserId, "studentA2@schoola.com");
    await student.mutation(api.quizzes.startQuiz, { quizId });
    const result = await student.mutation(api.quizzes.submitQuiz, {
      quizId,
      answers: ["0"], // Wrong: correctIndex is 1
    });

    expect(result.status).toBe("completed");
    expect(result.score).toBe(0);
    expect(result.accuracy).toBe(0);
    expect(result.xpEarned).toBe(10); // Completion XP only
  });
});

// ============================================================================
// SECTION 5: Joining codes — real Convex mutations
// ============================================================================

describe("Joining codes — real Convex mutations", () => {
  it("School admin can generate a joining code", async () => {
    const result = await asUser(f.adminAUserId, "adminA@schoola.com")
      .mutation(api.joiningCodes.generateCode, {
        scope: "school",
        role: "student",
      });
    expect(result).toBeDefined();
  });

  it("Non-admin cannot generate a joining code", async () => {
    await expect(
      asUser(f.studentA1UserId, "studentA1@schoola.com")
        .mutation(api.joiningCodes.generateCode, {
          scope: "school",
          role: "student",
        }),
    ).rejects.toThrow();
  });

  it("Valid code creates membership; retry is idempotent", async () => {
    await t.run(async (ctx) => {
      await ctx.db.insert("joiningCodes", {
        schoolId: f.schoolAId,
        code: "TESTCD01",
        scope: "school",
        role: "student",
        createdBy: f.adminAUserId,
        useCount: 0,
        expiresAt: Date.now() + 72 * 3600_000,
        createdAt: Date.now(),
      });
    });

    const freshId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Fresh Student",
        email: "fresh@test.com",
        onboardingRole: "student",
        xp: 0,
        level: 1,
      });
    });

    const student = asUser(freshId, "fresh@test.com");

    const joinResult = await student.mutation(api.joiningCodes.joinWithCode, {
      code: "TESTCD01",
    });
    expect(joinResult.ok).toBe(true);

    // Verify membership
    const membership = await t.run(async (ctx) => {
      const all = await ctx.db.query("schoolMemberships").collect();
      return all.find((m: any) => m.userId === freshId && m.schoolId === f.schoolAId);
    });
    expect(membership).toBeDefined();
    expect(membership!.status).toBe("active");

    // Retry fails
    await expect(
      student.mutation(api.joiningCodes.joinWithCode, { code: "TESTCD01" }),
    ).rejects.toThrow("already a member");
  });

  it("Revoked code fails", async () => {
    await t.run(async (ctx) => {
      await ctx.db.insert("joiningCodes", {
        schoolId: f.schoolAId,        code: "REVOK0A1", scope: "school",
        role: "student", createdBy: f.adminAUserId, revokedAt: Date.now(),
        useCount: 0, expiresAt: Date.now() + 72 * 3600_000, createdAt: Date.now(),
      });
    });

    const freshId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Revoke Test", email: "revoke@test.com",
        onboardingRole: "student", xp: 0, level: 1,
      });
    });

    await expect(
      asUser(freshId, "revoke@test.com")
        .mutation(api.joiningCodes.joinWithCode, { code: "REVOK0A1" }),
    ).rejects.toThrow("revoked");
  });

  it("Expired code fails", async () => {
    await t.run(async (ctx) => {
      await ctx.db.insert("joiningCodes", {
        schoolId: f.schoolAId,        code: "EXPIRE01", scope: "school",
        role: "student", createdBy: f.adminAUserId, useCount: 0,
        expiresAt: Date.now() - 1000, createdAt: Date.now() - 72 * 3600_000,
      });
    });

    const freshId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Expire Test", email: "expire@test.com",
        onboardingRole: "student", xp: 0, level: 1,
      });
    });

    await expect(
      asUser(freshId, "expire@test.com")
        .mutation(api.joiningCodes.joinWithCode, { code: "EXPIRE01" }),
    ).rejects.toThrow("expired");
  });

  it("Invalid code returns generic error", async () => {
    const freshId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Invalid Test", email: "invalid@test.com",
        onboardingRole: "student", xp: 0, level: 1,
      });
    });

    await expect(
      asUser(freshId, "invalid@test.com")
        .mutation(api.joiningCodes.joinWithCode, { code: "ZZZZZZZZ" }),
    ).rejects.toThrow("Invalid joining code");
  });
});

// ============================================================================
// SECTION 6: Bootstrap — real Convex mutations
// ============================================================================

describe("Admin bootstrap — real Convex behavior", () => {
  it("bootstrapFirstAdmin requires a secret argument", async () => {
    await expect(
      asUser(f.adminAUserId, "adminA@schoola.com")
        .mutation(api.competitions.bootstrapFirstAdmin, { secret: "" }),
    ).rejects.toThrow();
  });

  it("bootstrapFirstAdmin rejects wrong secret", async () => {
    const userId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Bootstrap Attempt", email: "bootstrap@test.com", xp: 0, level: 1,
      });
    });

    await expect(
      asUser(userId, "bootstrap@test.com")
        .mutation(api.competitions.bootstrapFirstAdmin, {
          secret: "wrong_secret_value",
        }),
    ).rejects.toThrow();
  });
});

// ============================================================================
// SECTION 7: Admin access — role-based only
// ============================================================================

describe("Admin access — role-based authorization only", () => {
  it("Student cannot access admin functions", async () => {
    await expect(
      asUser(f.studentA1UserId, "studentA1@schoola.com")
        .mutation(api.competitions.seedCompetitions, {}),
    ).rejects.toThrow();
  });

  it("Teacher cannot access admin functions", async () => {
    await expect(
      asUser(f.teacherAUserId, "teacherA@schoola.com")
        .mutation(api.competitions.seedCompetitions, {}),
    ).rejects.toThrow();
  });

  it("Platform admin CAN access admin functions", async () => {
    const result = await asUser(f.adminAUserId, "adminA@schoola.com")
      .mutation(api.competitions.seedCompetitions, {});
    expect(result).toBeDefined();
  });

  it("Founder email without admin role CANNOT access admin functions", async () => {
    const userId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Founder No Role", email: "ibtihajimran744@gmail.com", xp: 0, level: 1,
      });
    });

    await expect(
      asUser(userId, "ibtihajimran744@gmail.com")
        .mutation(api.competitions.seedCompetitions, {}),
    ).rejects.toThrow();
  });

  it("adminAccess checkAdminCredentials is deprecated and throws", async () => {
    await expect(
      t.mutation(api.adminAccess.checkAdminCredentials, {
        username: "Admin", password: "anything",
      }),
    ).rejects.toThrow("removed");
  });
});

// ============================================================================
// SECTION 8: Leaderboard — uses schoolMemberships
// ============================================================================

describe("Leaderboard — uses schoolMemberships, not schoolSlug", () => {
  it("School leaderboard only shows members of the caller's school", async () => {
    await t.run(async (ctx) => {
      await ctx.db.patch(f.studentA1UserId, { xp: 500, level: 5 });
    });

    const result = await asUser(f.studentA1UserId, "studentA1@schoola.com")
      .query(api.competitions.schoolLeaderboard, {});

    expect(result.entries).toBeDefined();
    expect(result.scope).toBe("School Alpha");
    const names = result.entries.map((e: any) => e.name);
    expect(names).toContain("Student A1");
    expect(names).not.toContain("Student B1");
  });

  it("Student with no school membership gets empty school leaderboard", async () => {
    const orphanId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Orphan Student", email: "orphan@test.com",
        onboardingRole: "student", xp: 100, level: 2,
      });
    });

    const result = await asUser(orphanId, "orphan@test.com")
      .query(api.competitions.schoolLeaderboard, {});
    expect(result.entries).toEqual([]);
    expect(result.scope).toBeNull();
  });
});

// ============================================================================
// SECTION 9: Cross-school manipulation — real backend rejection
// ============================================================================

describe("Cross-school manipulation — real backend rejection", () => {
  it("Student B1 cannot submit School A quiz by changing quizId", async () => {
    await expect(
      asUser(f.studentB1UserId, "studentB1@schoolb.com")
        .mutation(api.quizzes.submitQuiz, {
          quizId: f.quizA1Id,
          answers: ["1"],
        }),
    ).rejects.toThrow();
  });

  it("Unauthenticated caller cannot list school admin codes", async () => {
    const result = await t.query(api.joiningCodes.listMyCodes, {});
    expect(result).toEqual([]);
  });

  it("Student A1 can read their own quiz attempt detail", async () => {
    const history = await asUser(f.studentA1UserId, "studentA1@schoola.com")
      .query(api.quizzes.myQuizHistory, {});
    expect(history.length).toBeGreaterThan(0);

    const detail = await asUser(f.studentA1UserId, "studentA1@schoola.com")
      .query(api.quizzes.quizResultDetail, {
        attemptId: history[0].attemptId,
      });
    expect(detail).toBeDefined();
    expect(detail.score).toBeDefined();
  });
});

// ============================================================================
// SECTION 8: School Network — challenges, profiles, leads, tenant isolation
// ============================================================================

describe("School Network — public profiles", () => {
  it("Public school profiles are visible to anyone", async () => {
    const schools = await t.query(api.schoolNetwork.listPublicSchools, {});
    expect(schools.length).toBeGreaterThanOrEqual(2);
    const slugs = schools.map((s: any) => s.slug);
    expect(slugs).toContain("school-a-test");
    expect(slugs).toContain("school-b-test");
  });

  it("Public profile returns correct school data", async () => {
    const profile = await t.query(api.schoolNetwork.getPublicSchoolProfile, {
      slug: "school-a-test",
    });
    expect(profile).toBeDefined();
    expect(profile!.name).toBe("School Alpha");
    expect(profile!.country).toBe("Testland");
    // Must NOT expose internal IDs or student data
    expect(profile).not.toHaveProperty("adminUserId");
  });

  it("Non-existent slug returns null", async () => {
    const profile = await t.query(api.schoolNetwork.getPublicSchoolProfile, {
      slug: "does-not-exist",
    });
    expect(profile).toBeNull();
  });
});

describe("School Network — challenge creation", () => {
  it("School admin can create a challenge to another school", async () => {
    const result = await asUser(f.adminAUserId, "adminA@schoola.com")
      .mutation(api.schoolNetwork.createChallenge, {
        opponentSchoolId: f.schoolBId,
        title: "Math Showdown",
        description: "Let the best school win",
        startAt: Date.now() + 86_400_000,
        endAt: Date.now() + 2 * 86_400_000,
        visibility: "private",
      });
    expect(result).toBeDefined();
    expect(result.challengeId).toBeDefined();
  });

  it("Student cannot create a challenge", async () => {
    await expect(
      asUser(f.studentA1UserId, "studentA1@schoola.com")
        .mutation(api.schoolNetwork.createChallenge, {
          opponentSchoolId: f.schoolBId,
          title: "Unauthorized Challenge",
          startAt: Date.now() + 60_000,
          endAt: Date.now() + 86_400_000,
          visibility: "private",
        }),
    ).rejects.toThrow();
  });

  it("Teacher cannot create a challenge", async () => {
    await expect(
      asUser(f.teacherAUserId, "teacherA@schoola.com")
        .mutation(api.schoolNetwork.createChallenge, {
          opponentSchoolId: f.schoolBId,
          title: "Teacher Challenge",
          startAt: Date.now() + 60_000,
          endAt: Date.now() + 86_400_000,
          visibility: "private",
        }),
    ).rejects.toThrow();
  });

  it("Unauthenticated caller cannot create a challenge", async () => {
    await expect(
      t.mutation(api.schoolNetwork.createChallenge, {
        opponentSchoolId: f.schoolBId,
        title: "Anonymous Challenge",
        startAt: Date.now() + 60_000,
        endAt: Date.now() + 86_400_000,
        visibility: "private",
      }),
    ).rejects.toThrow();
  });

  it("School admin cannot challenge their own school", async () => {
    await expect(
      asUser(f.adminAUserId, "adminA@schoola.com")
        .mutation(api.schoolNetwork.createChallenge, {
          opponentSchoolId: f.schoolAId,
          title: "Self Challenge",
          startAt: Date.now() + 86_400_000,
          endAt: Date.now() + 2 * 86_400_000,
          visibility: "private",
        }),
    ).rejects.toThrow();
  });
});

describe("School Network — challenge accept/decline and tenant isolation", () => {
  it("Opponent school admin can see and accept a challenge", async () => {
    // Get challenges where School B is the opponent (status=sent)
    const bChallenges = await asUser(f.adminBUserId, "adminB@schoolb.com")
      .query(api.schoolNetwork.listSchoolChallenges, {
        schoolId: f.schoolBId,
        tab: "invitations",
      });
    expect(bChallenges.length).toBeGreaterThanOrEqual(1);
    const challenge = bChallenges[0];
    // Response uses resolved names, not raw IDs
    expect(challenge.challengerSchoolName).toBe("School Alpha");
    expect(challenge.opponentSchoolName).toBe("School Beta");
    expect(challenge.status).toBe("sent");

    // Accept it
    const result = await asUser(f.adminBUserId, "adminB@schoolb.com")
      .mutation(api.schoolNetwork.acceptChallenge, {
        challengeId: challenge._id,
      });
    expect(result).toBeDefined();
    expect(result.ok).toBe(true);
  });

  it("Challenger admin cannot accept their own challenge", async () => {
    // Create a second challenge for this test
    const created = await asUser(f.adminAUserId, "adminA@schoola.com")
      .mutation(api.schoolNetwork.createChallenge, {
        opponentSchoolId: f.schoolBId,
        title: "Cannot Accept Own",
        startAt: Date.now() + 86_400_000,
        endAt: Date.now() + 2 * 86_400_000,
        visibility: "private",
      });

    // Admin A (challenger) cannot accept their own challenge
    await expect(
      asUser(f.adminAUserId, "adminA@schoola.com")
        .mutation(api.schoolNetwork.acceptChallenge, {
          challengeId: created.challengeId,
        }),
    ).rejects.toThrow();
  });

  it("School A admin cannot read School B private data through cross-school queries", async () => {
    // When querying School A's active challenges, all should involve School A
    const aChallenges = await asUser(f.adminAUserId, "adminA@schoola.com")
      .query(api.schoolNetwork.listSchoolChallenges, {
        schoolId: f.schoolAId,
        tab: "active",
      });
    for (const c of aChallenges) {
      // Enriched response uses school names, not raw IDs
      const involvesA = c.challengerSchoolName === "School Alpha" || c.opponentSchoolName === "School Alpha";
      expect(involvesA).toBe(true);
    }
  });
});

describe("School Network — lead submission", () => {
  it("Anyone can submit a lead for a school", async () => {
    const result = await t.mutation(api.schoolNetwork.submitLead, {
      name: "Interested Teacher",
      role: "teacher",
      schoolName: "New Test School",
      city: "Testville",
      country: "Testland",
      email: "teacher@newschool.com",
      consentToContact: true,
    });
    expect(result).toBeDefined();
    expect(result.ok).toBe(true);
  });

  it("Lead submission validates required fields", async () => {
    await expect(
      t.mutation(api.schoolNetwork.submitLead, {
        name: "",
        role: "student",
        schoolName: "X",
        city: "Y",
        country: "Y",
        email: "bad",
        consentToContact: true,
      }),
    ).rejects.toThrow();
  });

  it("Lead submission rejects missing consent", async () => {
    await expect(
      t.mutation(api.schoolNetwork.submitLead, {
        name: "No Consent",
        role: "student",
        schoolName: "X",
        city: "Y",
        country: "Y",
        email: "valid@test.com",
        consentToContact: false,
      }),
    ).rejects.toThrow();
  });
});

describe("School Network — school admin authorization", () => {
  it("Platform admin sees all schools in authorized list", async () => {
    // adminAUserId has platform_admin role — sees all schools
    const schools = await asUser(f.adminAUserId, "adminA@schoola.com")
      .query(api.schoolNetwork.myAuthorizedSchools, {});
    expect(schools.length).toBeGreaterThanOrEqual(2);
  });

  it("School admin without platform_admin role sees only their own school", async () => {
    // adminBUserId has onboardingRole=school_admin but NOT platform_admin
    const schools = await asUser(f.adminBUserId, "adminB@schoolb.com")
      .query(api.schoolNetwork.myAuthorizedSchools, {});
    const ids = schools.map((s: any) => s._id);
    expect(ids).toContain(f.schoolBId);
    // Must NOT contain School A
    expect(ids).not.toContain(f.schoolAId);
  });

  it("Student gets empty authorized schools list", async () => {
    const schools = await asUser(f.studentA1UserId, "studentA1@schoola.com")
      .query(api.schoolNetwork.myAuthorizedSchools, {});
    // Student should not appear as admin of any school
    expect(schools).toEqual([]);
  });
});
