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

      referredBy: v.optional(v.string()),

      // --- Gamified student onboarding profile --------------------------
      onboardingRole: v.optional(
        v.union(
          v.literal("student"),
          v.literal("parent"),
          v.literal("teacher"),
          v.literal("school_admin"),
          v.literal("counsellor"),
          v.literal("other"),
        ),
      ),
      schoolSlug: v.optional(v.string()),
      schoolName: v.optional(v.string()),
      schoolWebsite: v.optional(v.string()),
      pendingSchoolName: v.optional(v.string()),
      pendingSchoolWebsite: v.optional(v.string()),
      className: v.optional(v.string()),
      classOrYear: v.optional(v.string()),
      subjects: v.optional(v.array(v.string())),
      primarySubjects: v.optional(v.array(v.string())),
      learningGoals: v.optional(v.array(v.string())),
      primaryGoal: v.optional(v.string()),
      initialQuest: v.optional(v.string()),
      onboardingCompleted: v.optional(v.boolean()),
      onboardingVersion: v.optional(v.number()),
      onboardingCompletedAt: v.optional(v.number()),
      xp: v.optional(v.number()),
      level: v.optional(v.number()),
      streak: v.optional(v.number()),

      // Shared onboarding questions
      country: v.optional(v.string()),
      city: v.optional(v.string()),
      educationLevel: v.optional(v.string()),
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

      // Verification status
      verificationStatus: v.optional(
        v.union(
          v.literal("pending"),
          v.literal("verified"),
          v.literal("rejected"),
        ),
      ),
      verifiedAt: v.optional(v.number()),
      verifiedBy: v.optional(v.id("users")),

      schoolClassId: v.optional(v.id("classes")),
    }).index("email", ["email"]),

    academicYears: defineTable({
      createdAt: v.number(),
      endDate: v.number(),
      isActive: v.boolean(),
      name: v.string(),
      schoolId: v.id("schoolProfiles"),
      startDate: v.number(),
    })
    .index("by_active", ["schoolId", "isActive"])
    .index("by_school", ["schoolId"]),

    achievements: defineTable({
      description: v.optional(v.string()),
      earnedAt: v.number(),
      emoji: v.string(),
      key: v.string(),
      label: v.string(),
      userId: v.id("users"),
    })
    .index("by_user", ["userId"]),

    affiliates: defineTable({
      code: v.string(),
      status: v.union(
        v.literal("active"),
        v.literal("disabled")
      ),
      userId: v.string(),
    })
    .index("by_code", ["code"])
    .index("by_user", ["userId"]),

    blogPosts: defineTable({
      accent: v.string(),
      author: v.string(),
      category: v.string(),
      createdAt: v.number(),
      createdBy: v.id("users"),
      excerpt: v.string(),
      published: v.boolean(),
      publishedAt: v.optional(v.number()),
      readTime: v.string(),
      role: v.string(),
      sections: v.array(v.object({
        heading: v.optional(v.string()),
        paragraphs: v.array(v.string())
      })),
      seoDescription: v.optional(v.string()),
      seoTitle: v.optional(v.string()),
      slug: v.string(),
      title: v.string(),
      updatedAt: v.number(),
    })
    .index("by_published", ["published"])
    .index("by_slug", ["slug"])
    .index("by_updated", ["updatedAt"]),

    campusAuditLog: defineTable({
      action: v.string(),
      actorUserId: v.id("users"),
      createdAt: v.number(),
      details: v.optional(v.string()),
      targetPartnerUserId: v.optional(v.id("users")),
    })
    .index("by_actor", ["actorUserId"])
    .index("by_target", ["targetPartnerUserId"]),

    campusCommissionLedger: defineTable({
      approvedAt: v.optional(v.number()),
      clearanceAt: v.optional(v.number()),
      commissionAmount: v.number(),
      commissionRate: v.number(),
      createdAt: v.number(),
      currency: v.string(),
      excludedAmount: v.number(),
      grossAmount: v.number(),
      idempotencyKey: v.string(),
      netRevenue: v.number(),
      paidAt: v.optional(v.number()),
      partnerCode: v.string(),
      partnerUserId: v.id("users"),
      reversalReason: v.optional(v.string()),
      schoolId: v.optional(v.id("schoolProfiles")),
      schoolPaymentId: v.optional(v.id("foundingPayments")),
      status: v.union(
        v.literal("pending"),
        v.literal("cleared"),
        v.literal("paid"),
        v.literal("reversed")
      ),
      subscriptionMonth: v.number(),
    })
    .index("by_idempotency", ["idempotencyKey"])
    .index("by_partner", ["partnerUserId"]),

    campusPartnerApplications: defineTable({
      ageConfirm: v.boolean(),
      city: v.string(),
      country: v.string(),
      createdAt: v.number(),
      currentRole: v.string(),
      fullName: v.string(),
      noSpamAgree: v.boolean(),
      outreachMethods: v.array(v.string()),
      phone: v.string(),
      reviewNote: v.optional(v.string()),
      reviewedBy: v.optional(v.id("users")),
      schoolAffiliation: v.string(),
      status: v.union(
        v.literal("draft"),
        v.literal("submitted"),
        v.literal("under_review"),
        v.literal("additional_info"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("suspended")
      ),
      termsAgree: v.boolean(),
      updatedAt: v.number(),
      userId: v.id("users"),
      whyPartner: v.string(),
    })
    .index("by_status", ["status"])
    .index("by_user", ["userId"]),

    campusPartnerProfiles: defineTable({
      applicationId: v.id("campusPartnerApplications"),
      approvedAt: v.number(),
      city: v.string(),
      country: v.string(),
      createdAt: v.number(),
      fullName: v.string(),
      partnerCode: v.string(),
      referralLink: v.string(),
      status: v.union(
        v.literal("active"),
        v.literal("suspended")
      ),
      suspendedAt: v.optional(v.number()),
      userId: v.id("users"),
    })
    .index("by_code", ["partnerCode"])
    .index("by_user", ["userId"]),

    campusPayoutAccounts: defineTable({
      accountNumber: v.string(),
      accountTitle: v.string(),
      bankName: v.optional(v.string()),
      createdAt: v.number(),
      iban: v.optional(v.string()),
      method: v.union(
        v.literal("jazzcash"),
        v.literal("easypaisa"),
        v.literal("bank_transfer")
      ),
      partnerUserId: v.id("users"),
      updatedAt: v.number(),
    })
    .index("by_partner", ["partnerUserId"]),

    campusPayouts: defineTable({
      accountDetails: v.string(),
      amount: v.number(),
      approvedAt: v.optional(v.number()),
      commissionEntryIds: v.array(v.id("campusCommissionLedger")),
      createdAt: v.number(),
      currency: v.string(),
      method: v.string(),
      paidAt: v.optional(v.number()),
      partnerUserId: v.id("users"),
      paymentReference: v.optional(v.string()),
      reviewedAt: v.optional(v.number()),
      reviewedBy: v.optional(v.id("users")),
      status: v.union(
        v.literal("requested"),
        v.literal("under_review"),
        v.literal("approved"),
        v.literal("paid"),
        v.literal("rejected")
      ),
    })
    .index("by_partner", ["partnerUserId"])
    .index("by_status", ["status"]),

    campusReferralAttributions: defineTable({
      applicationId: v.id("foundingApplications"),
      createdAt: v.number(),
      lockedAt: v.number(),
      partnerCode: v.string(),
      partnerUserId: v.id("users"),
      reversedReason: v.optional(v.string()),
      status: v.union(
        v.literal("active"),
        v.literal("reversed"),
        v.literal("disputed")
      ),
    })
    .index("by_application", ["applicationId"])
    .index("by_partner", ["partnerUserId"]),

    campusReferralVisits: defineTable({
      createdAt: v.number(),
      ipHash: v.optional(v.string()),
      partnerCode: v.string(),
      partnerUserId: v.id("users"),
      userAgent: v.optional(v.string()),
    })
    .index("by_code", ["partnerCode"])
    .index("by_partner", ["partnerUserId"]),

    campusSchoolIntroductions: defineTable({
      city: v.string(),
      contactEmailOrPhone: v.optional(v.string()),
      contactName: v.optional(v.string()),
      contactRole: v.optional(v.string()),
      country: v.string(),
      createdAt: v.number(),
      notes: v.optional(v.string()),
      partnerUserId: v.id("users"),
      relationship: v.string(),
      schoolName: v.string(),
      status: v.union(
        v.literal("submitted"),
        v.literal("reviewed"),
        v.literal("archived")
      ),
      website: v.optional(v.string()),
    })
    .index("by_partner", ["partnerUserId"]),

    challengeScores: defineTable({
      challengeId: v.id("schoolChallenges"),
      createdAt: v.number(),
      points: v.number(),
      schoolId: v.id("schoolProfiles"),
      sourceId: v.string(),
      sourceType: v.string(),
      studentUserId: v.id("users"),
    })
    .index("by_challenge", ["challengeId"])
    .index("by_challenge_school", ["challengeId", "schoolId"])
    .index("by_source", ["sourceType", "sourceId"]),

    classAssignments: defineTable({
      classId: v.id("classes"),
      createdAt: v.number(),
      subject: v.string(),
      teacherId: v.id("teachers"),
    })
    .index("by_class", ["classId"])
    .index("by_teacher", ["teacherId"]),

    classes: defineTable({
      academicYearId: v.id("academicYears"),
      createdAt: v.number(),
      grade: v.string(),
      name: v.string(),
      schoolId: v.id("schoolProfiles"),
    })
    .index("by_school", ["schoolId"])
    .index("by_year", ["academicYearId"]),

    competitionParticipants: defineTable({
      accuracy: v.optional(v.number()),
      answers: v.optional(v.array(v.number())),
      competitionId: v.id("competitions"),
      completedAt: v.optional(v.number()),
      joinedAt: v.number(),
      rank: v.optional(v.number()),
      score: v.optional(v.number()),
      startedAt: v.optional(v.number()),
      status: v.union(
        v.literal("joined"),
        v.literal("in_progress"),
        v.literal("completed")
      ),
      timeTakenMs: v.optional(v.number()),
      totalQuestions: v.optional(v.number()),
      userId: v.id("users"),
      xpEarned: v.optional(v.number()),
    })
    .index("by_competition", ["competitionId"])
    .index("by_user", ["userId"]),

    competitions: defineTable({
      category: v.string(),
      createdAt: v.number(),
      createdBy: v.id("users"),
      description: v.string(),
      difficulty: v.union(
        v.literal("Easy"),
        v.literal("Medium"),
        v.literal("Hard")
      ),
      durationMin: v.number(),
      endAt: v.number(),
      participantLimit: v.number(),
      questions: v.array(v.object({
        correctIndex: v.number(),
        explanation: v.optional(v.string()),
        options: v.array(v.string()),
        question: v.string()
      })),
      startAt: v.number(),
      status: v.union(
        v.literal("draft"),
        v.literal("upcoming"),
        v.literal("live"),
        v.literal("completed"),
        v.literal("cancelled")
      ),
      subject: v.string(),
      title: v.string(),
      xpReward: v.number(),
    })
    .index("by_start", ["startAt"])
    .index("by_status", ["status"]),

    foundingApplications: defineTable({
      adminFullName: v.string(),
      adminPosition: v.string(),
      agreedToTerms: v.boolean(),
      city: v.string(),
      consentToContact: v.boolean(),
      country: v.string(),
      createdAt: v.number(),
      curriculum: v.optional(v.string()),
      description: v.optional(v.string()),
      educationLevels: v.optional(v.array(v.string())),
      foundingPartnerInterest: v.optional(v.boolean()),
      institutionAddress: v.optional(v.string()),
      institutionType: v.string(),
      institutionalChallenge: v.optional(v.string()),
      logoUrl: v.optional(v.string()),
      officialEmail: v.string(),
      phone: v.optional(v.string()),
      preferredSlug: v.optional(v.string()),
      reasonForJoining: v.optional(v.string()),
      referralCode: v.optional(v.string()),
      reviewNotes: v.optional(v.string()),
      schoolContactEmail: v.optional(v.string()),
      schoolGoals: v.optional(v.string()),
      schoolName: v.string(),
      schoolProfileId: v.optional(v.id("schoolProfiles")),
      staffRoleCategories: v.optional(v.array(v.string())),
      status: v.union(
        v.literal("draft"),
        v.literal("submitted"),
        v.literal("payment_pending"),
        v.literal("payment_under_review"),
        v.literal("under_review"),
        v.literal("additional_info_required"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("suspended")
      ),
      studentCount: v.optional(v.number()),
      teacherCount: v.optional(v.number()),
      totalStaffCount: v.optional(v.number()),
      updatedAt: v.number(),
      userId: v.id("users"),
      website: v.optional(v.string()),
    })
    .index("by_email", ["officialEmail"])
    .index("by_status", ["status"])
    .index("by_user", ["userId"]),

    foundingPayments: defineTable({
      amount: v.number(),
      applicationId: v.id("foundingApplications"),
      createdAt: v.number(),
      note: v.optional(v.string()),
      paymentDate: v.number(),
      paymentMethod: v.union(
        v.literal("jazzcash"),
        v.literal("easypaisa"),
        v.literal("bank_transfer"),
        v.literal("raast")
      ),
      receiptStorageId: v.optional(v.id("_storage")),
      receiptUrl: v.optional(v.string()),
      reviewNotes: v.optional(v.string()),
      reviewedAt: v.optional(v.number()),
      reviewedBy: v.optional(v.id("users")),
      senderAccount: v.optional(v.string()),
      senderName: v.string(),
      status: v.union(
        v.literal("submitted"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("refunded")
      ),
      transactionId: v.string(),
      userId: v.id("users"),
    })
    .index("by_application", ["applicationId"])
    .index("by_transaction", ["transactionId"])
    .index("by_user", ["userId"]),

    joiningCodes: defineTable({
      classId: v.optional(v.id("classes")),
      code: v.string(),
      createdAt: v.number(),
      createdBy: v.id("users"),
      expiresAt: v.number(),
      maxUses: v.optional(v.number()),
      revokedAt: v.optional(v.number()),
      role: v.union(
        v.literal("student"),
        v.literal("teacher")
      ),
      schoolId: v.id("schoolProfiles"),
      scope: v.union(
        v.literal("school"),
        v.literal("class")
      ),
      useCount: v.number(),
    })
    .index("by_code", ["code"])
    .index("by_school", ["schoolId"]),

    lessons: defineTable({
      academicYearId: v.id("academicYears"),
      chapter: v.string(),
      classId: v.id("classes"),
      completedAt: v.optional(v.number()),
      createdAt: v.number(),
      missedReason: v.optional(v.string()),
      notes: v.optional(v.string()),
      quizId: v.optional(v.id("teacherQuizzes")),
      rescheduledFrom: v.optional(v.number()),
      scheduledAt: v.number(),
      schoolId: v.id("schoolProfiles"),
      status: v.union(
        v.literal("scheduled"),
        v.literal("completed"),
        v.literal("rescheduled"),
        v.literal("cancelled")
      ),
      subject: v.string(),
      teacherId: v.optional(v.id("teachers")),
      topic: v.string(),
    })
    .index("by_class", ["classId"])
    .index("by_date", ["scheduledAt"])
    .index("by_school", ["schoolId"])
    .index("by_teacher", ["teacherId"]),

    notifications: defineTable({
      createdAt: v.number(),
      kind: v.string(),
      link: v.optional(v.string()),
      message: v.string(),
      readAt: v.optional(v.number()),
      ref: v.optional(v.string()),
      title: v.string(),
      userId: v.id("users"),
    })
    .index("by_user", ["userId"]),

    purchases: defineTable({
      amount: v.number(),
      currency: v.string(),
      productName: v.string(),
      productSlug: v.string(),
      provider: v.string(),
      status: v.union(
        v.literal("demo"),
        v.literal("pending"),
        v.literal("paid")
      ),
      userId: v.string(),
    })
    .index("by_user", ["userId"]),

    quizAttempts: defineTable({
      accuracy: v.optional(v.number()),
      answers: v.array(v.string()),
      completedAt: v.optional(v.number()),
      quizId: v.id("teacherQuizzes"),
      score: v.optional(v.number()),
      startedAt: v.number(),
      status: v.union(
        v.literal("in_progress"),
        v.literal("completed")
      ),
      studentUserId: v.id("users"),
      total: v.optional(v.number()),
      xpBreakdown: v.optional(v.object({
        completion: v.number(),
        highScore: v.number(),
        perfect: v.number()
      })),
      xpEarned: v.optional(v.number()),
    })
    .index("by_quiz", ["quizId"])
    .index("by_student", ["studentUserId"])
    .index("by_student_quiz", ["studentUserId", "quizId"]),

    recoveryPlans: defineTable({
      actions: v.array(v.object({
        action: v.string(),
        detail: v.string()
      })),
      approvedAt: v.optional(v.number()),
      classId: v.id("classes"),
      delayDays: v.number(),
      reason: v.string(),
      schoolId: v.id("schoolProfiles"),
      status: v.union(
        v.literal("proposed"),
        v.literal("approved"),
        v.literal("dismissed")
      ),
      subject: v.string(),
      suggestedAt: v.number(),
    })
    .index("by_class", ["classId"])
    .index("by_school", ["schoolId"]),

    referralEvents: defineTable({
      affiliateUserId: v.string(),
      commissionCents: v.optional(v.number()),
      customerKind: v.optional(v.union(
        v.literal("student"),
        v.literal("school")
      )),
      kind: v.union(
        v.literal("click"),
        v.literal("signup"),
        v.literal("conversion")
      ),
      refCode: v.string(),
      revenueCents: v.optional(v.number()),
      status: v.optional(v.union(
        v.literal("pending"),
        v.literal("paid")
      )),
    })
    .index("by_affiliate", ["affiliateUserId"]),

    schemeUploads: defineTable({
      kind: v.union(
        v.literal("scheme-of-study"),
        v.literal("syllabus"),
        v.literal("academic-calendar"),
        v.literal("exam-schedule"),
        v.literal("other")
      ),
      mimeType: v.string(),
      name: v.string(),
      schoolId: v.id("schoolProfiles"),
      sizeBytes: v.number(),
      storageId: v.id("_storage"),
      uploadedAt: v.number(),
    })
    .index("by_school", ["schoolId"]),

    schoolAchievements: defineTable({
      description: v.optional(v.string()),
      earnedAt: v.number(),
      key: v.string(),
      label: v.string(),
      schoolId: v.id("schoolProfiles"),
    })
    .index("by_school", ["schoolId"])
    .index("by_school_key", ["schoolId", "key"]),

    schoolAuditLog: defineTable({
      action: v.string(),
      actorUserId: v.id("users"),
      createdAt: v.number(),
      details: v.optional(v.string()),
      targetSchoolId: v.optional(v.id("schoolProfiles")),
    })
    .index("by_actor", ["actorUserId"])
    .index("by_target", ["targetSchoolId"]),

    schoolChallenges: defineTable({
      acceptedBy: v.optional(v.id("users")),
      challengerParticipantCount: v.number(),
      challengerSchoolId: v.id("schoolProfiles"),
      challengerScore: v.number(),
      completedAt: v.optional(v.number()),
      createdAt: v.number(),
      createdBy: v.id("users"),
      description: v.optional(v.string()),
      eligibleGrades: v.optional(v.array(v.string())),
      eligibleSubjects: v.optional(v.array(v.string())),
      endAt: v.number(),
      opponentParticipantCount: v.number(),
      opponentSchoolId: v.id("schoolProfiles"),
      opponentScore: v.number(),
      participationLimit: v.optional(v.number()),
      result: v.optional(v.union(
        v.literal("challenger_won"),
        v.literal("opponent_won"),
        v.literal("draw")
      )),
      scoringMode: v.union(
        v.literal("verified_xp")
      ),
      startAt: v.number(),
      status: v.union(
        v.literal("draft"),
        v.literal("sent"),
        v.literal("accepted"),
        v.literal("declined"),
        v.literal("scheduled"),
        v.literal("active"),
        v.literal("completed"),
        v.literal("cancelled")
      ),
      title: v.string(),
      updatedAt: v.number(),
      visibility: v.union(
        v.literal("public"),
        v.literal("private")
      ),
    })
    .index("by_challenger", ["challengerSchoolId"])
    .index("by_opponent", ["opponentSchoolId"])
    .index("by_start", ["startAt"])
    .index("by_status", ["status"]),

    schoolMemberships: defineTable({
      classId: v.optional(v.id("classes")),
      joinedAt: v.number(),
      role: v.union(
        v.literal("student"),
        v.literal("teacher"),
        v.literal("admin")
      ),
      schoolId: v.id("schoolProfiles"),
      status: v.union(
        v.literal("active"),
        v.literal("removed")
      ),
      userId: v.id("users"),
    })
    .index("by_school", ["schoolId"])
    .index("by_school_user", ["schoolId", "userId"])
    .index("by_user", ["userId"]),

    schoolNetworkProfile: defineTable({
      challengesCompleted: v.number(),
      challengesWon: v.number(),
      createdAt: v.number(),
      description: v.optional(v.string()),
      logoUrl: v.optional(v.string()),
      memberSince: v.number(),
      participatingStudents: v.number(),
      referralCode: v.string(),
      schoolId: v.id("schoolProfiles"),
      showActiveChallenges: v.boolean(),
      totalChallengePoints: v.number(),
      updatedAt: v.number(),
      website: v.optional(v.string()),
    })
    .index("by_referral", ["referralCode"])
    .index("by_school", ["schoolId"]),

    schoolNotificationDelivery: defineTable({
      attempts: v.number(),
      createdAt: v.number(),
      eventType: v.string(),
      idempotencyKey: v.string(),
      lastError: v.optional(v.string()),
      providerMessageId: v.optional(v.string()),
      recipientEmail: v.string(),
      sentAt: v.optional(v.number()),
      status: v.union(
        v.literal("pending"),
        v.literal("sent"),
        v.literal("failed")
      ),
    })
    .index("by_idempotency", ["idempotencyKey"])
    .index("by_recipient", ["recipientEmail"]),

    schoolProfiles: defineTable({
      adminUserId: v.optional(v.id("users")),
      board: v.optional(v.string()),
      city: v.optional(v.string()),
      country: v.string(),
      createdAt: v.number(),
      name: v.string(),
      profileApprovalReason: v.optional(v.string()),
      profileApprovalStatus: v.optional(v.union(
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("suspended")
      )),
      profileApprovedAt: v.optional(v.number()),
      publicBlurb: v.optional(v.string()),
      publicProfile: v.boolean(),
      slug: v.string(),
      type: v.optional(v.string()),
    })
    .index("by_admin", ["adminUserId"])
    .index("by_slug", ["slug"]),

    schoolReferralEvents: defineTable({
      applicantEmail: v.optional(v.string()),
      createdAt: v.number(),
      kind: v.union(
        v.literal("visit"),
        v.literal("application"),
        v.literal("qualified")
      ),
      referralCode: v.string(),
      referredSchoolId: v.optional(v.id("schoolProfiles")),
    })
    .index("by_referral", ["referralCode"])
    .index("by_school", ["referredSchoolId"]),

    schoolSeasonPoints: defineTable({
      breakdown: v.optional(v.object({
        consistency: v.number(),
        improvement: v.number(),
        participation: v.number(),
        pulse: v.number()
      })),
      points: v.number(),
      schoolId: v.id("schoolProfiles"),
      seasonId: v.id("seasons"),
      updatedAt: v.number(),
    })
    .index("by_school", ["schoolId"])
    .index("by_season", ["seasonId"]),

    schoolWaitlist: defineTable({
      city: v.string(),
      contactEmail: v.string(),
      contactName: v.string(),
      contactPhone: v.optional(v.string()),
      contactRole: v.string(),
      country: v.string(),
      createdAt: v.number(),
      helpWith: v.string(),
      internalNotes: v.optional(v.string()),
      message: v.optional(v.string()),
      numberOfStudents: v.number(),
      referenceId: v.string(),
      schoolName: v.string(),
      schoolType: v.string(),
      status: v.union(
        v.literal("pending"),
        v.literal("under_review"),
        v.literal("contacted"),
        v.literal("approved"),
        v.literal("pilot"),
        v.literal("rejected")
      ),
      statusHistory: v.array(v.object({
        changedAt: v.number(),
        note: v.optional(v.string()),
        status: v.string()
      })),
      updatedAt: v.number(),
      website: v.optional(v.string()),
    })
    .index("by_email", ["contactEmail"])
    .index("by_reference", ["referenceId"])
    .index("by_status", ["status"]),

    seasons: defineTable({
      code: v.string(),
      createdAt: v.number(),
      endDate: v.number(),
      name: v.string(),
      startDate: v.number(),
      status: v.union(
        v.literal("upcoming"),
        v.literal("active"),
        v.literal("ended")
      ),
    })
    .index("by_status", ["status"]),

    // Persistent student study groups. All membership is server-authoritative.
    studyGroups: defineTable({
      createdAt: v.number(),
      createdBy: v.id("users"),
      isPublic: v.boolean(),
      name: v.string(),
      subject: v.string(),
    })
      .index("by_public_created", ["isPublic", "createdAt"])
      .index("by_creator", ["createdBy"]),

    studyGroupMembers: defineTable({
      groupId: v.id("studyGroups"),
      joinedAt: v.number(),
      role: v.union(v.literal("owner"), v.literal("member")),
      userId: v.id("users"),
    })
      .index("by_group", ["groupId"])
      .index("by_user", ["userId"])
      .index("by_group_user", ["groupId", "userId"]),

    studyGroupMessages: defineTable({
      content: v.string(),
      createdAt: v.number(),
      groupId: v.id("studyGroups"),
      userId: v.id("users"),
    })
      .index("by_group_created", ["groupId", "createdAt"]),

    systemConfig: defineTable({
      createdAt: v.number(),
      key: v.string(),
      value: v.any(),
    })
    .index("by_key", ["key"]),

    teacherQuizzes: defineTable({
      classId: v.id("classes"),
      createdAt: v.number(),
      createdBy: v.id("users"),
      description: v.optional(v.string()),
      lessonId: v.optional(v.id("lessons")),
      questions: v.array(v.object({
        correctIndex: v.optional(v.number()),
        correctText: v.optional(v.string()),
        difficulty: v.union(
          v.literal("Easy"),
          v.literal("Medium"),
          v.literal("Hard")
        ),
        explanation: v.optional(v.string()),
        options: v.array(v.string()),
        question: v.string(),
        type: v.union(
          v.literal("mcq"),
          v.literal("truefalse"),
          v.literal("short")
        )
      })),
      schoolId: v.id("schoolProfiles"),
      showExplanations: v.boolean(),
      status: v.union(
        v.literal("draft"),
        v.literal("published"),
        v.literal("closed")
      ),
      subject: v.string(),
      timeLimitMin: v.number(),
      title: v.string(),
      xpCompletion: v.number(),
      xpHighScore: v.number(),
      xpPerfect: v.number(),
    })
    .index("by_class", ["classId"])
    .index("by_school", ["schoolId"]),

    teachers: defineTable({
      createdAt: v.number(),
      email: v.optional(v.string()),
      name: v.string(),
      schoolId: v.id("schoolProfiles"),
      subjects: v.array(v.string()),
      userId: v.optional(v.id("users")),
    })
    .index("by_school", ["schoolId"])
    .index("by_user", ["userId"]),

    tutorApplications: defineTable({
      bio: v.optional(v.string()),
      desiredRateCents: v.number(),
      name: v.string(),
      status: v.union(
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected")
      ),
      subjects: v.array(v.string()),
      tutorId: v.optional(v.string()),
      userId: v.string(),
    })
    .index("by_user", ["userId"]),

    tutorBookings: defineTable({
      durationMin: v.number(),
      notes: v.optional(v.string()),
      paid: v.optional(v.boolean()),
      priceCents: v.number(),
      scheduledAt: v.number(),
      status: v.union(
        v.literal("requested"),
        v.literal("confirmed"),
        v.literal("completed"),
        v.literal("cancelled")
      ),
      studentUserId: v.string(),
      subject: v.string(),
      tutorId: v.string(),
      tutorName: v.string(),
    })
    .index("by_student", ["studentUserId"])
    .index("by_tutor", ["tutorId"]),

    tutorReports: defineTable({
      details: v.optional(v.string()),
      reason: v.string(),
      reporterUserId: v.string(),
      tutorId: v.string(),
    })
    .index("by_tutor", ["tutorId"]),

    waitlist: defineTable({
      adminReviewNote: v.optional(v.string()),
      adminReviewedAt: v.optional(v.number()),
      adminReviewedBy: v.optional(v.id("users")),
      ageRange: v.optional(v.string()),
      biggestChallenge: v.optional(v.string()),
      childEducationLevel: v.optional(v.string()),
      city: v.optional(v.string()),
      classOrYear: v.optional(v.string()),
      consentPolicyVersion: v.optional(v.string()),
      counsellingArea: v.optional(v.string()),
      countryCode: v.optional(v.string()),
      createdAt: v.number(),
      educationLevel: v.optional(v.string()),
      educationLevelsTaught: v.optional(v.array(v.string())),
      email: v.string(),
      firstName: v.optional(v.string()),
      foundingPartnerStatus: v.optional(v.union(
        v.literal("none"),
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected")
      )),
      foundingSchoolInterest: v.optional(v.string()),
      institutionName: v.optional(v.string()),
      institutionRole: v.optional(v.string()),
      institutionType: v.optional(v.string()),
      institutionWebsite: v.optional(v.string()),
      marketingConsent: v.optional(v.boolean()),
      marketingConsentAt: v.optional(v.number()),
      otpAttempts: v.optional(v.number()),
      otpCode: v.optional(v.string()),
      otpExpiry: v.optional(v.number()),
      otpSentAt: v.optional(v.number()),
      partnershipInterest: v.optional(v.string()),
      primaryGoal: v.optional(v.string()),
      referralSource: v.optional(v.string()),
      role: v.optional(v.union(
        v.literal("student"),
        v.literal("parent"),
        v.literal("teacher"),
        v.literal("school_admin"),
        v.literal("counsellor"),
        v.literal("other")
      )),
      source: v.optional(v.string()),
      studentCountRange: v.optional(v.string()),
      studyInterests: v.optional(v.array(v.string())),
      subjectsTaught: v.optional(v.array(v.string())),
      targetCountries: v.optional(v.array(v.string())),
      unsubscribeToken: v.optional(v.string()),
      updatedAt: v.optional(v.number()),
      userId: v.optional(v.id("users")),
      verificationStatus: v.optional(v.union(
        v.literal("pending"),
        v.literal("verified"),
        v.literal("failed")
      )),
      verified: v.optional(v.boolean()),
      verifiedAt: v.optional(v.number()),
      welcomeEmailMessageId: v.optional(v.string()),
      welcomeEmailSentAt: v.optional(v.number()),
      welcomeEmailStatus: v.optional(v.union(
        v.literal("pending"),
        v.literal("sent"),
        v.literal("failed")
      )),
    })
    .index("by_email", ["email"])
    .index("by_role", ["role"])
    .index("by_verified", ["verified"]),

    xpTransactions: defineTable({
      amount: v.number(),
      createdAt: v.number(),
      reason: v.string(),
      sourceId: v.optional(v.string()),
      sourceType: v.string(),
      userId: v.id("users"),
    })
    .index("by_source", ["sourceType", "sourceId"])
    .index("by_user", ["userId"]),

    zorbiLeads: defineTable({
      city: v.string(),
      consentToContact: v.boolean(),
      country: v.string(),
      createdAt: v.number(),
      email: v.string(),
      message: v.optional(v.string()),
      name: v.string(),
      role: v.string(),
      schoolName: v.string(),
      status: v.union(
        v.literal("new"),
        v.literal("reviewed"),
        v.literal("contacted"),
        v.literal("converted")
      ),
    })
    .index("by_email", ["email"])
    .index("by_status", ["status"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
