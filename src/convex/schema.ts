import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed
export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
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
      userId: v.string(), // convex user id of the affiliate
      code: v.string(), // unique referral code, e.g. "ABC123"
      status: v.union(v.literal("active"), v.literal("disabled")),
    })
      .index("by_user", ["userId"])
      .index("by_code", ["code"]),

    // Server-verified referral activity: link clicks, attributed signups
    // and conversions. Commission values are computed on the server from
    // real purchases — never from client input.
    referralEvents: defineTable({
      affiliateUserId: v.string(), // the affiliate who owns this event
      kind: v.union(
        v.literal("click"), // a referral link was opened
        v.literal("signup"), // a new account was attributed to this affiliate
        v.literal("conversion"), // an attributed account made a qualifying purchase
      ),
      refCode: v.string(), // code used when the event happened
      revenueCents: v.optional(v.number()), // conversion: purchase amount in cents
      commissionCents: v.optional(v.number()), // conversion: 30% of revenueCents
      status: v.optional(v.union(v.literal("pending"), v.literal("paid"))), // conversion lifecycle
      customerKind: v.optional(v.union(v.literal("student"), v.literal("school"))),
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
  },
  {
    schemaValidation: false,
  },
);

export default schema;
