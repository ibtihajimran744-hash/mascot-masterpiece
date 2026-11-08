/**
 * Zorbi waitlist -> Founding Partner invitation email automation.
 *
 * Flow:
 *  1. A verified waitlist record has foundingPlanOptIn === true.
 *  2. An admin queues the invitation, which schedules the branded email.
 *  3. The email contains a secure opaque token linking back to the waitlist
 *     record and the user's existing information.
 *  4. The recipient opens /founder-invite?token=<token>.
 *  5. Frontend verifies the token with the backend, reads the existing
 *     waitlist record info, and shows "Become a Founding Partner".
 *  6. Clicking that button registers them in the founding-school application
 *     flow (no re-entry of info that already exists on the waitlist record).
 *
 * Idempotency: tokens are unique per waitlist record. Acceptance is idempotent
 *   via the founding-school application upsert.
 */

import { v } from "convex/values";
import { action, mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { api, internal } from "./_generated/api";
import { requirePlatformAdmin } from "./lib/auth";

const TOKEN_BYTES = 18;
const TOKEN_PREFIX = "fp_";

function generateToken(): string {
  const bytes = new Uint8Array(TOKEN_BYTES);
  crypto.getRandomValues(bytes);
  return TOKEN_PREFIX + Array.from(bytes, (b) =>
    b.toString(36).padStart(2, "0"),
  ).join("");
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function invitationHtml(
  firstName: string,
  schoolName: string | null,
  role: string | null,
  token: string,
): string {
  const name = firstName && firstName.trim().length > 0 ? firstName.trim() : "there";
  const schoolLine =
    schoolName && schoolName.trim().length > 0
      ? `We noticed you represent <strong>${escapeHtml(schoolName.trim())}</strong>.`
      : "We'd love to tell you more about what Zorbi can do for institutions like yours.";

  const inviteUrl = `https://zorbi.site/founder-invite?token=${token}`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:600px;margin:0 auto;padding:32px 24px;">
<div style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;padding:40px 36px;">
<img src="https://zorbi.site/logo.svg" alt="Zorbi" width="48" height="48" style="margin-bottom:20px;border-radius:10px;"/>
<h1 style="margin:0 0 16px;font-size:24px;color:#0f172a;">You're invited to explore the Zorbi Founding Plan</h1>
<p style="margin:0 0 14px;font-size:15px;color:#334155;">Hi ${escapeHtml(name)},</p>
<p style="margin:0 0 14px;font-size:15px;color:#334155;">${schoolLine}</p>
<p style="margin:0 0 14px;font-size:15px;color:#334155;">As someone who expressed interest in the Zorbi Founding Plan, we wanted to share what's available now and what's coming in November 2026.</p>
<p style="margin:0 0 24px;font-size:15px;color:#334155;">If you'd like to reserve a founding position for your institution, confirm your interest below.</p>
<a href="${inviteUrl}" style="display:inline-block;padding:12px 28px;background:#6c3aef;color:#fff;font-size:15px;font-weight:600;border-radius:8px;text-decoration:none;">Become a Founding Partner</a>
<p style="margin:32px 0 0;font-size:13px;color:#94a3b8;">This invitation was sent because you asked to hear more about the Zorbi Founding Plan when you joined the waitlist.</p>
<p style="margin:4px 0 0;font-size:13px;color:#94a3b8;">The Zorbi Team</p>
</div>
<p style="margin:20px 0 0;font-size:11px;color:#94a3b8;text-align:center;">You received this email because you opted in to Founding Plan information while joining the Zorbi waitlist.<br/>
<a href="https://zorbi.site" style="color:#6c3aef;">zorbi.site</a> · <a href="mailto:support@zorbi.site" style="color:#6c3aef;">Support</a></p>
</div>
</body></html>`;
}

export const sendFoundingPartnerInvitation = action({
  args: { recordId: v.id("waitlist") },
  handler: async (ctx, args) => {
    const record = await ctx.runQuery(api.waitlist._internalGetRecord, {
      recordId: args.recordId,
    });
    if (!record || !record.verified) return;

    const shouldInvite =
      record.foundingPlanOptIn === true &&
      record.foundingPartnerStatus !== "invited" &&
      record.foundingPartnerStatus !== "joined";

    if (!shouldInvite) return;

    let token = record.foundingInviteToken;
    if (!token || token.length < 10) {
      token = generateToken();
      await ctx.runMutation(api.waitlist._internalUpdateRecord, {
        recordId: args.recordId,
        foundingInviteToken: token,
        foundingInvitedAt: Date.now(),
      });
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.error("[waitlist] RESEND_API_KEY missing — cannot send founding invitation.");
      await ctx.runMutation(api.waitlist._internalUpdateFoundingStatus, {
        recordId: args.recordId,
        status: "pending",
      });
      return;
    }

    const firstName = record.firstName || "there";
    const html = invitationHtml(
      firstName,
      record.institutionName ?? null,
      record.role ?? null,
      token,
    );
    const text = `Hi ${firstName},

You're invited to explore the Zorbi Founding Plan.

If you'd like to reserve a founding position for your institution, confirm your interest here:
https://zorbi.site/founder-invite?token=${token}

The Zorbi Team`;

    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Zorbi <welcome@mail.zorbi.site>",
          to: [record.email],
          subject: "You're invited to explore the Zorbi Founding Plan",
          preview_text: `We'd love to tell you more about the Zorbi Founding Plan, ${firstName?.trim() || "there"}.`,
          html,
          text,
          reply_to: "support@zorbi.site",
        }),
      });

      if (resp.ok) {
        const body = await resp.json().catch(() => ({}));
        await ctx.runMutation(api.waitlist._internalUpdateFoundingStatus, {
          recordId: args.recordId,
          status: "invited",
          token,
        });
        console.log(`[waitlist] Founding invitation sent to ${record.email}.`);
      } else {
        const errText = await resp.text().catch(() => "");
        console.error(
          `[waitlist] Founding invitation failed: HTTP ${resp.status}: ${errText.slice(0, 300)}`,
        );
        await ctx.runMutation(api.waitlist._internalUpdateFoundingStatus, {
          recordId: args.recordId,
          status: "pending",
        });
      }
    } catch (err) {
      console.error("[waitlist] Founding invitation exception:", err);
      await ctx.runMutation(api.waitlist._internalUpdateFoundingStatus, {
        recordId: args.recordId,
        status: "pending",
      });
    }
  },
});

export const adminQueueFoundingInvitation = mutation({
  args: { recordId: v.id("waitlist") },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);

    const record = await ctx.db.get(args.recordId);
    if (!record) throw new Error("Waitlist record not found.");
    if (!record.verified) throw new Error("Record is not verified.");
    if (record.foundingPlanOptIn !== true) {
      throw new Error("This record did not opt in to Founding Plan information.");
    }
    if (
      record.foundingPartnerStatus === "invited" ||
      record.foundingPartnerStatus === "joined"
    ) {
      return { ok: true, status: record.foundingPartnerStatus };
    }

    ctx.scheduler.runAfter(0, api.foundingPartnerEmail.sendFoundingPartnerInvitation, {
      recordId: args.recordId,
    });

    return { ok: true, status: "queued" };
  },
});

export const verifyFoundingInviteToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (args.token.length < 15) return null;

    const record = await ctx.db
      .query("waitlist")
      .withIndex("by_founding_invite_token", (q) => q.eq("foundingInviteToken", args.token))
      .first();

    if (!record || !record.verified) return null;
    if (record.foundingPartnerStatus === "joined") {
      return {
        alreadyJoined: true,
        email: record.email,
        name: record.firstName,
      };
    }

    return {
      ok: true,
      email: record.email,
      name: record.firstName,
      institutionName: record.institutionName,
      institutionWebsite: record.institutionWebsite,
      role: record.role,
      token: args.token,
      alreadyJoined: false,
    };
  },
});

export const acceptFoundingInvite = mutation({
  args: {
    token: v.string(),
    phone: v.optional(v.string()),
    preferredSlug: v.optional(v.string()),
    referralCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const token = args.token.trim();
    if (token.length < 15) throw new Error("Invalid invitation.");

    const record = await ctx.db
      .query("waitlist")
      .withIndex("by_founding_invite_token", (q) => q.eq("foundingInviteToken", token))
      .first();

    if (!record || !record.verified) {
      throw new Error("This invitation is no longer valid.");
    }

    if (record.foundingPartnerStatus === "joined") {
      if (!record.userId) {
        return { alreadyJoined: true, applicationId: null, status: "none" };
      }
      const userId: Id<"users"> = record.userId;
      const app = await ctx.db
        .query("foundingApplications")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      return {
        alreadyJoined: true,
        applicationId: app?._id ?? null,
        status: app?.status ?? "none",
      };
    }

    const now = Date.now();

    const userId: any =
      record.userId ??
      (await ctx.db.insert("users", {
        name: record.firstName ?? "",
        email: record.email,
        isAnonymous: true,
      }));

    const applicationId = await ctx.db.insert("foundingApplications", {
      userId,
      schoolName: record.institutionName?.trim() || "My Institution",
      institutionType: record.institutionType || "Other",
      country: record.countryCode || "PK",
      city: record.city?.trim() || "",
      website: record.institutionWebsite?.trim() || undefined,
      adminFullName: record.firstName?.trim() || "",
      adminPosition: record.institutionRole || "Other",
      officialEmail: record.email,
      phone: args.phone || undefined,
      studentCount: undefined,
      teacherCount: undefined,
      totalStaffCount: undefined,
      staffRoleCategories: undefined,
      educationLevels: undefined,
      institutionAddress: undefined,
      curriculum: undefined,
      schoolContactEmail: record.email,
      schoolGoals: "To be discussed",
      institutionalChallenge: "To be discussed",
      foundingPartnerInterest: true,
      referralCode: args.referralCode || undefined,
      reasonForJoining: "Joined via the Zorbi Founding Plan invitation.",
      description:
        record.institutionName?.trim()
          ? `Institution: ${record.institutionName.trim()}.`
          : "",
      logoUrl: undefined,
      preferredSlug: args.preferredSlug || undefined,
      agreedToTerms: true,
      consentToContact: true,
      status: "submitted",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.patch(record._id, {
      foundingPartnerStatus: "joined",
      foundingPartnerAcceptedAt: now,
    });

    return {
      ok: true,
      applicationId,
      status: "submitted",
    };
  },
});
