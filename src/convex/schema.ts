import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed
export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
  PLATFORM_ADMIN: "platform_admin",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
  v.literal(ROLES.PLATFORM_ADMIN),
);
export type Role = Infer<typeof roleValidator>;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove

      // Id of the user who referred this account through the affiliate
      // program. Set once server-side by affiliates.claimReferral; never
      // trusted from the client.
      referredBy: v.optional(v.string()),

      // --- Gamified student onboarding profile --------------------------
      // Set by src/convex/onboarding.ts. All of these are optional so
      // existing accounts (and guests) keep working untouched. `xp` and
      // `level` are the real per-user gamification state — the leaderboard
      // demo data in src/lib/data.ts is separate public content.
      onboardingRole: v.optional(
        v.union(
          v.literal("student"),
          v.literal("teacher"),
          v.literal("school_admin"),
        ),
      ),
      schoolSlug: v.optional(v.string()), // slug from src/lib/data.ts SCHOOLS
      schoolName: v.optional(v.string()), // display snapshot of the school
      schoolWebsite: v.optional(v.string()), // school website submitted by school admin
      pendingSchoolName: v.optional(v.string()), // school name awaiting platform admin verification
      pendingSchoolWebsite: v.optional(v.string()), // school website awaiting verification
      className: v.optional(v.string()), // e.g. "Grade 12", "College · Year 2"
      subjects: v.optional(v.array(v.string())), // all subjects the student studies
      primarySubjects: v.optional(v.array(v.string())), // main focus subjects (≤3)
      learningGoals: v.optional(v.array(v.string())), // all selected goals
      primaryGoal: v.optional(v.string()), // the single primary goal
      initialQuest: v.optional(v.string()), // first quest chosen at onboarding end
      onboardingCompleted: v.optional(v.boolean()), // false/undefined → show onboarding
      onboardingVersion: v.optional(v.number()), // lets future onboarding versions run
      onboardingCompletedAt: v.optional(v.number()), // epoch ms
      xp: v.optional(v.number()),
      level: v.optional(v.number()),
      // Streak of consecutive learning days, maintained server-side by
      // competition submissions (src/convex/competitions.ts).
      streak: v.optional(v.number()),

      // --- Extended onboarding profile (users + userVerification) -------
      // Written by src/convex/onboarding.ts and src/convex/userVerification.ts.
      verificationStatus: v.optional(v.union(
        v.literal("pending"), v.literal("verified"), v.literal("rejected"),
      )),
      verifiedAt: v.optional(v.number()),
      verifiedBy: v.optional(v.id("users")),

      // --- Parent onboarding fields --------------------------------------
      childName: v.optional(v.string()),
      childSchool: v.optional(v.string()),
      childEducationLevel: v.optional(v.string()),
      childClass: v.optional(v.string()),
      childrenCount: v.optional(v.number()),
      biggestConcern: v.optional(v.string()),

      // --- Teacher onboarding fields -------------------------------------
      teachingRole: v.optional(v.string()),
      subjectsTaught: v.optional(v.array(v.string())),
      educationLevelsTaught: v.optional(v.array(v.string())),
      studentsTaughtCount: v.optional(v.number()),
      yearsExperience: v.optional(v.number()),

      // --- Shared onboarding fields --------------------------------------
      classOrYear: v.optional(v.string()),
      country: v.optional(v.string()),
      city: v.optional(v.string()),
      educationLevel: v.optional(v.string()),
      biggestChallenge: v.optional(v.string()),
      studyInterests: v.optional(v.array(v.string())),
      targetCountries: v.optional(v.array(v.string())),
      referralCode: v.optional(v.string()),
      phone: v.optional(v.string()),

      // --- School admin onboarding fields --------------------------------
      institutionName: v.optional(v.string()),
      institutionWebsite: v.optional(v.string()),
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

      // --- Counsellor onboarding fields ----------------------------------
      organizationName: v.optional(v.string()),
      organizationWebsite: v.optional(v.string()),
      counsellingArea: v.optional(v.string()),
      studentsSupportedCount: v.optional(v.number()),
      targetRegions: v.optional(v.array(v.string())),
      educationRelationship: v.optional(v.string()),
      joinReason: v.optional(v.string()),

      // --- Academic operating system --------------------------------
      // Links a user to a school class record (src/convex/schema.ts
      // `classes`). Set by the school admin or auto-linked when the
      // student's onboarding class matches a class in their school.
      schoolClassId: v.optional(v.id("classes")),
    }).index("email", ["email"]), // index for the email. do not remove or modify

    // --- Competition system -------------------------------------------
    // Real, Convex-backed competitions. `status` is the admin-controlled
    // lifecycle (draft / upcoming); the live / completed states are derived
    // from startAt / endAt at read time (see effectiveStatus in
    // src/lib/competitions.ts), so competitions auto-transition without a
    // cron job. Only non-draft, non-cancelled competitions are visible to
    // students. `questions` includes correct answers so scoring is always
    // computed server-side; the client only ever receives questions for a
    // competition the student has joined while it is live.
    competitions: defineTable({
      title: v.string(),
      description: v.string(),
      subject: v.string(),
      category: v.string(),
      difficulty: v.union(
        v.literal("Easy"),
        v.literal("Medium"),
        v.literal("Hard"),
      ),
      startAt: v.number(), // epoch ms
      endAt: v.number(), // epoch ms
      durationMin: v.number(),
      status: v.union(
        v.literal("draft"),
        v.literal("upcoming"),
        v.literal("live"),
        v.literal("completed"),
        v.literal("cancelled"),
      ),
      xpReward: v.number(),
      participantLimit: v.number(),
      questions: v.array(
        v.object({
          question: v.string(),
          options: v.array(v.string()),
          correctIndex: v.number(),
          explanation: v.optional(v.string()),
        }),
      ),
      createdBy: v.id("users"),
      createdAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_start", ["startAt"]),

    // One row per student who joined a competition. XP / score / rank are
    // written only by the server during competitions.submit — never by the
    // client.
    competitionParticipants: defineTable({
      competitionId: v.id("competitions"),
      userId: v.id("users"),
      joinedAt: v.number(),
      startedAt: v.optional(v.number()),
      status: v.union(
        v.literal("joined"),
        v.literal("in_progress"),
        v.literal("completed"),
      ),
      score: v.optional(v.number()),
      totalQuestions: v.optional(v.number()),
      accuracy: v.optional(v.number()), // 0–100
      timeTakenMs: v.optional(v.number()),
      rank: v.optional(v.number()),
      xpEarned: v.optional(v.number()),
      answers: v.optional(v.array(v.number())), // selected option index per question
      completedAt: v.optional(v.number()),
    })
      .index("by_competition", ["competitionId"])
      .index("by_user", ["userId"]),

    // Server-awarded achievements. `key` is unique per user; awarding is
    // idempotent so an achievement can never be granted twice.
    achievements: defineTable({
      userId: v.id("users"),
      key: v.string(),
      label: v.string(),
      emoji: v.string(),
      description: v.optional(v.string()),
      earnedAt: v.number(),
    }).index("by_user", ["userId"]),

    // purchases records orders for catalog products. The checkout action
    // (src/convex/payments.ts) inserts demo orders today; once a payment
    // gateway (Paddle or another) is wired up, its webhook should insert
    // pending/paid orders through purchases.recordPurchase.
    purchases: defineTable({
      userId: v.string(), // convex user id of the buyer
      productSlug: v.string(), // product slug from src/lib/catalog.ts
      productName: v.string(), // snapshot of the product name
      amount: v.number(), // price in cents
      currency: v.string(), // e.g. "usd"
      status: v.union(
        v.literal("demo"), // placed without a connected gateway
        v.literal("pending"), // payment started
        v.literal("paid"), // payment confirmed
      ),
      provider: v.string(), // "demo" | "paddle" | "stripe" | ...
    }).index("by_user", ["userId"]),

    // One row per affiliate-joined user. `code` is the unique public
    // referral code used in /join?ref=CODE links.
    affiliates: defineTable({
      userId: v.id("users"), // the user account that owns this affiliate code // convex user id of the affiliate
      code: v.string(), // unique referral code, e.g. "ABC123"
      status: v.union(v.literal("active"), v.literal("disabled")),
    })
      .index("by_user", ["userId"])
      .index("by_code", ["code"]),

    // Server-verified referral activity: link clicks, attributed signups
    // and conversions. Commission values are computed on the server from
    // real purchases — never from client input.
    referralEvents: defineTable({
      affiliateUserId: v.id("users"), // the affiliate who owns this event
      kind: v.union(
        v.literal("click"), // a referral link was opened
        v.literal("signup"), // a new account was attributed to this affiliate
        v.literal("conversion"), // an attributed account made a qualifying purchase
      ),
      refCode: v.string(), // code used when the event happened
      revenueCents: v.optional(v.number()), // conversion: purchase amount in cents
      commissionCents: v.optional(v.number()), // conversion: 30% of revenueCents
      status: v.optional(v.union(v.literal("pending"), v.literal("approved"), v.literal("paid"), v.literal("rejected"))), // conversion lifecycle
      customerKind: v.optional(v.union(v.literal("student"), v.literal("school"))),
      customerUserId: v.optional(v.id("users")), // attributed account (signup/conversion events)
    }).index("by_affiliate", ["affiliateUserId"]),

    // Human tutoring marketplace bookings. Tutors themselves are public
    // catalog data (src/lib/tutors.ts); bookings are the real, private state.
    tutorBookings: defineTable({
      studentUserId: v.string(), // the signed-in student who booked
      tutorId: v.string(), // slug from src/lib/tutors.ts
      tutorName: v.string(), // snapshot of the tutor's name
      subject: v.string(),
      scheduledAt: v.number(), // epoch ms
      durationMin: v.number(),
      priceCents: v.number(), // derived server-side from the tutor's rate
      status: v.union(
        v.literal("requested"),
        v.literal("confirmed"),
        v.literal("completed"),
        v.literal("cancelled"),
      ),
      notes: v.optional(v.string()),
      // Set once the student pays for a confirmed session. Today the demo
      // payment seam sets this directly; a real gateway webhook would too.
      paid: v.optional(v.boolean()),
    })
      .index("by_student", ["studentUserId"])
      .index("by_tutor", ["tutorId"]),

    // Safety & moderation: students can report a tutor or a problem with a
    // session. Reports are reviewed by the Zorbi team.
    tutorReports: defineTable({
      tutorId: v.string(),
      reporterUserId: v.string(),
      reason: v.string(),
      details: v.optional(v.string()),
    }).index("by_tutor", ["tutorId"]),

    // Tutor-side onboarding applications. Real tutor profiles are reviewed
    // and approved by Zorbi before they appear in the marketplace.
    tutorApplications: defineTable({
      userId: v.string(),
      name: v.string(),
      subjects: v.array(v.string()),
      desiredRateCents: v.number(), // the tutor sets their own rate
      bio: v.optional(v.string()),
      status: v.union(
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected"),
      ),
      // The public marketplace profile linked to this application. In
      // production the Zorbi team sets this when the application is
      // approved; the tutor workspace exposes it as a demo preview so the
      // full request → confirm → pay → complete loop can be exercised.
      tutorId: v.optional(v.string()),
    }).index("by_user", ["userId"]),

    /* ---------------------------------------------------------------- */
    /* Academic operating system — schools, classes, teachers, lessons   */
    /* ---------------------------------------------------------------- */

    // Real school records, created by school admins. `slug` is the public
    // url key and matches the `schoolSlug` stored on users who belong to
    // the school. Only fields a school marks public appear on its profile.
    schoolProfiles: defineTable({
      slug: v.string(), // public url slug, e.g. "beacon-school"
      name: v.string(),
      country: v.string(),
      city: v.optional(v.string()),
      board: v.optional(v.string()), // e.g. "CBSE", "IB"
      type: v.optional(v.string()), // e.g. "Private", "Public"
      adminUserId: v.optional(v.id("users")), // the school_admin who owns it
      publicProfile: v.boolean(), // whether the profile is publicly visible
      publicBlurb: v.optional(v.string()),
      createdAt: v.number(),
      // --- School Network profile approval ---
      profileApprovalStatus: v.optional(v.union(
        v.literal("pending"), // school enabled public but Zorbi hasn't approved
        v.literal("approved"), // Zorbi approved the public profile
        v.literal("rejected"), // Zorbi rejected the profile
        v.literal("suspended"), // Zorbi suspended the profile
      )),
      profileApprovalReason: v.optional(v.string()),
      profileApprovedAt: v.optional(v.number()),
    })
      .index("by_slug", ["slug"])
      .index("by_admin", ["adminUserId"]),

    // Academic years, e.g. "2026 Academic Year". One active year at a time.
    academicYears: defineTable({
      schoolId: v.id("schoolProfiles"),
      name: v.string(),
      startDate: v.number(), // epoch ms
      endDate: v.number(),
      isActive: v.boolean(),
      createdAt: v.number(),
    })
      .index("by_school", ["schoolId"])
      .index("by_active", ["schoolId", "isActive"]),

    // School classes, e.g. "9-A". Grade is the human label ("Grade 9").
    classes: defineTable({
      schoolId: v.id("schoolProfiles"),
      academicYearId: v.id("academicYears"),
      name: v.string(), // e.g. "9-A"
      grade: v.string(), // e.g. "Grade 9"
      createdAt: v.number(),
    })
      .index("by_school", ["schoolId"])
      .index("by_year", ["academicYearId"]),

    // Teacher records within a school. Linked to a user account by
    // `userId` (or matched by email) so a signed-in teacher sees their own
    // dashboard. `subjects` mirrors the subjects they teach.
    teachers: defineTable({
      schoolId: v.id("schoolProfiles"),
      userId: v.optional(v.id("users")),
      name: v.string(),
      email: v.optional(v.string()),
      subjects: v.array(v.string()),
      createdAt: v.number(),
    })
      .index("by_school", ["schoolId"])
      .index("by_user", ["userId"]),

    // Which teacher teaches which subject in which class.
    classAssignments: defineTable({
      classId: v.id("classes"),
      teacherId: v.id("teachers"),
      subject: v.string(),
      createdAt: v.number(),
    })
      .index("by_class", ["classId"])
      .index("by_teacher", ["teacherId"]),

    // The academic calendar: one row per scheduled lesson. This is the
    // structured heart of Zorbi — class → subject → chapter → topic → date
    // → teacher → status. Status lifecycle:
    //   scheduled → completed | rescheduled | cancelled
    // A lesson whose date passed without completion is "needs_update"
    // (derived at read time), prompting the teacher to explain.
    lessons: defineTable({
      schoolId: v.id("schoolProfiles"),
      academicYearId: v.id("academicYears"),
      classId: v.id("classes"),
      subject: v.string(),
      chapter: v.string(),
      topic: v.string(),
      scheduledAt: v.number(), // epoch ms of the lesson day
      teacherId: v.optional(v.id("teachers")),
      status: v.union(
        v.literal("scheduled"),
        v.literal("completed"),
        v.literal("rescheduled"),
        v.literal("cancelled"),
      ),
      missedReason: v.optional(v.string()), // why a lesson wasn't taught
      rescheduledFrom: v.optional(v.number()), // original date (history)
      completedAt: v.optional(v.number()),
      notes: v.optional(v.string()),
      quizId: v.optional(v.id("teacherQuizzes")), // quiz for this lesson
      createdAt: v.number(),
    })
      .index("by_school", ["schoolId"])
      .index("by_class", ["classId"])
      .index("by_teacher", ["teacherId"])
      .index("by_date", ["scheduledAt"]),

    // Uploaded schemes of study / syllabi / calendars (school admin). The
    // file lives in Convex storage; the structured plan lives in `lessons`.
    schemeUploads: defineTable({
      schoolId: v.id("schoolProfiles"),
      name: v.string(),
      kind: v.union(
        v.literal("scheme-of-study"),
        v.literal("syllabus"),
        v.literal("academic-calendar"),
        v.literal("exam-schedule"),
        v.literal("other"),
      ),
      storageId: v.id("_storage"),
      mimeType: v.string(),
      sizeBytes: v.number(),
      uploadedAt: v.number(),
    }).index("by_school", ["schoolId"]),

    // Teacher-created quizzes (draft → published → closed). Questions
    // include correct answers so scoring is always server-side; the client
    // only receives options while the student is taking the quiz.
    teacherQuizzes: defineTable({
      schoolId: v.id("schoolProfiles"),
      classId: v.id("classes"),
      subject: v.string(),
      lessonId: v.optional(v.id("lessons")), // quiz attached to a lesson
      title: v.string(),
      description: v.optional(v.string()),
      timeLimitMin: v.number(),
      showExplanations: v.boolean(),
      status: v.union(
        v.literal("draft"),
        v.literal("published"),
        v.literal("closed"),
      ),
      questions: v.array(
        v.object({
          question: v.string(),
          type: v.union(
            v.literal("mcq"),
            v.literal("truefalse"),
            v.literal("short"),
          ),
          options: v.array(v.string()),
          correctIndex: v.optional(v.number()), // for mcq / truefalse
          correctText: v.optional(v.string()), // for short answers
          explanation: v.optional(v.string()),
          difficulty: v.union(
            v.literal("Easy"),
            v.literal("Medium"),
            v.literal("Hard"),
          ),
        }),
      ),
      xpCompletion: v.number(), // XP for finishing the quiz
      xpHighScore: v.number(), // bonus for ≥ 70% accuracy
      xpPerfect: v.number(), // bonus for 100% accuracy
      createdBy: v.id("users"),
      createdAt: v.number(),
    })
      .index("by_class", ["classId"])
      .index("by_school", ["schoolId"]),

    // Student attempts on teacher quizzes. One completed attempt per
    // student per quiz (enforced server-side — no XP farming). Answers,
    // score, accuracy and XP are written only by the server.
    quizAttempts: defineTable({
      quizId: v.id("teacherQuizzes"),
      studentUserId: v.id("users"),
      startedAt: v.number(),
      completedAt: v.optional(v.number()),
      answers: v.array(v.string()), // selected option id / typed answer
      score: v.optional(v.number()),
      total: v.optional(v.number()),
      accuracy: v.optional(v.number()), // 0–100
      xpEarned: v.optional(v.number()),
      xpBreakdown: v.optional(
        v.object({
          completion: v.number(),
          highScore: v.number(),
          perfect: v.number(),
        }),
      ),
      status: v.union(v.literal("in_progress"), v.literal("completed")),
    })
      .index("by_quiz", ["quizId"])
      .index("by_student", ["studentUserId"])
      .index("by_student_quiz", ["studentUserId", "quizId"]),

    // Per-user notifications (teachers get schedule reminders; students can
    // later get quiz/achievement nudges). Deduped server-side by kind+ref.
    notifications: defineTable({
      userId: v.id("users"),
      kind: v.string(), // e.g. "lesson_today", "quiz_reminder", "lesson_update"
      ref: v.optional(v.string()), // stable dedupe key, e.g. lesson id
      title: v.string(),
      message: v.string(),
      link: v.optional(v.string()),
      readAt: v.optional(v.number()),
      createdAt: v.number(),
    }).index("by_user", ["userId"]),

    // Proposed recovery plans when a class falls behind its schedule.
    // Approval is required before anything changes the academic plan.
    recoveryPlans: defineTable({
      schoolId: v.id("schoolProfiles"),
      classId: v.id("classes"),
      subject: v.string(),
      delayDays: v.number(),
      reason: v.string(),
      suggestedAt: v.number(),
      status: v.union(
        v.literal("proposed"),
        v.literal("approved"),
        v.literal("dismissed"),
      ),
      actions: v.array(
        v.object({
          action: v.string(), // e.g. "combine", "add_lesson", "shift"
          detail: v.string(),
        }),
      ),
      approvedAt: v.optional(v.number()),
    })
      .index("by_school", ["schoolId"])
      .index("by_class", ["classId"]),

    // Zorbi seasons — the global school competition calendar. Multiple
    // seasons are supported without destroying historical rankings.
    seasons: defineTable({
      name: v.string(), // e.g. "Zorbi Academic Season 01"
      code: v.string(), // e.g. "S01"
      startDate: v.number(),
      endDate: v.number(),
      status: v.union(v.literal("upcoming"), v.literal("active"), v.literal("ended")),
      createdAt: v.number(),
    }).index("by_status", ["status"]),

    // Normalized school performance points per season, computed server-side
    // from real metrics (pulse, participation, consistency, improvement).
    // Never ranked by raw XP — a 300-student school competes fairly with a
    // 10,000-student school.
    schoolSeasonPoints: defineTable({
      seasonId: v.id("seasons"),
      schoolId: v.id("schoolProfiles"),
      points: v.number(),
      breakdown: v.optional(
        v.object({
          pulse: v.number(),
          participation: v.number(),
          consistency: v.number(),
          improvement: v.number(),
        }),
      ),
      updatedAt: v.number(),
    })
      .index("by_season", ["seasonId"])
      .index("by_school", ["schoolId"]),

    // Public pre-launch waitlist — gamified onboarding with email OTP verification.
    // Only inserted by waitlist.submitWaitlistOnboarding or legacy requestWaitlistOtp.
    waitlist: defineTable({
      email: v.string(),
      source: v.optional(v.string()),
      userId: v.optional(v.id("users")),
      verified: v.optional(v.boolean()),
      otpCode: v.optional(v.string()),
      otpExpiry: v.optional(v.number()),
      otpSentAt: v.optional(v.number()),
      otpAttempts: v.optional(v.number()),
      createdAt: v.number(),
      updatedAt: v.optional(v.number()),
      // --- Onboarding answers (set once per record, preserved across retries) ---
      firstName: v.optional(v.string()),
      role: v.optional(v.union(
        v.literal("student"), v.literal("parent"), v.literal("teacher"),
        v.literal("school_admin"), v.literal("counsellor"), v.literal("other"),
      )),
      countryCode: v.optional(v.string()),
      city: v.optional(v.string()),
      // Student-specific
      educationLevel: v.optional(v.string()),
      classOrYear: v.optional(v.string()),
      ageRange: v.optional(v.string()),
      studyInterests: v.optional(v.array(v.string())),
      primaryGoal: v.optional(v.string()),
      targetCountries: v.optional(v.array(v.string())),
      biggestChallenge: v.optional(v.string()),
      // Parent-specific
      childEducationLevel: v.optional(v.string()),
      // Teacher-specific
      subjectsTaught: v.optional(v.array(v.string())),
      educationLevelsTaught: v.optional(v.array(v.string())),
      institutionName: v.optional(v.string()),
      institutionWebsite: v.optional(v.string()),
      // School admin-specific
      institutionRole: v.optional(v.string()),
      institutionType: v.optional(v.string()),
      studentCountRange: v.optional(v.string()),
      foundingSchoolInterest: v.optional(v.string()),
      // Counsellor-specific
      counsellingArea: v.optional(v.string()),
      partnershipInterest: v.optional(v.string()),

      // Referral
      referralSource: v.optional(v.string()),
      // Consent
      marketingConsent: v.optional(v.boolean()),
      marketingConsentAt: v.optional(v.number()),
      consentPolicyVersion: v.optional(v.string()),
      // Welcome email tracking
      verificationStatus: v.optional(v.union(
        v.literal("pending"), v.literal("verified"), v.literal("failed"),
        v.literal("rejected"),
      )),
      verifiedAt: v.optional(v.number()),
      welcomeEmailStatus: v.optional(v.union(
        v.literal("pending"), v.literal("sent"), v.literal("failed"),
      )),
      welcomeEmailSentAt: v.optional(v.number()),
      welcomeEmailMessageId: v.optional(v.string()),
      // Unsubscribe token for marketing emails
      unsubscribeToken: v.optional(v.string()),
      // --- Founding-partner workflow fields (admin review on waitlist) ---
      foundingPartnerStatus: v.optional(v.string()),
      adminReviewedAt: v.optional(v.number()),
      adminReviewedBy: v.optional(v.id("users")),
      adminReviewNotes: v.optional(v.string()),
    })
      .index("by_email", ["email"])
      .index("by_role", ["role"])
      .index("by_verified", ["verified"]),

    // School waitlist applications — public form for schools to apply.
    // Only insertable via schoolWaitlist.apply; status changes are admin-only.
    schoolWaitlist: defineTable({
      referenceId: v.string(), // public-facing ID, e.g. "ZW-2026-001" (never internal _id)
      schoolName: v.string(),
      schoolType: v.string(), // e.g. "Private", "Public", "Charter"
      city: v.string(),
      country: v.string(),
      website: v.optional(v.string()),
      numberOfStudents: v.number(),
      contactName: v.string(),
      contactRole: v.string(), // e.g. "Principal", "VP", "IT Director"
      contactEmail: v.string(),
      contactPhone: v.optional(v.string()),
      helpWith: v.string(), // what they want Zorbi to help with
      message: v.optional(v.string()),
      status: v.union(
        v.literal("pending"),
        v.literal("under_review"),
        v.literal("contacted"),
        v.literal("approved"),
        v.literal("pilot"),
        v.literal("rejected"),
      ),
      internalNotes: v.optional(v.string()),
      statusHistory: v.array(
        v.object({
          status: v.string(),
          changedAt: v.number(),
          note: v.optional(v.string()),
        }),
      ),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_email", ["contactEmail"])
      .index("by_reference", ["referenceId"])
      .index("by_status", ["status"]),

    // --- XP transaction ledger ---
    // Every XP award is recorded here with a reason, source, and timestamp.
    // This is the authoritative source for XP calculations — the user.xp
    // field is a denormalized cache that must always match the sum of
    // approved transactions.
    xpTransactions: defineTable({
      userId: v.id("users"),
      amount: v.number(), // positive = earned, negative = deducted
      reason: v.string(), // human-readable: "onboarding", "quiz_completion", etc.
      sourceType: v.string(), // "onboarding" | "competition" | "quiz" | "admin"
      sourceId: v.optional(v.string()), // idempotency key: quiz attempt id, competition id, etc.
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_source", ["sourceType", "sourceId"]),

    // --- School memberships ---
    // Proper relational link between users and schools. Replaces the
    // string-based schoolSlug approach for authorization checks.
    schoolMemberships: defineTable({
      schoolId: v.id("schoolProfiles"),
      userId: v.id("users"),
      role: v.union(
        v.literal("student"),
        v.literal("teacher"),
        v.literal("admin"),
      ),
      classId: v.optional(v.id("classes")), // student's class
      joinedAt: v.number(),
      status: v.union(
        v.literal("active"),
        v.literal("removed"),
      ),
    })
      .index("by_school", ["schoolId"])
      .index("by_user", ["userId"])
      .index("by_school_user", ["schoolId", "userId"]),

    // --- Joining codes ---
    // Secure, short-lived codes for students/teachers to join a school or
    // class. Codes are alphanumeric, scoped to a school, and support
    // revocation.
    joiningCodes: defineTable({
      schoolId: v.id("schoolProfiles"),
      code: v.string(), // 8-char alphanumeric, no ambiguous chars
      scope: v.union(
        v.literal("school"),
        v.literal("class"),
      ),
      classId: v.optional(v.id("classes")), // required when scope=class
      role: v.union(
        v.literal("student"),
        v.literal("teacher"),
      ),
      createdBy: v.id("users"),
      revokedAt: v.optional(v.number()),
      maxUses: v.optional(v.number()), // null = unlimited
      useCount: v.number(),
      expiresAt: v.number(),
      createdAt: v.number(),
    })
      .index("by_code", ["code"])
      .index("by_school", ["schoolId"]),

    // --- System configuration ---
    // Permanent key-value store for one-time operations (e.g., bootstrap).
    // Cannot be deleted or modified by normal application code.
    systemConfig: defineTable({
      key: v.string(),
      value: v.any(),
      createdAt: v.number(),
    }).index("by_key", ["key"]),

    // Blog posts written in the Zorbi admin portal (src/pages/AdminBlog.tsx)
    // and rendered publicly at /blog. `sections` is the plain-text model:
    // each section has an optional heading and 1+ paragraphs of plain text
    // (no markdown). Only `published` posts appear on the public site.
    blogPosts: defineTable({
      title: v.string(),
      slug: v.string(),
      excerpt: v.string(),
      category: v.string(),
      author: v.string(),
      role: v.string(),
      accent: v.string(), // hex color used for the header gradient
      sections: v.array(
        v.object({
          heading: v.optional(v.string()),
          paragraphs: v.array(v.string()),
        }),
      ),
      published: v.boolean(),
      publishedAt: v.optional(v.number()), // set once, kept on republish
      readTime: v.string(), // e.g. "4 min read", computed from word count
      seoTitle: v.optional(v.string()),
      seoDescription: v.optional(v.string()),
      createdBy: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_slug", ["slug"])
      .index("by_published", ["published"])
      .index("by_updated", ["updatedAt"]),

    // =====================================================================
    // School Network — Challenges, Achievements, Referrals, Leads
    // =====================================================================

    // Notification delivery records — persistent, idempotent tracking.
    schoolNotificationDelivery: defineTable({
      eventType: v.string(), // "challenge_invitation" | "challenge_accepted" | etc.
      recipientEmail: v.string(),
      idempotencyKey: v.string(), // unique per event+recipient
      status: v.union(
        v.literal("pending"),
        v.literal("sent"),
        v.literal("failed"),
      ),
      providerMessageId: v.optional(v.string()),
      attempts: v.number(),
      lastError: v.optional(v.string()),
      createdAt: v.number(),
      sentAt: v.optional(v.number()),
    })
      .index("by_idempotency", ["idempotencyKey"])
      .index("by_recipient", ["recipientEmail"]),

    // Extended public profile fields on schoolProfiles. Safe to read
    // publicly; sensitive fields stay server-only.
    // (schoolProfiles already has: slug, name, country, city, board, type,
    //  adminUserId, publicProfile, publicBlurb, createdAt)
    // Additional fields added inline:
    schoolNetworkProfile: defineTable({
      schoolId: v.id("schoolProfiles"),
      description: v.optional(v.string()),
      logoUrl: v.optional(v.string()),
      website: v.optional(v.string()),
      memberSince: v.number(),
      challengesCompleted: v.number(),
      challengesWon: v.number(),
      totalChallengePoints: v.number(),
      participatingStudents: v.number(),
      showActiveChallenges: v.boolean(),
      referralCode: v.string(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_school", ["schoolId"])
      .index("by_referral", ["referralCode"]),

    // School challenges — one school challenges another.
    schoolChallenges: defineTable({
      challengerSchoolId: v.id("schoolProfiles"),
      opponentSchoolId: v.id("schoolProfiles"),
      title: v.string(),
      description: v.optional(v.string()),
      startAt: v.number(),
      endAt: v.number(),
      eligibleSubjects: v.optional(v.array(v.string())),
      eligibleGrades: v.optional(v.array(v.string())),
      visibility: v.union(v.literal("public"), v.literal("private")),
      scoringMode: v.union(v.literal("verified_xp")),
      participationLimit: v.optional(v.number()),
      status: v.union(
        v.literal("draft"),
        v.literal("sent"),
        v.literal("accepted"),
        v.literal("declined"),
        v.literal("scheduled"),
        v.literal("active"),
        v.literal("completed"),
        v.literal("cancelled"),
      ),
      result: v.optional(v.union(
        v.literal("challenger_won"),
        v.literal("opponent_won"),
        v.literal("draw"),
      )),
      challengerScore: v.number(),
      opponentScore: v.number(),
      challengerParticipantCount: v.number(),
      opponentParticipantCount: v.number(),
      createdBy: v.id("users"),
      acceptedBy: v.optional(v.id("users")),
      completedAt: v.optional(v.number()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_challenger", ["challengerSchoolId"])
      .index("by_opponent", ["opponentSchoolId"])
      .index("by_status", ["status"])
      .index("by_start", ["startAt"]),

    // Challenge score ledger — one entry per verified XP contribution.
    challengeScores: defineTable({
      challengeId: v.id("schoolChallenges"),
      schoolId: v.id("schoolProfiles"),
      studentUserId: v.id("users"),
      sourceType: v.string(), // "quiz" | "competition" | "teacher_quiz"
      sourceId: v.string(), // quiz attempt id, competition id, etc.
      points: v.number(),
      createdAt: v.number(),
    })
      .index("by_challenge", ["challengeId"])
      .index("by_challenge_school", ["challengeId", "schoolId"])
      .index("by_source", ["sourceType", "sourceId"]),

    // School achievements — server-awarded, idempotent.
    schoolAchievements: defineTable({
      schoolId: v.id("schoolProfiles"),
      key: v.string(), // e.g. "first_challenge_won", "cross_border"
      label: v.string(),
      description: v.optional(v.string()),
      earnedAt: v.number(),
    })
      .index("by_school", ["schoolId"])
      .index("by_school_key", ["schoolId", "key"]),

    // School referral events — track visits, applications, qualifications.
    schoolReferralEvents: defineTable({
      referralCode: v.string(),
      kind: v.union(
        v.literal("visit"),
        v.literal("application"),
        v.literal("qualified"),
      ),
      referredSchoolId: v.optional(v.id("schoolProfiles")),
      applicantEmail: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_referral", ["referralCode"])
      .index("by_school", ["referredSchoolId"]),

    // "Bring Zorbi to My School" leads — public interest form.
    zorbiLeads: defineTable({
      name: v.string(),
      role: v.string(),
      schoolName: v.string(),
      city: v.string(),
      country: v.string(),
      email: v.string(),
      message: v.optional(v.string()),
      consentToContact: v.boolean(),
      status: v.union(
        v.literal("new"),
        v.literal("reviewed"),
        v.literal("contacted"),
        v.literal("converted"),
      ),
      createdAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_email", ["email"]),

    // =====================================================================
    // Founding School Partner Program
    // =====================================================================

    foundingApplications: defineTable({
      userId: v.id("users"),
      schoolName: v.string(),
      institutionType: v.string(),
      country: v.string(),
      city: v.string(),
      website: v.optional(v.string()),
      adminFullName: v.string(),
      adminPosition: v.string(),
      officialEmail: v.string(),
      phone: v.optional(v.string()),
      studentCount: v.optional(v.number()),
      teacherCount: v.optional(v.number()),
      educationLevels: v.optional(v.array(v.string())),
      reasonForJoining: v.optional(v.string()),
      description: v.optional(v.string()),
      logoUrl: v.optional(v.string()),
      preferredSlug: v.optional(v.string()),
      agreedToTerms: v.boolean(),
      consentToContact: v.boolean(),
      status: v.union(
        v.literal("draft"),
        v.literal("submitted"),
        v.literal("payment_pending"),
        v.literal("payment_under_review"),
        v.literal("under_review"),
        v.literal("additional_info_required"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("suspended"),
      ),
      schoolProfileId: v.optional(v.id("schoolProfiles")),
      reviewNotes: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.number(),
      // --- Founding-school application fields (written by onboarding.ts) --
      referralCode: v.optional(v.string()),
      institutionAddress: v.optional(v.string()),
      curriculum: v.optional(v.string()),
      totalStaffCount: v.optional(v.number()),
      staffRoleCategories: v.optional(v.array(v.string())),
      schoolContactEmail: v.optional(v.string()),
      schoolGoals: v.optional(v.string()),
      institutionalChallenge: v.optional(v.string()),
      foundingPartnerInterest: v.optional(v.boolean()),
    })
      .index("by_user", ["userId"])
      .index("by_status", ["status"])
      .index("by_email", ["officialEmail"]),

    foundingPayments: defineTable({
      applicationId: v.id("foundingApplications"),
      userId: v.id("users"),
      paymentMethod: v.union(
        v.literal("jazzcash"),
        v.literal("easypaisa"),
        v.literal("bank_transfer"),
        v.literal("raast"),
      ),
      senderName: v.string(),
      senderAccount: v.optional(v.string()),
      senderPhone: v.optional(v.string()),
      amount: v.number(),
      currency: v.optional(v.string()),
      transactionId: v.string(),
      paymentDate: v.number(),
      receiptStorageId: v.optional(v.id("_storage")),
      receiptUrl: v.optional(v.string()),
      note: v.optional(v.string()),
      status: v.union(
        v.literal("submitted"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("refunded"),
      ),
      reviewedBy: v.optional(v.id("users")),
      reviewedAt: v.optional(v.number()),
      reviewNotes: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_application", ["applicationId"])
      .index("by_user", ["userId"])
      .index("by_transaction", ["transactionId"]),

    // Audit trail for sensitive school-network actions.
    schoolAuditLog: defineTable({
      actorUserId: v.id("users"),
      action: v.string(), // e.g. "challenge_sent", "profile_updated"
      targetSchoolId: v.optional(v.id("schoolProfiles")),
      details: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_actor", ["actorUserId"])
      .index("by_target", ["targetSchoolId"]),

    /* ==================================================================
       Campus Partner Program — commission ledger, referrals, payouts.
       See src/convex/campusPartners.ts. Financial fields are written
       exclusively by internal server functions; the client can never
       create commission entries or set amounts.
       ================================================================== */

    campusPartnerApplications: defineTable({
      userId: v.id("users"),
      fullName: v.string(),
      country: v.string(),
      city: v.string(),
      phone: v.string(),
      currentRole: v.string(),
      schoolAffiliation: v.string(),
      whyPartner: v.string(),
      outreachMethods: v.array(v.string()),
      termsAgree: v.boolean(),
      noSpamAgree: v.boolean(),
      ageConfirm: v.boolean(),
      status: v.union(
        v.literal("draft"),
        v.literal("submitted"),
        v.literal("under_review"),
        v.literal("additional_info_required"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("suspended"),
      ),
      reviewedBy: v.optional(v.id("users")),
      reviewNotes: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_status", ["status"]),

    campusPartnerProfiles: defineTable({
      userId: v.id("users"),
      applicationId: v.id("campusPartnerApplications"),
      partnerCode: v.string(),
      referralLink: v.string(),
      fullName: v.string(),
      country: v.string(),
      city: v.string(),
      status: v.union(
        v.literal("active"),
        v.literal("suspended"),
      ),
      approvedAt: v.number(),
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_code", ["partnerCode"])
      .index("by_status", ["status"]),

    campusReferralVisits: defineTable({
      partnerUserId: v.id("users"),
      partnerCode: v.string(),
      createdAt: v.number(),
    })
      .index("by_partner", ["partnerUserId"])
      .index("by_code", ["partnerCode"]),

    campusReferralAttributions: defineTable({
      partnerUserId: v.id("users"),
      partnerCode: v.string(),
      applicationId: v.id("foundingApplications"),
      lockedAt: v.number(),
      status: v.union(
        v.literal("active"),
        v.literal("reversed"),
        v.literal("disputed"),
      ),
      reversedReason: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_partner", ["partnerUserId"])
      .index("by_application", ["applicationId"])
      .index("by_code", ["partnerCode"]),

    campusSchoolIntroductions: defineTable({
      partnerUserId: v.id("users"),
      schoolName: v.string(),
      country: v.string(),
      city: v.string(),
      website: v.optional(v.string()),
      contactName: v.optional(v.string()),
      contactRole: v.optional(v.string()),
      contactEmailOrPhone: v.optional(v.string()),
      relationship: v.string(),
      notes: v.optional(v.string()),
      status: v.optional(v.union(
        v.literal("submitted"),
        v.literal("reviewed"),
        v.literal("converted"),
        v.literal("rejected"),
      )),
      createdAt: v.number(),
    })
      .index("by_partner", ["partnerUserId"]),

    campusCommissionLedger: defineTable({
      partnerUserId: v.id("users"),
      partnerCode: v.string(),
      schoolPaymentId: v.id("foundingPayments"),
      grossAmount: v.number(),
      excludedAmount: v.number(),
      netRevenue: v.number(),
      commissionRate: v.number(),
      commissionAmount: v.number(),
      subscriptionMonth: v.number(),
      currency: v.string(),
      status: v.union(
        v.literal("pending"),
        v.literal("cleared"),
        v.literal("reserved"),
        v.literal("paid"),
        v.literal("reversed"),
      ),
      idempotencyKey: v.string(),
      clearedAt: v.optional(v.number()),
      approvedAt: v.optional(v.number()),
      paidAt: v.optional(v.number()),
      reversalReason: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_partner", ["partnerUserId"])
      .index("by_idempotency", ["idempotencyKey"])
      .index("by_status", ["status"]),

    campusPayoutAccounts: defineTable({
      partnerUserId: v.id("users"),
      method: v.union(
        v.literal("jazzcash"),
        v.literal("easypaisa"),
        v.literal("bank_transfer"),
      ),
      accountTitle: v.string(),
      accountNumber: v.string(),
      bankName: v.optional(v.string()),
      iban: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_partner", ["partnerUserId"]),

    campusPayouts: defineTable({
      partnerUserId: v.id("users"),
      commissionEntryIds: v.array(v.id("campusCommissionLedger")),
      amount: v.number(),
      currency: v.string(),
      method: v.string(),
      accountDetails: v.optional(v.string()),
      status: v.union(
        v.literal("requested"),
        v.literal("under_review"),
        v.literal("approved"),
        v.literal("paid"),
        v.literal("rejected"),
        v.literal("reversed"),
      ),
      reviewedBy: v.optional(v.id("users")),
      approvedAt: v.optional(v.number()),
      paymentReference: v.optional(v.string()),
      paidAt: v.optional(v.number()),
      reviewNotes: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_partner", ["partnerUserId"])
      .index("by_status", ["status"]),

    campusAuditLog: defineTable({
      actorUserId: v.id("users"),
      action: v.string(),
      targetPartnerUserId: v.optional(v.id("users")),
      details: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_actor", ["actorUserId"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
