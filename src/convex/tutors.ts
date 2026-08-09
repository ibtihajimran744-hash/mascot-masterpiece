import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { getTutor } from "../lib/tutors";

/**
 * Human tutoring marketplace.
 *
 * The public tutor directory lives in src/lib/tutors.ts. This module holds
 * the private, per-user state: bookings, reports and tutor applications.
 *
 * Safety: prices are derived server-side from the tutor's own rate, sessions
 * must be in the future, and bookings/reports belong to the signed-in user.
 */

/**
 * Zorbi is pre-launch: the human tutoring marketplace is not accepting
 * bookings or payments yet. Flip this to true when the marketplace
 * launches (and re-enable the UI on the pricing, tutor profile and
 * dashboard pages).
 */
const TUTOR_MARKETPLACE_LIVE = false;

/** Bookings made by the signed-in student, newest first. */
export const listMyBookings = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    return await ctx.db
      .query("tutorBookings")
      .withIndex("by_student", (q) => q.eq("studentUserId", userId))
      .order("desc")
      .collect();
  },
});

/** Request a tutoring session with a marketplace tutor. */
export const requestBooking = mutation({
  args: {
    tutorId: v.string(),
    subject: v.string(),
    scheduledAt: v.number(),
    durationMin: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in to book a tutoring session.");
    }
    if (!TUTOR_MARKETPLACE_LIVE) {
      throw new Error(
        "Human tutoring is coming to Zorbi — bookings open at launch. Join the waitlist and we'll let you know when it's live.",
      );
    }
    const tutor = getTutor(args.tutorId);
    if (!tutor) {
      throw new Error("That tutor could not be found.");
    }

    const subject = args.subject.trim();
    if (!subject) {
      throw new Error("Please choose a subject for the session.");
    }
    if (!tutor.subjects.includes(subject)) {
      throw new Error("Please choose one of the tutor's subjects.");
    }

    const durationMin = Math.min(Math.max(Math.round(args.durationMin), 30), 240);
    if (durationMin % 30 !== 0) {
      throw new Error("Sessions are booked in 30-minute blocks.");
    }

    if (!Number.isFinite(args.scheduledAt) || args.scheduledAt < Date.now()) {
      throw new Error("Please pick a date and time in the future.");
    }

    // Price is derived server-side from the tutor's own hourly rate.
    const priceCents = Math.round((tutor.hourlyRate * durationMin) / 60) * 100;

    return await ctx.db.insert("tutorBookings", {
      studentUserId: userId,
      tutorId: tutor.id,
      tutorName: tutor.name,
      subject,
      scheduledAt: args.scheduledAt,
      durationMin,
      priceCents,
      status: "requested",
      notes: args.notes?.trim() || undefined,
    });
  },
});

/** Cancel one of the signed-in user's own bookings. */
export const cancelBooking = mutation({
  args: { bookingId: v.id("tutorBookings") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in.");
    }
    const booking = await ctx.db.get(args.bookingId);
    if (!booking || booking.studentUserId !== userId) {
      throw new Error("That booking could not be found.");
    }
    if (booking.status === "completed" || booking.status === "cancelled") {
      throw new Error("That booking can no longer be cancelled.");
    }
    await ctx.db.patch(args.bookingId, { status: "cancelled" });
  },
});

/** Report a problem with a tutor or a session. Reviewed by the Zorbi team. */
export const reportTutor = mutation({
  args: {
    tutorId: v.string(),
    reason: v.string(),
    details: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in to report an issue.");
    }
    if (!getTutor(args.tutorId)) {
      throw new Error("That tutor could not be found.");
    }
    const reason = args.reason.trim();
    if (!reason) {
      throw new Error("Please choose a reason for the report.");
    }
    await ctx.db.insert("tutorReports", {
      tutorId: args.tutorId,
      reporterUserId: userId,
      reason,
      details: args.details?.trim() || undefined,
    });
  },
});

/**
 * Apply to become a tutor. Applications are reviewed before a profile is
 * published — tutors are independent educators, not Zorbi employees.
 */
export const applyToBeTutor = mutation({
  args: {
    name: v.string(),
    subjects: v.array(v.string()),
    desiredRateCents: v.number(),
    bio: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in to apply as a tutor.");
    }

    const name = args.name.trim();
    if (!name) {
      throw new Error("Please tell us your name.");
    }

    const subjects = [...new Set(args.subjects.map((s) => s.trim()).filter(Boolean))];
    if (subjects.length === 0) {
      throw new Error("Please choose at least one subject.");
    }
    if (subjects.length > 6) {
      throw new Error("Please choose up to six subjects.");
    }

    const desiredRateCents = Math.round(args.desiredRateCents);
    if (!Number.isFinite(desiredRateCents) || desiredRateCents < 500) {
      throw new Error("Please set a rate of at least $5 per hour.");
    }

    const existing = await ctx.db
      .query("tutorApplications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (existing?.status === "pending") {
      throw new Error("You already have an application under review.");
    }

    return await ctx.db.insert("tutorApplications", {
      userId,
      name,
      subjects,
      desiredRateCents: Math.min(desiredRateCents, 50000),
      bio: args.bio?.trim() || undefined,
      status: "pending",
    });
  },
});

/**
 * The signed-in user's tutor workspace: their application plus, once a
 * public profile is linked, every booking made against that profile.
 * Returns null when the user is signed out.
 */
export const myTutorWorkspace = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    const application = await ctx.db
      .query("tutorApplications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    let bookings: Awaited<ReturnType<typeof collectBookings>> = [];
    if (application?.tutorId) {
      bookings = await collectBookings(ctx, application.tutorId);
    }
    return { application, bookings };
  },
});

/**
 * Link the signed-in tutor's application to a public marketplace profile.
 *
 * In production the Zorbi team does this when an application is approved.
 * The workspace exposes it directly as a demo preview (like the demo
 * payment seam) so the full tutor flow can be exercised end-to-end.
 */
export const linkTutorProfile = mutation({
  args: { tutorId: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in to use the tutor workspace.");
    }
    const application = await ctx.db
      .query("tutorApplications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!application) {
      throw new Error("Apply to become a tutor before linking a profile.");
    }
    if (application.status === "rejected") {
      throw new Error("Your application was not approved.");
    }
    if (!getTutor(args.tutorId)) {
      throw new Error("That tutor profile could not be found.");
    }
    await ctx.db.patch(application._id, { tutorId: args.tutorId });
  },
});

async function collectBookings(ctx: Pick<QueryCtx, "db">, tutorId: string) {
  return await ctx.db
    .query("tutorBookings")
    .withIndex("by_tutor", (q) => q.eq("tutorId", tutorId))
    .order("desc")
    .collect();
}

/** The booking must belong to the signed-in tutor's linked profile. */
async function assertTutorOwnsBooking(
  ctx: MutationCtx,
  userId: string,
  bookingId: Id<"tutorBookings">,
) {
  const application = await ctx.db
    .query("tutorApplications")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();
  const booking = await ctx.db.get(bookingId);
  if (!booking) {
    throw new Error("That booking could not be found.");
  }
  if (!application?.tutorId || application.tutorId !== booking.tutorId) {
    throw new Error("This session isn't linked to your tutor profile.");
  }
  return booking;
}

/** Tutor-side: accept a requested session. */
export const confirmBooking = mutation({
  args: { bookingId: v.id("tutorBookings") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in.");
    }
    const booking = await assertTutorOwnsBooking(ctx, userId, args.bookingId);
    if (booking.status !== "requested") {
      throw new Error("Only requested sessions can be confirmed.");
    }
    await ctx.db.patch(args.bookingId, { status: "confirmed" });
  },
});

/** Tutor-side: turn down a requested session. */
export const declineBooking = mutation({
  args: { bookingId: v.id("tutorBookings") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in.");
    }
    const booking = await assertTutorOwnsBooking(ctx, userId, args.bookingId);
    if (booking.status !== "requested") {
      throw new Error("Only requested sessions can be declined.");
    }
    await ctx.db.patch(args.bookingId, { status: "cancelled" });
  },
});

/** Tutor-side: mark a confirmed session as completed. */
export const completeBooking = mutation({
  args: { bookingId: v.id("tutorBookings") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in.");
    }
    const booking = await assertTutorOwnsBooking(ctx, userId, args.bookingId);
    if (booking.status !== "confirmed") {
      throw new Error("Only confirmed sessions can be marked completed.");
    }
    await ctx.db.patch(args.bookingId, { status: "completed" });
  },
});

/**
 * Student-side: pay for a confirmed session.
 *
 * PAYMENT GATEWAY SEAM — today this marks the booking paid immediately in
 * demo mode, exactly like product checkout. When a real gateway is wired
 * up (see src/convex/payments.ts), its webhook should set `paid` on the
 * booking instead of calling this directly.
 */
export const payForBooking = mutation({
  args: { bookingId: v.id("tutorBookings") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in to pay for this session.");
    }
    if (!TUTOR_MARKETPLACE_LIVE) {
      throw new Error(
        "Payments open when Zorbi launches — tutoring isn't bookable or payable yet. Join the waitlist and we'll let you know when it's live.",
      );
    }
    const booking = await ctx.db.get(args.bookingId);
    if (!booking || booking.studentUserId !== userId) {
      throw new Error("That booking could not be found.");
    }
    if (booking.status !== "confirmed") {
      throw new Error("This session isn't ready to pay for yet — wait for your tutor to confirm.");
    }
    if (booking.paid) {
      throw new Error("This session is already paid.");
    }
    await ctx.db.patch(args.bookingId, { paid: true });
  },
});
