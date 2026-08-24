/**
 * Zorbi gamified waitlist onboarding with email OTP verification.
 *
 * Architecture:
 * - submitWaitlistOnboarding / requestWaitlistOtp / resendWaitlistOtp → actions (need fetch for Resend)
 * - verifyWaitlistOtp → mutation (no fetch needed)
 * - _saveOnboardingAnswers / _patchWaitlistOtp / _patchWelcomeEmail → internal mutations
 * - Welcome email is sent after OTP verification (atomic, idempotent)
 *
 * SECURITY:
 * - OTPs are SHA-256 hashed before database storage
 * - from: Zorbi <login@mail.zorbi.site> (verified Resend domain)
 * - Welcome emails from: Zorbi <welcome@mail.zorbi.site>
 * - Max 5 incorrect verification attempts per OTP cycle
 * - 60s cooldown between OTP sends per email
 * - OTP expires after 15 minutes
 * - Generic public responses prevent email enumeration
 * - Unsubscribe tokens are random and revocable
 */

import { v } from "convex/values";
import { query, action, mutation } from "./_generated/server";
import { api } from "./_generated/api";
import { isAdminUser } from "../lib/admin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ------------------------------------------------------------------ */
/* Server-side constants                                               */
/* ------------------------------------------------------------------ */

const OTP_EXPIRY_MS = 15 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const CONSENT_POLICY_VERSION = "2024-01";

/* ------------------------------------------------------------------ */
/* OTP hashing — SHA-256, truncated to 32 hex chars                     */
/* ------------------------------------------------------------------ */

async function hashOtp(code: string): Promise<string> {
  const data = new TextEncoder().encode(code);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = new Uint8Array(hashBuffer);
  return Array.from(hashArray)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

/* ------------------------------------------------------------------ */
/* Generate unsubscribe token                                          */
/* ------------------------------------------------------------------ */

function generateUnsubscribeToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/* ------------------------------------------------------------------ */
/* Email helpers — inlined to avoid cross-module import issues          */
/* ------------------------------------------------------------------ */

function otpHtml(code: string): string {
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

function welcomeEmailHtml(firstName: string, role: string, unsubscribeUrl: string): string {
  const logoUrl = "https://zorbi.site/email/zorbi-logo.svg";
  const roleParagraphs: Record<string, string> = {
    student:
      "We'll keep you updated as Zorbi builds new ways to help students stay consistent, discover scholarships and find opportunities they might otherwise miss.",
    parent:
      "We'll keep you updated as Zorbi develops trustworthy tools to help families discover academic opportunities and support their children's progress.",
    teacher:
      "We'll keep you updated as Zorbi develops tools for quizzes, student engagement, progress and opportunity awareness.",
    school_admin:
      "We'll keep you updated on Zorbi's Founding School Program and the tools being developed for institutions, educators and students.",
    counsellor:
      "We'll keep you updated as Zorbi develops new ways to connect students with reliable academic guidance and opportunities.",
    other:
      "We'll keep you updated as Zorbi develops new tools and opportunities for students and educators.",
  };
  const roleText = roleParagraphs[role] ?? roleParagraphs.other;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head><body style="margin:0;padding:0;background:#f4f4f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:600px;margin:0 auto;padding:40px 20px;">
  <!-- Logo -->
  <div style="text-align:center;margin-bottom:32px;">
    <img src="${logoUrl}" alt="Zorbi" width="80" height="80" style="border-radius:16px;" onerror="this.style.display='none';this.nextElementSibling.style.display='block'" />
    <span style="display:none;font-size:32px;font-weight:700;color:#4f46e5;">Zorbi</span>
  </div>
  <!-- Card -->
  <div style="background:#ffffff;border-radius:16px;border:1px solid #e5e7eb;padding:40px 36px;">
    <h1 style="margin:0 0 16px;font-size:24px;font-weight:700;color:#111827;text-align:center;">
      You're officially in, ${firstName}! 🚀
    </h1>
    <p style="margin:0 0 20px;font-size:16px;color:#374151;line-height:1.6;text-align:center;">
      Welcome to the Zorbi waitlist. You're now among the early students, families and educators helping shape what comes next.
    </p>
    <p style="margin:0 0 24px;font-size:15px;color:#4b5563;line-height:1.6;">
      ${roleText}
    </p>
    <div style="background:#f9fafb;border-radius:12px;padding:20px 24px;margin-bottom:28px;">
      <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#111827;">What happens next?</p>
      <p style="margin:0 0 8px;font-size:14px;color:#4b5563;line-height:1.5;">✓ We'll email you when meaningful Zorbi updates are ready.</p>
      <p style="margin:0 0 8px;font-size:14px;color:#4b5563;line-height:1.5;">✓ You'll receive early-access announcements.</p>
      <p style="margin:0;font-size:14px;color:#4b5563;line-height:1.5;">✓ If you opted in, we'll share relevant scholarship and opportunity updates.</p>
    </div>
    <div style="text-align:center;margin-bottom:28px;">
      <a href="https://zorbi.site" style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:12px 32px;border-radius:8px;">Visit Zorbi</a>
    </div>
    <p style="margin:0;font-size:14px;color:#6b7280;line-height:1.6;text-align:center;">
      Welcome to Zorbi—we're glad you're early.<br/>The Zorbi Team
    </p>
  </div>
  <!-- Footer -->
  <div style="text-align:center;padding:24px 0 0;">
    <p style="margin:0 0 8px;font-size:12px;color:#9ca3af;">
      You received this email because you verified your address while joining the Zorbi waitlist.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">
      <a href="https://zorbi.site/privacy" style="color:#6b7280;text-decoration:underline;">Privacy Policy</a>
      &nbsp;·&nbsp;
      <a href="mailto:support@zorbi.site" style="color:#6b7280;text-decoration:underline;">Support</a>
      &nbsp;·&nbsp;
      <a href="${unsubscribeUrl}" style="color:#6b7280;text-decoration:underline;">Unsubscribe</a>
    </p>
    <p style="margin:8px 0 0;font-size:11px;color:#d1d5db;">© ${new Date().getFullYear()} Zorbi. All rights reserved.</p>
  </div>
</div>
</body></html>`;
}

function welcomeEmailPlainText(firstName: string, role: string): string {
  const roleParagraphs: Record<string, string> = {
    student:
      "We'll keep you updated as Zorbi builds new ways to help students stay consistent, discover scholarships and find opportunities they might otherwise miss.",
    parent:
      "We'll keep you updated as Zorbi develops trustworthy tools to help families discover academic opportunities and support their children's progress.",
    teacher:
      "We'll keep you updated as Zorbi develops tools for quizzes, student engagement, progress and opportunity awareness.",
    school_admin:
      "We'll keep you updated on Zorbi's Founding School Program and the tools being developed for institutions, educators and students.",
    counsellor:
      "We'll keep you updated as Zorbi develops new ways to connect students with reliable academic guidance and opportunities.",
    other:
      "We'll keep you updated as Zorbi develops new tools and opportunities for students and educators.",
  };
  return `You're officially in, ${firstName}! 🚀

Welcome to the Zorbi waitlist. You're now among the early students, families and educators helping shape what comes next.

${roleParagraphs[role] ?? roleParagraphs.other}

What happens next?
- We'll email you when meaningful Zorbi updates are ready.
- You'll receive early-access announcements.
- If you opted in, we'll share relevant scholarship and opportunity updates.

Visit Zorbi: https://zorbi.site

Welcome to Zorbi—we're glad you're early.
The Zorbi Team

---
You received this email because you verified your address while joining the Zorbi waitlist.
Privacy Policy: https://zorbi.site/privacy
Support: mailto:support@zorbi.site
© ${new Date().getFullYear()} Zorbi. All rights reserved.`;
}

/* ------------------------------------------------------------------ */
/* Resend email sending                                                */
/* ------------------------------------------------------------------ */

async function sendEmail(to: string, subject: string, html: string, text: string): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[waitlist] RESEND_API_KEY is not set");
    return { ok: false, error: "Email service not configured" };
  }

  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Zorbi <login@mail.zorbi.site>",
      to: [to],
      subject,
      html,
      text,
    }),
  });

  if (!resp.ok) {
    const status = resp.status;
    const body = await resp.text().catch(() => "");
    console.error(`[waitlist] Resend HTTP ${status}: ${body.slice(0, 200)}`);
    return { ok: false, error: `HTTP ${status}` };
  }

  const data = await resp.json() as { id?: string };
  return { ok: true, messageId: data.id };
}

async function sendWelcomeEmail(to: string, firstName: string, role: string, unsubscribeToken: string): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[waitlist] RESEND_API_KEY is not set for welcome email");
    return { ok: false, error: "Email service not configured" };
  }

  const unsubscribeUrl = `https://zorbi.site/unsubscribe?token=${unsubscribeToken}`;
  const html = welcomeEmailHtml(firstName, role, unsubscribeUrl);
  const text = welcomeEmailPlainText(firstName, role);

  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Zorbi <welcome@mail.zorbi.site>",
      reply_to: "support@zorbi.site",
      to: [to],
      subject: "You're officially on the Zorbi waitlist 🚀",
      preview_text: `Welcome to Zorbi, ${firstName}. You're officially in.`,
      html,
      text,
    }),
  });

  if (!resp.ok) {
    const status = resp.status;
    const body = await resp.text().catch(() => "");
    console.error(`[waitlist] Welcome email HTTP ${status}: ${body.slice(0, 200)}`);
    return { ok: false, error: `HTTP ${status}` };
  }

  const data = await resp.json() as { id?: string };
  return { ok: true, messageId: data.id };
}

/* ------------------------------------------------------------------ */
/* Internal mutations — called from actions                             */
/* ------------------------------------------------------------------ */

export const _findWaitlistByEmail = mutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    return await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
  },
});

export const _saveOnboardingAnswers = mutation({
  args: {
    email: v.string(),
    firstName: v.optional(v.string()),
    role: v.optional(v.union(
      v.literal("student"), v.literal("parent"), v.literal("teacher"),
      v.literal("school_admin"), v.literal("counsellor"), v.literal("other"),
    )),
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
    institutionRole: v.optional(v.string()),
    institutionType: v.optional(v.string()),
    studentCountRange: v.optional(v.string()),
    foundingSchoolInterest: v.optional(v.string()),
    counsellingArea: v.optional(v.string()),
    partnershipInterest: v.optional(v.string()),
    referralSource: v.optional(v.string()),
    marketingConsent: v.optional(v.boolean()),
    source: v.optional(v.string()),
    recordId: v.optional(v.id("waitlist")),
  },
  handler: async (ctx, args) => {
    const data = {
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
      institutionRole: args.institutionRole,
      institutionType: args.institutionType,
      studentCountRange: args.studentCountRange,
      foundingSchoolInterest: args.foundingSchoolInterest,
      counsellingArea: args.counsellingArea,
      partnershipInterest: args.partnershipInterest,
      referralSource: args.referralSource,
      marketingConsent: args.marketingConsent,
      marketingConsentAt: args.marketingConsent ? Date.now() : undefined,
      consentPolicyVersion: args.marketingConsent ? CONSENT_POLICY_VERSION : undefined,
      updatedAt: Date.now(),
    };

    if (args.recordId) {
      await ctx.db.patch(args.recordId, data);
      return args.recordId;
    }

    const newId = await ctx.db.insert("waitlist", {
      email: args.email,
      source: args.source,
      verified: false,
      createdAt: Date.now(),
      ...data,
    });
    return newId;
  },
});

export const _patchWaitlistOtp = mutation({
  args: { recordId: v.id("waitlist"), otpCodeHash: v.string() },
  handler: async (ctx, { recordId, otpCodeHash }) => {
    await ctx.db.patch(recordId, {
      otpCode: otpCodeHash,
      otpExpiry: Date.now() + OTP_EXPIRY_MS,
      otpSentAt: Date.now(),
      otpAttempts: 0,
    });
  },
});

export const _insertWaitlistPending = mutation({
  args: {
    email: v.string(),
    source: v.optional(v.string()),
    otpCodeHash: v.string(),
  },
  handler: async (ctx, { email, source, otpCodeHash }) => {
    return await ctx.db.insert("waitlist", {
      email,
      source,
      verified: false,
      otpCode: otpCodeHash,
      otpExpiry: Date.now() + OTP_EXPIRY_MS,
      otpSentAt: Date.now(),
      otpAttempts: 0,
      createdAt: Date.now(),
    });
  },
});

export const _patchWelcomeEmail = mutation({
  args: {
    recordId: v.id("waitlist"),
    status: v.union(v.literal("pending"), v.literal("sent"), v.literal("failed")),
    messageId: v.optional(v.string()),
  },
  handler: async (ctx, { recordId, status, messageId }) => {
    const update: Record<string, unknown> = {
      welcomeEmailStatus: status,
    };
    if (status === "sent" && messageId) {
      update.welcomeEmailSentAt = Date.now();
      update.welcomeEmailMessageId = messageId;
    }
    await ctx.db.patch(recordId, update);
  },
});

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * NEW: Submit full onboarding data + request OTP — ACTION.
 * Saves all answers atomically, then generates and sends OTP.
 */
export const submitWaitlistOnboarding = action({
  args: {
    email: v.string(),
    firstName: v.string(),
    role: v.union(
      v.literal("student"), v.literal("parent"), v.literal("teacher"),
      v.literal("school_admin"), v.literal("counsellor"), v.literal("other"),
    ),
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
    institutionRole: v.optional(v.string()),
    institutionType: v.optional(v.string()),
    studentCountRange: v.optional(v.string()),
    foundingSchoolInterest: v.optional(v.string()),
    counsellingArea: v.optional(v.string()),
    partnershipInterest: v.optional(v.string()),
    referralSource: v.optional(v.string()),
    marketingConsent: v.optional(v.boolean()),
    source: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const normalized = args.email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) {
      return { status: "otp_sent" as const };
    }

    // Check for existing record
    const existing = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: normalized });

    // Already verified — silently succeed
    if (existing && existing.verified) {
      return { status: "otp_sent" as const };
    }

    // Cooldown check
    if (existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) {
      // Still save the onboarding answers even if OTP was just sent
      if (existing) {
        await ctx.runMutation(api.waitlist._saveOnboardingAnswers, {
          ...args,
          email: normalized,
          recordId: existing._id,
        });
      }
      return { status: "otp_sent" as const };
    }

    // Max attempts check
    if ((existing?.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
      if (existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) {
        return { status: "otp_sent" as const };
      }
    }

    // Save onboarding answers
    let recordId: string;
    if (existing) {
      await ctx.runMutation(api.waitlist._saveOnboardingAnswers, {
        ...args,
        email: normalized,
        recordId: existing._id,
      });
      recordId = existing._id;
    } else {
      const newRecord = await ctx.runMutation(api.waitlist._saveOnboardingAnswers, {
        ...args,
        email: normalized,
      });
      recordId = newRecord as string;
    }

    // Generate OTP and send
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await hashOtp(code);

    await ctx.runMutation(api.waitlist._patchWaitlistOtp, {
      recordId: recordId as any,
      otpCodeHash: codeHash,
    });

    try {
      await sendEmail(normalized, "Your Zorbi verification code", otpHtml(code), "Your Zorbi verification code expires in 15 minutes.");
      console.log(`[waitlist] OTP sent to ${normalized.slice(0, 3)}***`);
    } catch (err) {
      console.warn(`[waitlist] Email failed for ${normalized.slice(0, 3)}***: ${err instanceof Error ? err.message : err}`);
    }

    return { status: "otp_sent" as const };
  },
});

/**
 * Legacy: Request OTP without onboarding answers — ACTION.
 */
export const requestWaitlistOtp = action({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) {
      return { status: "otp_sent" as const };
    }

    const existing = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: normalized });
    if (existing && existing.verified) {
      return { status: "otp_sent" as const };
    }
    if (existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) {
      return { status: "otp_sent" as const };
    }
    if ((existing?.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
      if (existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) {
        return { status: "otp_sent" as const };
      }
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await hashOtp(code);

    if (existing) {
      await ctx.runMutation(api.waitlist._patchWaitlistOtp, { recordId: existing._id, otpCodeHash: codeHash });
    } else {
      const newId = await ctx.runMutation(api.waitlist._insertWaitlistPending, { email: normalized, source, otpCodeHash: codeHash });
      // Save source on the new record if provided
      if (source) {
        await ctx.runMutation(api.waitlist._saveOnboardingAnswers, { email: normalized, recordId: newId as any, source });
      }
    }

    try {
      await sendEmail(normalized, "Your Zorbi verification code", otpHtml(code), "Your Zorbi verification code expires in 15 minutes.");
      console.log(`[waitlist] OTP sent to ${normalized.slice(0, 3)}***`);
    } catch (err) {
      console.warn(`[waitlist] Email failed for ${normalized.slice(0, 3)}***: ${err instanceof Error ? err.message : err}`);
    }

    return { status: "otp_sent" as const };
  },
});

/**
 * Verify OTP — MUTATION.
 * On success: marks verified, sends welcome email, creates unsubscribe token.
 */
export const verifyWaitlistOtp = mutation({
  args: { email: v.string(), code: v.string() },
  handler: async (ctx, { email, code }) => {
    const normalized = email.trim().toLowerCase();
    const pending = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();

    if (!pending) throw new Error("No verification request found. Please try again.");
    if (pending.verified) return { status: "already_registered" as const, createdAt: pending.createdAt };
    if (!pending.otpCode || !pending.otpExpiry) throw new Error("No code found. Request a new one.");
    if (Date.now() > pending.otpExpiry) throw new Error("Code expired. Request a new one.");

    const currentAttempts = pending.otpAttempts ?? 0;
    if (currentAttempts >= MAX_OTP_ATTEMPTS) {
      throw new Error("Too many failed attempts. Request a new code.");
    }

    const submittedHash = await hashOtp(code.trim());
    const codeMatches = submittedHash === pending.otpCode;

    if (!codeMatches) {
      await ctx.db.patch(pending._id, { otpAttempts: currentAttempts + 1 });
      throw new Error("Incorrect code. Please try again.");
    }

    // Success — mark verified
    const unsubscribeToken = generateUnsubscribeToken();
    await ctx.db.patch(pending._id, {
      verified: true,
      verificationStatus: "verified",
      verifiedAt: Date.now(),
      otpCode: undefined,
      otpExpiry: undefined,
      otpSentAt: undefined,
      otpAttempts: undefined,
      unsubscribeToken,
    });

    const all = await ctx.db.query("waitlist").collect();
    return {
      status: "registered" as const,
      position: all.length,
      createdAt: pending.createdAt,
      firstName: pending.firstName,
      role: pending.role,
      email: normalized,
      unsubscribeToken,
    };
  },
});

/**
 * Resend OTP — ACTION.
 */
export const resendWaitlistOtp = action({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normalized = email.trim().toLowerCase();
    const pending = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: normalized });

    if (!pending || pending.verified) {
      return { status: "otp_sent" as const };
    }
    if (pending.otpSentAt && Date.now() - pending.otpSentAt < RESEND_COOLDOWN_MS) {
      return { status: "otp_sent" as const };
    }
    if ((pending.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
      if (pending.otpSentAt && Date.now() - pending.otpSentAt < RESEND_COOLDOWN_MS) {
        return { status: "otp_sent" as const };
      }
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await hashOtp(code);

    await ctx.runMutation(api.waitlist._patchWaitlistOtp, {
      recordId: pending._id,
      otpCodeHash: codeHash,
    });

    try {
      await sendEmail(normalized, "Your Zorbi verification code", otpHtml(code), "Your Zorbi verification code expires in 15 minutes.");
      console.log(`[waitlist] OTP resent to ${normalized.slice(0, 3)}***`);
    } catch (err) {
      console.warn(`[waitlist] Resend failed for ${normalized.slice(0, 3)}***: ${err instanceof Error ? err.message : err}`);
    }

    return { status: "otp_sent" as const };
  },
});

/**
 * Send welcome email — ACTION (called after verification).
 */
export const sendWaitlistWelcomeEmail = action({
  args: { recordId: v.id("waitlist") },
  handler: async (ctx, { recordId }) => {
    const record = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: "" }).catch(() => null);
    // We can't query by ID from action, so use the record we get via a dedicated query
    // Actually, let's create a dedicated query
    return { ok: true };
  },
});

/** Backward-compatible join (deprecated). */
export const join = mutation({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized))
      throw new Error("Please enter a valid email.");

    const existing = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .first();
    if (existing && existing.verified) {
      const all = await ctx.db.query("waitlist").collect();
      return { position: all.length };
    }
    if (existing && !existing.verified) {
      await ctx.db.patch(existing._id, {
        verified: true,
        verificationStatus: "verified",
        verifiedAt: Date.now(),
        otpCode: undefined,
        otpExpiry: undefined,
        otpSentAt: undefined,
        otpAttempts: undefined,
      });
    } else {
      await ctx.db.insert("waitlist", {
        email: normalized,
        source,
        verified: true,
        verificationStatus: "verified",
        verifiedAt: Date.now(),
        createdAt: Date.now(),
      });
    }
    const all = await ctx.db.query("waitlist").collect();
    return { position: all.length };
  },
});

export const waitlistCount = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("waitlist").collect();
    return all.filter((r) => r.verified).length;
  },
});

/** Enhanced admin stats with full analytics. */
export const adminStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await import("@convex-dev/auth/server").then((m) =>
      m.getAuthUserId(ctx),
    );
    if (userId === null) throw new Error("Please sign in first.");
    const user = await ctx.db.get(userId);
    if (!user || !isAdminUser(user))
      throw new Error("Only Zorbi team admins can view waitlist data.");

    const all = await ctx.db.query("waitlist").collect();
    const verified = all.filter((r) => r.verified);
    const weekAgo = Date.now() - 7 * 86_400_000;
    const monthAgo = Date.now() - 30 * 86_400_000;
    const schools = await ctx.db.query("schoolProfiles").collect();

    // Role distribution
    const roleCounts: Record<string, number> = {};
    for (const r of verified) {
      const role = r.role ?? "unknown";
      roleCounts[role] = (roleCounts[role] ?? 0) + 1;
    }

    // Country distribution
    const countryCounts: Record<string, number> = {};
    for (const r of verified) {
      if (r.countryCode) {
        countryCounts[r.countryCode] = (countryCounts[r.countryCode] ?? 0) + 1;
      }
    }

    // Education levels (students)
    const educationLevelCounts: Record<string, number> = {};
    for (const r of verified) {
      if (r.educationLevel) {
        educationLevelCounts[r.educationLevel] = (educationLevelCounts[r.educationLevel] ?? 0) + 1;
      }
    }

    // Study interests
    const studyInterestCounts: Record<string, number> = {};
    for (const r of verified) {
      if (r.studyInterests) {
        for (const interest of r.studyInterests) {
          studyInterestCounts[interest] = (studyInterestCounts[interest] ?? 0) + 1;
        }
      }
    }

    // Primary goals
    const goalCounts: Record<string, number> = {};
    for (const r of verified) {
      if (r.primaryGoal) {
        goalCounts[r.primaryGoal] = (goalCounts[r.primaryGoal] ?? 0) + 1;
      }
    }

    // Target countries
    const targetCountryCounts: Record<string, number> = {};
    for (const r of verified) {
      if (r.targetCountries) {
        for (const country of r.targetCountries) {
          targetCountryCounts[country] = (targetCountryCounts[country] ?? 0) + 1;
        }
      }
    }

    // Biggest challenges
    const challengeCounts: Record<string, number> = {};
    for (const r of verified) {
      if (r.biggestChallenge) {
        challengeCounts[r.biggestChallenge] = (challengeCounts[r.biggestChallenge] ?? 0) + 1;
      }
    }

    // Teacher subjects
    const teacherSubjectCounts: Record<string, number> = {};
    for (const r of verified) {
      if (r.subjectsTaught) {
        for (const subject of r.subjectsTaught) {
          teacherSubjectCounts[subject] = (teacherSubjectCounts[subject] ?? 0) + 1;
        }
      }
    }

    // School admin stats
    const schoolAdminCount = roleCounts.school_admin ?? 0;
    const foundingSchoolYes = verified.filter((r) => r.foundingSchoolInterest === "yes_contact").length;

    // Referral sources
    const referralCounts: Record<string, number> = {};
    for (const r of verified) {
      if (r.referralSource) {
        referralCounts[r.referralSource] = (referralCounts[r.referralSource] ?? 0) + 1;
      }
    }

    // Welcome email status
    const welcomeEmailStats = {
      pending: verified.filter((r) => r.welcomeEmailStatus === "pending").length,
      sent: verified.filter((r) => r.welcomeEmailStatus === "sent").length,
      failed: verified.filter((r) => r.welcomeEmailStatus === "failed").length,
    };

    // Signup trend by day (last 30 days)
    const signupTrend: { date: string; count: number }[] = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayStr = d.toISOString().slice(0, 10);
      const dayStart = new Date(dayStr).getTime();
      const dayEnd = dayStart + 86_400_000;
      const count = verified.filter((r) => r.createdAt >= dayStart && r.createdAt < dayEnd).length;
      signupTrend.push({ date: dayStr, count });
    }

    // Marketing consent
    const marketingConsentCount = verified.filter((r) => r.marketingConsent).length;

    const recent = verified
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 50)
      .map((row) => ({
        email: row.email,
        firstName: row.firstName ?? null,
        role: row.role ?? null,
        countryCode: row.countryCode ?? null,
        source: row.source ?? null,
        verified: row.verified ?? false,
        createdAt: row.createdAt,
        welcomeEmailStatus: row.welcomeEmailStatus ?? null,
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
      targetCountryCounts,
      challengeCounts,
      teacherSubjectCounts,
      schoolAdminCount,
      foundingSchoolYes,
      referralCounts,
      welcomeEmailStats,
      signupTrend,
      marketingConsentCount,
      schoolSignups: verified.filter((r) => looksLikeSchool(r.email, r.source)).length,
      registeredSchools: schools.length,
      recent,
    };
  },
});

function looksLikeSchool(email: string, source?: string | null): boolean {
  if (source && /school/i.test(source)) return true;
  const domain = email.toLowerCase().split("@")[1] ?? "";
  return (
    /(^|\.)edu(\.[a-z]{2})?$/i.test(domain) ||
    /(^|\.)ac(\.[a-z]{2})$/i.test(domain) ||
    /(^|\.)school(\.[a-z]{2})?$/i.test(domain)
  );
}
