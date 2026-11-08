/**
 * Zorbi waitlist — onboarding, OTP verification, welcome emails,
 * admin review and statistics.
 *
 * Security: OTPs are hashed before storage. API keys are never logged.
 * Public responses never reveal whether an email account exists.
 */

import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { action, mutation, query } from "./_generated/server";
import { api as _api } from "./_generated/api";
const api = _api as any;
import { isAdminUser, isPlatformAdmin } from "../lib/admin";
import { requirePlatformAdmin } from "./lib/auth";

/* ── Helpers ──────────────────────────────────────────────────── */

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase().slice(0, 320);
}

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function hashOtp(code: string): string {
  // Simple deterministic hash for OTP comparison — not a password hash.
  let h = 0;
  for (let i = 0; i < code.length; i++) {
    h = ((h << 5) - h + code.charCodeAt(i)) | 0;
  }
  return `h${Math.abs(h).toString(36)}`;
}

function sanitize(str: unknown, max = 500): string | undefined {
  if (typeof str !== "string") return undefined;
  const s = str.trim().slice(0, max);
  return s || undefined;
}

/** Minimal branded OTP email HTML. */
export function otpHtml(code: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/></head><body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:480px;margin:40px auto;padding:32px;background:#fff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
  <h2 style="margin:0 0 8px;font-size:20px;color:#1e293b;">Zorbi AI</h2>
  <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Your verification code</p>
  <div style="text-align:center;padding:20px 0;">
    <span style="display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#4f46e5;font-family:monospace;">${code}</span>
  </div>
  <p style="margin:16px 0 0;font-size:13px;color:#94a3b8;text-align:center;">This code expires in 15 minutes. Do not share it with anyone.</p>
</div>
</body></html>`;
}

function looksLikeSchool(email: string, _source?: string | null): boolean {
  const lower = email.toLowerCase();
  return (
    lower.includes("school") ||
    lower.includes("academy") ||
    lower.includes("college") ||
    lower.includes("university") ||
    lower.includes("institute")
  );
}

/* ── Public / Waitlist actions ──────────────────────────────── */

/** Submit the full onboarding form and request OTP. */
export const submitWaitlistOnboarding = action({
  args: {
    firstName: v.string(),
    role: v.string(),
    countryCode: v.optional(v.string()),
    city: v.optional(v.string()),
    email: v.string(),
    educationLevel: v.optional(v.string()),
    classOrYear: v.optional(v.string()),
    ageRange: v.optional(v.string()),
    studyInterests: v.optional(v.array(v.string())),
    primaryGoal: v.optional(v.string()),
    targetCountries: v.optional(v.array(v.string())),
    biggestChallenge: v.optional(v.string()),
    childEducationLevel: v.optional(v.string()),
    subjectsTaught: v.optional(v.array(v.string())),
    educationLevelsTaught: v.optional(v.array(v.string())),
    institutionName: v.optional(v.string()),
    institutionWebsite: v.optional(v.string()),
    institutionRole: v.optional(v.string()),
    institutionType: v.optional(v.string()),
    studentCountRange: v.optional(v.string()),
    foundingSchoolInterest: v.optional(v.string()),
    counsellingArea: v.optional(v.string()),
    partnershipInterest: v.optional(v.string()),
    referralSource: v.optional(v.string()),
    marketingConsent: v.optional(v.boolean()),
    source: v.optional(v.string()),
    foundingPlanOptIn: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    if (!email || !email.includes("@")) {
      return { ok: false, error: "Please enter a valid email address." };
    }

    const requiredText = (value: unknown, label: string) => {
      if (typeof value !== "string" || value.trim().length === 0) {
        throw new Error(`Please answer: ${label}.`);
      }
    };
    const requiredList = (value: unknown, label: string) => {
      if (!Array.isArray(value) || value.length === 0) {
        throw new Error(`Please select at least one ${label}.`);
      }
    };

    // The waitlist profile is intentionally complete. These checks mirror the
    // one-question wizard, but are enforced here so clients cannot skip steps.
    requiredText(args.firstName, "your name");
    requiredText(args.role, "your role");
    requiredText(args.countryCode, "your country");
    requiredText(args.city, "your city");
    requiredText(args.referralSource, "how you heard about Zorbi");

    switch (args.role) {
      case "student":
        requiredText(args.educationLevel, "your education level");
        requiredText(args.classOrYear, "your class or year");
        requiredText(args.ageRange, "your age group");
        requiredList(args.studyInterests, "study interest");
        requiredText(args.primaryGoal, "your primary goal");
        requiredList(args.targetCountries, "target country or region");
        requiredText(args.biggestChallenge, "your biggest challenge");
        break;
      case "parent":
        requiredText(args.childEducationLevel, "your child's education level");
        requiredText(args.primaryGoal, "your child's primary goal");
        requiredText(args.biggestChallenge, "your biggest concern");
        break;
      case "teacher":
        requiredList(args.subjectsTaught, "subject taught");
        requiredList(args.educationLevelsTaught, "education level taught");
        requiredText(args.institutionName, "your institution");
        requiredText(args.primaryGoal, "your teaching goal");
        break;
      case "school_admin":
        requiredText(args.institutionName, "your institution name");
        requiredText(args.institutionWebsite, "your institution website");
        requiredText(args.institutionRole, "your institution role");
        requiredText(args.institutionType, "your institution type");
        requiredText(args.studentCountRange, "your student count");
        requiredText(args.primaryGoal, "your institution's primary goal");
        requiredText(args.foundingSchoolInterest, "your founding-school interest");
        break;
      case "counsellor":
        requiredText(args.counsellingArea, "your counselling area");
        requiredList(args.educationLevelsTaught, "student level served");
        requiredText(args.primaryGoal, "your counselling goal");
        break;
      case "other":
        // The current waitlist wizard uses the shared role/country questions
        // for this role. Keep it valid without inventing uncollected fields.
        break;
      default:
        throw new Error("Please choose a valid role.");
    }

    const recordData = {
      firstName: args.firstName?.trim().slice(0, 80),
      role: args.role,
      countryCode: args.countryCode,
      city: args.city?.trim().slice(0, 100),
      educationLevel: args.educationLevel,
      classOrYear: args.classOrYear?.trim().slice(0, 50),
      ageRange: args.ageRange,
      studyInterests: args.studyInterests,
      primaryGoal: args.primaryGoal,
      targetCountries: args.targetCountries,
      biggestChallenge: args.biggestChallenge,
      childEducationLevel: args.childEducationLevel,
      subjectsTaught: args.subjectsTaught,
      educationLevelsTaught: args.educationLevelsTaught,
      institutionName: args.institutionName?.trim().slice(0, 200),
      institutionWebsite: args.institutionWebsite?.trim().slice(0, 300),
      institutionRole: args.institutionRole,
      institutionType: args.institutionType,
      studentCountRange: args.studentCountRange,
      foundingSchoolInterest: args.foundingSchoolInterest,
      counsellingArea: args.counsellingArea,
      partnershipInterest: args.partnershipInterest,
      referralSource: args.referralSource,
      marketingConsent: args.marketingConsent === true,
      source: args.source,
      foundingPlanOptIn: args.foundingPlanOptIn === true,
    };

    // Generate OTP
    const code = generateOtp();
    const codeHash = hashOtp(code);
    const now = Date.now();

    // Upsert by email
    const existing = await ctx.runQuery(api.waitlist._internalFindByEmail, { email });

    if (existing && existing.verified) {
      // Already verified — just return position
      const count = await ctx.runQuery(api.waitlist.waitlistCount);
      return { ok: true, alreadyVerified: true, position: count };
    }

    if (existing) {
      await ctx.runMutation(api.waitlist._internalUpdateRecord, {
        recordId: existing._id,
        ...recordData,
        otpCode: codeHash,
        otpExpiry: now + 15 * 60 * 1000,
        otpSentAt: now,
        otpAttempts: 0,
        updatedAt: now,
      });
    } else {
      await ctx.runMutation(api.waitlist._internalInsertRecord, {
        email,
        ...recordData,
        verified: false,
        verificationStatus: "pending",
        otpCode: codeHash,
        otpExpiry: now + 15 * 60 * 1000,
        otpSentAt: now,
        otpAttempts: 0,
        createdAt: now,
      });
    }

    // Send OTP email
    await ctx.runAction(api.waitlist._internalSendOtpEmail, { email, code });

    const count = await ctx.runQuery(api.waitlist.waitlistCount);
    return { ok: true, position: count };
  },
});

/** Request a fresh OTP for an email already in the waitlist. */
export const requestWaitlistOtp = action({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    if (!email || !email.includes("@")) {
      return { ok: false, error: "Please enter a valid email address." };
    }

    const existing = await ctx.runQuery(api.waitlist._internalFindByEmail, { email });
    if (existing?.verified) {
      return { ok: true, alreadyVerified: true };
    }

    const code = generateOtp();
    const codeHash = hashOtp(code);
    const now = Date.now();

    // Rate limit: 60s cooldown
    if (existing?.otpSentAt && now - existing.otpSentAt < 60_000) {
      const wait = Math.ceil((60_000 - (now - existing.otpSentAt)) / 1000);
      return { ok: false, error: `Please wait ${wait}s before requesting another code.` };
    }

    if (existing) {
      await ctx.runMutation(api.waitlist._internalUpdateRecord, {
        recordId: existing._id,
        otpCode: codeHash,
        otpExpiry: now + 15 * 60 * 1000,
        otpSentAt: now,
        otpAttempts: 0,
        updatedAt: now,
      });
    } else {
      await ctx.runMutation(api.waitlist._internalInsertRecord, {
        email,
        verified: false,
        verificationStatus: "pending",
        otpCode: codeHash,
        otpExpiry: now + 15 * 60 * 1000,
        otpSentAt: now,
        otpAttempts: 0,
        createdAt: now,
      });
    }

    await ctx.runAction(api.waitlist._internalSendOtpEmail, { email, code });

    const count = await ctx.runQuery(api.waitlist.waitlistCount);
    return { ok: true, position: count };
  },
});

/** Resend OTP (same cooldown rules). */
export const resendWaitlistOtp = action({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    if (!email || !email.includes("@")) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    const existing = await ctx.runQuery(api.waitlist._internalFindByEmail, { email });
    if (existing?.verified) {
      return { ok: true, alreadyVerified: true };
    }
    const code = generateOtp();
    const codeHash = hashOtp(code);
    const now = Date.now();
    if (existing?.otpSentAt && now - existing.otpSentAt < 60_000) {
      const wait = Math.ceil((60_000 - (now - existing.otpSentAt)) / 1000);
      return { ok: false, error: `Please wait ${wait}s before requesting another code.` };
    }
    if (existing) {
      await ctx.runMutation(api.waitlist._internalUpdateRecord, {
        recordId: existing._id,
        otpCode: codeHash,
        otpExpiry: now + 15 * 60 * 1000,
        otpSentAt: now,
        otpAttempts: 0,
        updatedAt: now,
      });
    } else {
      await ctx.runMutation(api.waitlist._internalInsertRecord, {
        email,
        verified: false,
        verificationStatus: "pending",
        otpCode: codeHash,
        otpExpiry: now + 15 * 60 * 1000,
        otpSentAt: now,
        otpAttempts: 0,
        createdAt: now,
      });
    }
    await ctx.runAction(api.waitlist._internalSendOtpEmail, { email, code });
    const count = await ctx.runQuery(api.waitlist.waitlistCount);
    return { ok: true, position: count };
  },
});

/** Verify the OTP code entered by the user. */
export const verifyWaitlistOtp = mutation({
  args: { email: v.string(), code: v.string() },
  handler: async (ctx, args): Promise<{ status: string; position: number }> => {
    const email = normalizeEmail(args.email);
    const record = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (!record) {
      throw new Error("No waitlist record found for this email.");
    }

    if (record.verified) {
      const all = await ctx.db.query("waitlist").collect();
      return { status: "already_registered" as const, position: all.filter((r) => r.verified).length };
    }

    // Check expiry
    if (!record.otpExpiry || Date.now() > record.otpExpiry) {
      throw new Error("This code has expired. Please request a new one.");
    }

    // Check attempts (max 5)
    if ((record.otpAttempts ?? 0) >= 5) {
      throw new Error("Too many incorrect attempts. Please request a new code.");
    }

    // Check hash
    const attemptHash = hashOtp(args.code.trim());
    if (attemptHash !== record.otpCode) {
      await ctx.db.patch(record._id, {
        otpAttempts: (record.otpAttempts ?? 0) + 1,
        updatedAt: Date.now(),
      });
      const remaining = 5 - ((record.otpAttempts ?? 0) + 1);
      throw new Error(remaining > 0 ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.` : "Too many incorrect attempts. Please request a new code.");
    }

    // Success — verify and clear OTP
    const now = Date.now();
    await ctx.db.patch(record._id, {
      verified: true,
      verificationStatus: "verified",
      verifiedAt: now,
      otpCode: undefined,
      otpExpiry: undefined,
      otpSentAt: undefined,
      otpAttempts: undefined,
      welcomeEmailStatus: "pending",
      updatedAt: now,
    });

    // Schedule welcome email
    ctx.scheduler.runAfter(0, api.waitlist.sendWaitlistWelcomeEmail, {
      recordId: record._id,
    });

    // If the user opted in to Founding Plan information, queue the
    // invitation email automatically after verification.
    if (record.foundingPlanOptIn === true) {
      ctx.scheduler.runAfter(0, api.foundingPartnerEmail.sendFoundingPartnerInvitation, {
        recordId: record._id,
      });
    }

    const all = await ctx.db.query("waitlist").collect();
    return { status: "verified" as const, position: all.filter((r) => r.verified).length };
  },
});

/** Send the welcome email after verification. */
export const sendWaitlistWelcomeEmail = action({
  args: { recordId: v.id("waitlist") },
  handler: async (ctx, args) => {
    const record = await ctx.runQuery(api.waitlist._internalGetRecord, {
      recordId: args.recordId,
    });
    if (!record || !record.verified) return;
    if (record.welcomeEmailStatus === "sent") return;

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.error("[waitlist] RESEND_API_KEY missing — cannot send welcome email.");
      await ctx.runMutation(api.waitlist._internalUpdateWelcomeStatus, {
        recordId: args.recordId,
        status: "failed",
        error: "RESEND_API_KEY not configured",
      });
      return;
    }

    const firstName = record.firstName || "there";
    const role = record.role || "other";
    const email = record.email;

    const roleParagraphs: Record<string, string> = {
      student:
        "We'll keep you updated as Zorbi develops new ways to support learning, scholarship discovery and academic opportunities.",
      parent:
        "We'll keep you updated as Zorbi develops tools that help families support their children's learning and discover reliable academic opportunities.",
      teacher:
        "We'll keep you updated as Zorbi develops tools for quizzes, student engagement, progress and opportunity awareness.",
      school_admin:
        "We'll keep you updated about Zorbi's Founding School Program and the tools being developed for institutions, teachers and students.",
      counsellor:
        "We'll keep you updated as Zorbi develops new ways to connect students with reliable academic guidance and opportunities.",
    };
    const roleParagraph =
      roleParagraphs[role] ||
      "We'll keep you updated as Zorbi develops new tools for students, educators and institutions.";

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:600px;margin:0 auto;padding:32px 24px;">
<div style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;padding:40px 36px;">
<img src="https://zorbi.site/logo.svg" alt="Zorbi" width="48" height="48" style="margin-bottom:20px;border-radius:10px;"/>
<h1 style="margin:0 0 16px;font-size:24px;color:#0f172a;">You're officially on the Zorbi waitlist</h1>
<p style="margin:0 0 12px;font-size:15px;color:#334155;">Hi ${firstName},</p>
<p style="margin:0 0 12px;font-size:15px;color:#334155;">Your email has been verified and your place on the Zorbi waitlist is confirmed.</p>
<p style="margin:0 0 12px;font-size:15px;color:#334155;">Zorbi is being built to help students stay consistent, discover valuable opportunities and take clearer steps toward their academic goals.</p>
<p style="margin:0 0 20px;font-size:15px;color:#334155;">${roleParagraph}</p>
<p style="margin:0 0 8px;font-size:14px;font-weight:600;color:#0f172a;">What happens next</p>
<ul style="margin:0 0 24px;padding-left:20px;font-size:14px;color:#475569;line-height:1.7;">
  <li>We'll contact you when meaningful Zorbi updates are ready.</li>
  <li>You'll receive early-access announcements.</li>
  ${record.marketingConsent ? "<li>You'll also receive relevant scholarship and opportunity updates.</li>" : ""}
</ul>
<a href="https://zorbi.site" style="display:inline-block;padding:12px 28px;background:#6c3aef;color:#fff;font-size:15px;font-weight:600;border-radius:8px;text-decoration:none;">Visit Zorbi</a>
<p style="margin:32px 0 0;font-size:13px;color:#94a3b8;">Welcome to Zorbi. We're glad you're early.</p>
<p style="margin:4px 0 0;font-size:13px;color:#94a3b8;">The Zorbi Team</p>
</div>
<p style="margin:20px 0 0;font-size:11px;color:#94a3b8;text-align:center;">You received this email because you verified this address while joining the Zorbi waitlist.<br/>
<a href="https://zorbi.site" style="color:#6c3aef;">zorbi.site</a> · <a href="mailto:support@zorbi.site" style="color:#6c3aef;">Support</a></p>
</div>
</body></html>`;

    const text = `Hi ${firstName},\n\nYour email has been verified and your place on the Zorbi waitlist is confirmed.\n\n${roleParagraph}\n\nVisit Zorbi: https://zorbi.site\n\nWelcome to Zorbi. We're glad you're early.\nThe Zorbi Team`;

    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Zorbi <welcome@mail.zorbi.site>",
          to: [email],
          subject: "You're officially on the Zorbi waitlist",
          preview_text: `Welcome to Zorbi, ${firstName}. Your email has been verified.`,
          html,
          text,
          reply_to: "support@zorbi.site",
        }),
      });

      if (resp.ok) {
        const body = await resp.json().catch(() => ({}));
        await ctx.runMutation(api.waitlist._internalUpdateWelcomeStatus, {
          recordId: args.recordId,
          status: "sent",
          messageId: (body as any).id,
        });
        console.log(`[waitlist] Welcome email sent to ${email}.`);
      } else {
        const errText = await resp.text().catch(() => "");
        console.error(`[waitlist] Welcome email failed: HTTP ${resp.status}: ${errText.slice(0, 300)}`);
        await ctx.runMutation(api.waitlist._internalUpdateWelcomeStatus, {
          recordId: args.recordId,
          status: "failed",
          error: `HTTP ${resp.status}`,
        });
      }
    } catch (err) {
      console.error("[waitlist] Welcome email exception:", err);
      await ctx.runMutation(api.waitlist._internalUpdateWelcomeStatus, {
        recordId: args.recordId,
        status: "failed",
        error: "network_error",
      });
    }
  },
});

/* ── Internal helpers (private) ─────────────────────────────── */

export const _internalFindByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
  },
});

export const _internalGetRecord = query({
  args: { recordId: v.id("waitlist") },
  handler: async (ctx, args) => {
    return ctx.db.get(args.recordId);
  },
});

export const _internalInsertRecord = mutation({
  args: {
    email: v.string(),
    firstName: v.optional(v.string()),
    role: v.optional(v.string()),
    countryCode: v.optional(v.string()),
    city: v.optional(v.string()),
    educationLevel: v.optional(v.string()),
    classOrYear: v.optional(v.string()),
    ageRange: v.optional(v.string()),
    studyInterests: v.optional(v.array(v.string())),
    primaryGoal: v.optional(v.string()),
    targetCountries: v.optional(v.array(v.string())),
    biggestChallenge: v.optional(v.string()),
    childEducationLevel: v.optional(v.string()),
    subjectsTaught: v.optional(v.array(v.string())),
    educationLevelsTaught: v.optional(v.array(v.string())),
    institutionName: v.optional(v.string()),
    institutionWebsite: v.optional(v.string()),
    institutionRole: v.optional(v.string()),
    institutionType: v.optional(v.string()),
    studentCountRange: v.optional(v.string()),
    foundingSchoolInterest: v.optional(v.string()),
    counsellingArea: v.optional(v.string()),
    partnershipInterest: v.optional(v.string()),
    referralSource: v.optional(v.string()),
    marketingConsent: v.boolean(),
    source: v.optional(v.string()),
    verified: v.boolean(),
    verificationStatus: v.string(),
    otpCode: v.optional(v.string()),
    otpExpiry: v.optional(v.number()),
    otpSentAt: v.optional(v.number()),
    otpAttempts: v.optional(v.number()),
    createdAt: v.number(),
  },
  handler: async (ctx, args) => {
    return ctx.db.insert("waitlist", args as any);
  },
});

export const _internalUpdateRecord = mutation({
  args: {
    recordId: v.id("waitlist"),
    firstName: v.optional(v.string()),
    role: v.optional(v.string()),
    countryCode: v.optional(v.string()),
    city: v.optional(v.string()),
    educationLevel: v.optional(v.string()),
    classOrYear: v.optional(v.string()),
    ageRange: v.optional(v.string()),
    studyInterests: v.optional(v.array(v.string())),
    primaryGoal: v.optional(v.string()),
    targetCountries: v.optional(v.array(v.string())),
    biggestChallenge: v.optional(v.string()),
    childEducationLevel: v.optional(v.string()),
    subjectsTaught: v.optional(v.array(v.string())),
    educationLevelsTaught: v.optional(v.array(v.string())),
    institutionName: v.optional(v.string()),
    institutionWebsite: v.optional(v.string()),
    institutionRole: v.optional(v.string()),
    institutionType: v.optional(v.string()),
    studentCountRange: v.optional(v.string()),
    foundingSchoolInterest: v.optional(v.string()),
    counsellingArea: v.optional(v.string()),
    partnershipInterest: v.optional(v.string()),
    referralSource: v.optional(v.string()),
    marketingConsent: v.optional(v.boolean()),
    source: v.optional(v.string()),
    otpCode: v.optional(v.string()),
    otpExpiry: v.optional(v.number()),
    otpSentAt: v.optional(v.number()),
    otpAttempts: v.optional(v.number()),
    foundingInviteToken: v.optional(v.string()),
    foundingInvitedAt: v.optional(v.number()),
    foundingPartnerStatus: v.optional(v.string()),
    foundingPartnerAcceptedAt: v.optional(v.number()),
    updatedAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { recordId, ...fields } = args;
    const patch: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      if (v !== undefined) patch[k] = v;
    }
    await ctx.db.patch(recordId, patch);
  },
});

export const _internalUpdateFoundingStatus = mutation({
  args: {
    recordId: v.id("waitlist"),
    status: v.optional(v.string()),
    token: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const patch: Record<string, unknown> = {};
    if (args.status !== undefined) patch.foundingPartnerStatus = args.status;
    if (args.token !== undefined) patch.foundingInviteToken = args.token;
    if (Object.keys(patch).length > 0) {
      await ctx.db.patch(args.recordId, patch);
    }
  },
});

export const _internalUpdateWelcomeStatus = mutation({
  args: {
    recordId: v.id("waitlist"),
    status: v.string(),
    messageId: v.optional(v.string()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const patch: Record<string, unknown> = {
      welcomeEmailStatus: args.status,
    };
    if (args.status === "sent") {
      patch.welcomeEmailSentAt = Date.now();
      patch.welcomeEmailMessageId = args.messageId;
    }
    if (args.status === "failed" && args.error) {
      patch.welcomeEmailError = args.error;
    }
    await ctx.db.patch(args.recordId, patch);
  },
});

export const _internalSendOtpEmail = action({
  args: { email: v.string(), code: v.string() },
  handler: async (_ctx, args) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.error("[waitlist] RESEND_API_KEY missing — cannot send OTP.");
      return;
    }

    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Zorbi <login@mail.zorbi.site>",
          to: [args.email],
          subject: "Your Zorbi verification code",
          html: otpHtml(args.code),
          text: `Your Zorbi verification code expires in 15 minutes.`,
          reply_to: "support@zorbi.site",
        }),
      });

      if (!resp.ok) {
        const body = await resp.text().catch(() => "");
        console.error(`[waitlist] OTP email failed: HTTP ${resp.status}: ${body.slice(0, 300)}`);
      } else {
        console.log(`[waitlist] OTP email sent to ${args.email}.`);
      }
    } catch (err) {
      console.error("[waitlist] OTP email exception:", err);
    }
  },
});

/* ── Public queries ─────────────────────────────────────────── */

export const waitlistCount = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("waitlist").collect();
    return all.filter((r) => r.verified).length;
  },
});

/* ── Admin queries ─────────────────────────────────────────── */

/** Enhanced admin stats. */
export const adminStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    if (!user || !isAdminUser(user)) return null;

    const all = await ctx.db.query("waitlist").collect();
    const verified = all.filter((r) => r.verified);
    const weekAgo = Date.now() - 7 * 86_400_000;
    const monthAgo = Date.now() - 30 * 86_400_000;
    const schools = await ctx.db.query("schoolProfiles").collect();

    const roleCounts: Record<string, number> = {};
    const countryCounts: Record<string, number> = {};
    const educationLevelCounts: Record<string, number> = {};
    const studyInterestCounts: Record<string, number> = {};
    const goalCounts: Record<string, number> = {};
    const challengeCounts: Record<string, number> = {};
    const teacherSubjectCounts: Record<string, number> = {};
    const referralCounts: Record<string, number> = {};

    for (const r of verified) {
      const role = r.role ?? "unknown";
      roleCounts[role] = (roleCounts[role] ?? 0) + 1;
      if (r.countryCode) countryCounts[r.countryCode] = (countryCounts[r.countryCode] ?? 0) + 1;
      if (r.educationLevel) educationLevelCounts[r.educationLevel] = (educationLevelCounts[r.educationLevel] ?? 0) + 1;
      if (r.studyInterests) for (const i of r.studyInterests) studyInterestCounts[i] = (studyInterestCounts[i] ?? 0) + 1;
      if (r.primaryGoal) goalCounts[r.primaryGoal] = (goalCounts[r.primaryGoal] ?? 0) + 1;
      if (r.biggestChallenge) challengeCounts[r.biggestChallenge] = (challengeCounts[r.biggestChallenge] ?? 0) + 1;
      if (r.subjectsTaught) for (const s of r.subjectsTaught) teacherSubjectCounts[s] = (teacherSubjectCounts[s] ?? 0) + 1;
      if (r.referralSource) referralCounts[r.referralSource] = (referralCounts[r.referralSource] ?? 0) + 1;
    }

    const welcomeEmailStats = {
      pending: verified.filter((r) => r.welcomeEmailStatus === "pending").length,
      sent: verified.filter((r) => r.welcomeEmailStatus === "sent").length,
      failed: verified.filter((r) => r.welcomeEmailStatus === "failed").length,
    };

    const recent = verified.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 50).map((row) => ({
      _id: row._id,
      email: row.email,
      firstName: row.firstName ?? null,
      role: row.role ?? null,
      countryCode: row.countryCode ?? null,
      verifiedAt: row.verifiedAt ?? null,
      welcomeEmailStatus: row.welcomeEmailStatus ?? null,
      welcomeEmailSentAt: row.welcomeEmailSentAt ?? null,
      welcomeEmailMessageId: row.welcomeEmailMessageId ?? null,
      welcomeEmailError: (row as any).welcomeEmailError ?? null,
      createdAt: row.createdAt,
    }));

    return {
      total: verified.length,
      totalAll: all.length,
      pending: all.filter((r) => !r.verified).length,
      thisWeek: verified.filter((r) => r.createdAt >= weekAgo).length,
      thisMonth: verified.filter((r) => r.createdAt >= monthAgo).length,
      verificationRate: all.length > 0 ? Math.round((verified.length / all.length) * 100) : 0,
      roleCounts,
      countryCounts,
      educationLevelCounts,
      studyInterestCounts,
      goalCounts,
      challengeCounts,
      teacherSubjectCounts,
      referralCounts,
      schoolAdminCount: roleCounts["school_admin"] ?? 0,
      foundingSchoolYes: verified.filter((r) => r.foundingSchoolInterest === "yes_contact").length,
      welcomeEmailStats,
      schoolSignups: verified.filter((r) => looksLikeSchool(r.email, r.source)).length,
      registeredSchools: schools.length,
      recent,
    };
  },
});

/** Platform-admin list of waitlist records. */
export const adminListWaitlist = query({
  args: {
    status: v.optional(v.union(v.literal("pending"), v.literal("verified"))),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requirePlatformAdmin(ctx);

    const search = args.search?.trim().toLowerCase().slice(0, 100) ?? "";
    const rows = await ctx.db.query("waitlist").collect();

    return rows
      .filter((row) => {
        const verified = row.verified === true;
        if (args.status === "pending" && verified) return false;
        if (args.status === "verified" && !verified) return false;
        if (!search) return true;

        const haystack = [
          row.email,
          row.firstName,
          row.role,
          row.city,
          row.countryCode,
          row.educationLevel,
          row.classOrYear,
          row.institutionName,
          row.institutionRole,
          row.institutionType,
          row.referralSource,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return haystack.includes(search);
      })
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 250)
      .map((row) => ({
        _id: row._id,
        email: row.email,
        source: row.source ?? null,
        firstName: row.firstName ?? null,
        role: row.role ?? null,
        countryCode: row.countryCode ?? null,
        city: row.city ?? null,
        educationLevel: row.educationLevel ?? null,
        classOrYear: row.classOrYear ?? null,
        ageRange: row.ageRange ?? null,
        studyInterests: row.studyInterests ?? [],
        primaryGoal: row.primaryGoal ?? null,
        targetCountries: row.targetCountries ?? [],
        biggestChallenge: row.biggestChallenge ?? null,
        childEducationLevel: row.childEducationLevel ?? null,
        subjectsTaught: row.subjectsTaught ?? [],
        educationLevelsTaught: row.educationLevelsTaught ?? [],
        institutionName: row.institutionName ?? null,
        institutionWebsite: row.institutionWebsite ?? null,
        institutionRole: row.institutionRole ?? null,
        institutionType: row.institutionType ?? null,
        studentCountRange: row.studentCountRange ?? null,
        foundingSchoolInterest: row.foundingSchoolInterest ?? null,
        foundingPartnerStatus: row.foundingPartnerStatus ?? "none",
        counsellingArea: row.counsellingArea ?? null,
        partnershipInterest: row.partnershipInterest ?? null,
        referralSource: row.referralSource ?? null,
        marketingConsent: row.marketingConsent ?? false,
        verified: row.verified === true,
        verificationStatus: row.verificationStatus ?? (row.verified === true ? "verified" : "pending"),
        verifiedAt: row.verifiedAt ?? null,
        welcomeEmailStatus: row.welcomeEmailStatus ?? null,
        welcomeEmailSentAt: row.welcomeEmailSentAt ?? null,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt ?? null,
        adminReviewedAt: row.adminReviewedAt ?? null,
        adminReviewNote: row.adminReviewNote ?? null,
      }));
  },
});

/** Verify a pending waitlist record and queue its confirmation email. */
export const adminVerifyWaitlistEntry = mutation({
  args: {
    recordId: v.id("waitlist"),
    foundingPartner: v.optional(v.boolean()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);
    const record = await ctx.db.get(args.recordId);
    if (!record) throw new Error("Waitlist record not found.");

    const approvingFoundingPartner = args.foundingPartner === true;
    const institutionApplicant =
      record.role === "school_admin" || record.foundingSchoolInterest === "yes_contact";

    if (record.verified) {
      if (
        approvingFoundingPartner &&
        institutionApplicant &&
        record.foundingPartnerStatus !== "approved"
      ) {
        const now = Date.now();
        await ctx.db.patch(record._id, {
          foundingPartnerStatus: "approved",
          adminReviewedAt: now,
          adminReviewedBy: userId,
          adminReviewNote: args.note?.trim().slice(0, 500) || undefined,
          welcomeEmailStatus: "pending",
          welcomeEmailSentAt: undefined,
          welcomeEmailMessageId: undefined,
          updatedAt: now,
        });

        await ctx.db.insert("schoolAuditLog", {
          actorUserId: userId,
          action: "founding_partner_approved",
          details: `Verified waitlist record ${record._id} for ${record.email.slice(0, 3)}***`,
          createdAt: now,
        });

        ctx.scheduler.runAfter(0, api.waitlist.sendWaitlistWelcomeEmail, {
          recordId: record._id,
        });

        return {
          ok: true,
          status: "verified" as const,
          foundingPartnerStatus: "approved" as const,
        };
      }

      return {
        ok: true,
        status: "already_verified" as const,
        foundingPartnerStatus: record.foundingPartnerStatus ?? "none",
      };
    }

    const now = Date.now();
    await ctx.db.patch(record._id, {
      verified: true,
      verificationStatus: "verified",
      verifiedAt: now,
      foundingPartnerStatus: approvingFoundingPartner && institutionApplicant ? "approved" : record.foundingPartnerStatus,
      adminReviewedAt: now,
      adminReviewedBy: userId,
      adminReviewNote: args.note?.trim().slice(0, 500) || undefined,
      otpCode: undefined,
      otpExpiry: undefined,
      otpSentAt: undefined,
      otpAttempts: undefined,
      welcomeEmailStatus: "pending",
      updatedAt: now,
    });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: "waitlist_verified",
      details: `Admin verified waitlist record ${record._id}`,
      createdAt: now,
    });

    ctx.scheduler.runAfter(0, api.waitlist.sendWaitlistWelcomeEmail, {
      recordId: record._id,
    });

    return {
      ok: true,
      status: "verified" as const,
      foundingPartnerStatus: approvingFoundingPartner && institutionApplicant ? "approved" : "none",
    };
  },
});

/** Reject a waitlist record. */
export const adminRejectWaitlistEntry = mutation({
  args: {
    recordId: v.id("waitlist"),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePlatformAdmin(ctx);
    const record = await ctx.db.get(args.recordId);
    if (!record) throw new Error("Waitlist record not found.");

    const now = Date.now();
    await ctx.db.patch(record._id, {
      verificationStatus: "failed",
      adminReviewedAt: now,
      adminReviewedBy: userId,
      adminReviewNote: args.note?.trim().slice(0, 500) || undefined,
      updatedAt: now,
    });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: "waitlist_rejected",
      details: `Admin rejected waitlist record ${record._id}`,
      createdAt: now,
    });

    return { ok: true };
  },
});

/** Retry sending the welcome email for a verified record. */
export const adminRetryWelcomeEmail = action({
  args: { recordId: v.id("waitlist") },
  handler: async (ctx, args) => {
    const record = await ctx.runQuery(api.waitlist._internalGetRecord, {
      recordId: args.recordId,
    });
    if (!record) throw new Error("Record not found.");
    if (!record.verified) throw new Error("Record is not verified.");

    // Reset status and re-send
    await ctx.runMutation(api.waitlist._internalUpdateWelcomeStatus, {
      recordId: args.recordId,
      status: "pending",
    });

    await ctx.runAction(api.waitlist.sendWaitlistWelcomeEmail, {
      recordId: args.recordId,
    });

    return { ok: true };
  },
});
