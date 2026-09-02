/**
 * Zorbi waitlist with email OTP verification and welcome-email pipeline.
 *
 * SECURITY:
 * - OTPs are SHA-256 hashed before database storage
 * - from: Zorbi <login@mail.zorbi.site> (OTP)
 * - Welcome emails from: Zorbi <welcome@mail.zorbi.site>
 * - Welcome email is scheduled via ctx.scheduler.runAfter from the mutation
 * - Admin retry requires authenticated platform_admin
 */

import { v } from "convex/values";
import { query, action, mutation } from "./_generated/server";
import { api } from "./_generated/api";
import { isAdminUser } from "../lib/admin";
import { requirePlatformAdmin } from "./lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const OTP_EXPIRY_MS = 15 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const CONSENT_POLICY_VERSION = "2024-01";

/* ------------------------------------------------------------------ */
/* OTP hashing                                                         */
/* ------------------------------------------------------------------ */

async function hashOtp(code: string): Promise<string> {
  const data = new TextEncoder().encode(code);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

function generateUnsubscribeToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/* ------------------------------------------------------------------ */
/* Email HTML                                                          */
/* ------------------------------------------------------------------ */

function otpHtml(code: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/></head><body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:480px;margin:40px auto;padding:32px;background:#fff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
  <h2 style="margin:0 0 8px;font-size:20px;color:#1e293b;">Zorbi</h2>
  <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Your verification code</p>
  <div style="text-align:center;padding:20px 0;">
    <span style="display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#4f46e5;font-family:monospace;">${code}</span>
  </div>
  <p style="margin:16px 0 0;font-size:13px;color:#94a3b8;text-align:center;">This code expires in 15 minutes. Do not share it with anyone.</p>
</div>
</body></html>`;
}

function roleText(role: string): string {
  const map: Record<string, string> = {
    student: "We'll keep you updated as Zorbi develops new ways to support learning, scholarship discovery and academic opportunities.",
    parent: "We'll keep you updated as Zorbi develops tools that help families support their children's learning and discover reliable academic opportunities.",
    teacher: "We'll keep you updated as Zorbi develops tools for quizzes, student engagement, progress and opportunity awareness.",
    school_admin: "We'll keep you updated about Zorbi's Founding School Program and the tools being developed for institutions, teachers and students.",
    counsellor: "We'll keep you updated as Zorbi develops new ways to connect students with reliable academic guidance and opportunities.",
    other: "We'll keep you updated as Zorbi develops new tools for students, educators and institutions.",
  };
  return map[role] ?? map.other;
}

function welcomeEmailHtml(
  firstName: string,
  role: string,
  unsubscribeUrl: string,
  foundingPartner = false,
): string {
  const logoUrl = "https://zorbi.site/icon-512.png";
  const rt = roleText(role);
  const year = new Date().getFullYear();
  const foundingPartnerCopy = foundingPartner
    ? `<p style="margin:0 0 16px;font-size:15px;color:#374151;line-height:1.6;"><strong>Your Founding Partner status has also been confirmed.</strong> We'll contact you with the next steps for your institution.</p>`
    : "";
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head><body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:600px;margin:0 auto;padding:40px 20px;">
  <div style="text-align:center;margin-bottom:32px;">
    <img src="${logoUrl}" alt="Zorbi" width="64" height="64" style="border-radius:14px;" onerror="this.style.display='none';this.nextElementSibling.style.display='inline'" />
    <span style="display:none;font-size:28px;font-weight:700;color:#4f46e5;">Zorbi</span>
  </div>
  <div style="background:#ffffff;border-radius:12px;border:1px solid #e5e7eb;padding:40px 36px;">
    <h1 style="margin:0 0 20px;font-size:22px;font-weight:700;color:#111827;">
      You're officially on the Zorbi waitlist
    </h1>
    <p style="margin:0 0 16px;font-size:15px;color:#374151;line-height:1.6;">
      Hi ${firstName},
    </p>
    <p style="margin:0 0 16px;font-size:15px;color:#374151;line-height:1.6;">
      Your email has been verified and your place on the Zorbi waitlist is confirmed.
    </p>
    ${foundingPartnerCopy}
    <p style="margin:0 0 16px;font-size:15px;color:#374151;line-height:1.6;">
      Zorbi is being built to help students stay consistent, discover valuable opportunities and take clearer steps toward their academic goals.
    </p>
    <p style="margin:0 0 24px;font-size:15px;color:#374151;line-height:1.6;">
      ${rt}
    </p>
    <div style="background:#f9fafb;border-radius:8px;padding:20px 24px;margin-bottom:28px;">
      <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#111827;">What happens next</p>
      <p style="margin:0 0 8px;font-size:14px;color:#4b5563;line-height:1.5;">&#8226; We'll contact you when meaningful Zorbi updates are ready.</p>
      <p style="margin:0 0 8px;font-size:14px;color:#4b5563;line-height:1.5;">&#8226; You'll receive early-access announcements.</p>
      <p style="margin:0;font-size:14px;color:#4b5563;line-height:1.5;">&#8226; If you opted in, we'll share relevant scholarship and opportunity updates.</p>
    </div>
    <div style="text-align:center;margin-bottom:28px;">
      <a href="https://zorbi.site" style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 32px;border-radius:8px;">Visit Zorbi</a>
    </div>
    <p style="margin:0;font-size:14px;color:#6b7280;line-height:1.6;text-align:center;">
      Welcome to Zorbi. We're glad you're early.<br/>The Zorbi Team
    </p>
  </div>
  <div style="text-align:center;padding:24px 0 0;">
    <p style="margin:0 0 8px;font-size:12px;color:#9ca3af;">
      You received this email because you verified this address while joining the Zorbi waitlist.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">
      <a href="https://zorbi.site" style="color:#6b7280;text-decoration:underline;">zorbi.site</a>
      &nbsp;&middot;&nbsp;
      <a href="https://zorbi.site/privacy" style="color:#6b7280;text-decoration:underline;">Privacy Policy</a>
      &nbsp;&middot;&nbsp;
      <a href="mailto:support@zorbi.site" style="color:#6b7280;text-decoration:underline;">Support</a>
      &nbsp;&middot;&nbsp;
      <a href="${unsubscribeUrl}" style="color:#6b7280;text-decoration:underline;">Preferences</a>
    </p>
    <p style="margin:8px 0 0;font-size:11px;color:#d1d5db;">&copy; ${year} Zorbi. All rights reserved.</p>
  </div>
</div>
</body></html>`;
}

function welcomeEmailPlainText(
  firstName: string,
  role: string,
  foundingPartner = false,
): string {
  const foundingPartnerCopy = foundingPartner
    ? "\nYour Founding Partner status has also been confirmed. We'll contact you with the next steps for your institution.\n"
    : "";
  return `Hi ${firstName},

Your email has been verified and your place on the Zorbi waitlist is confirmed.
${foundingPartnerCopy}

Zorbi is being built to help students stay consistent, discover valuable opportunities and take clearer steps toward their academic goals.

${roleText(role)}

What happens next
- We'll contact you when meaningful Zorbi updates are ready.
- You'll receive early-access announcements.
- If you opted in, we'll share relevant scholarship and opportunity updates.

Visit Zorbi: https://zorbi.site

Welcome to Zorbi. We're glad you're early.
The Zorbi Team

---
You received this email because you verified this address while joining the Zorbi waitlist.
Privacy Policy: https://zorbi.site/privacy
Support: mailto:support@zorbi.site
Preferences/Unsubscribe: https://zorbi.site
© ${new Date().getFullYear()} Zorbi. All rights reserved.`;
}

/* ------------------------------------------------------------------ */
/* Resend helpers                                                      */
/* ------------------------------------------------------------------ */

async function sendResend(to: string, subject: string, html: string, text: string, replyTo?: string): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { ok: false, error: "Email service not configured" };
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Zorbi <welcome@mail.zorbi.site>",
      reply_to: replyTo,
      to: [to],
      subject,
      html,
      text,
    }),
  });
  if (!resp.ok) {
    const body = await resp.text().catch(() => "");
    console.error(`[waitlist] Resend HTTP ${resp.status}: ${body.slice(0, 200)}`);
    return { ok: false, error: `HTTP ${resp.status}` };
  }
  const data = await resp.json() as { id?: string };
  return { ok: true, messageId: data.id };
}

async function sendWelcomeEmail(
  to: string,
  firstName: string,
  role: string,
  unsubscribeToken: string,
  foundingPartner = false,
): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const url = `https://zorbi.site/unsubscribe?token=${unsubscribeToken}`;
  const subject = foundingPartner
    ? "Your Zorbi waitlist and Founding Partner status are confirmed"
    : "You're officially on the Zorbi waitlist";
  return sendResend(
    to,
    subject,
    welcomeEmailHtml(firstName, role, url, foundingPartner),
    welcomeEmailPlainText(firstName, role, foundingPartner),
    "support@zorbi.site",
  );
}

async function sendOtpEmail(to: string, code: string): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  return sendResend(to, "Your Zorbi verification code", otpHtml(code), "Your Zorbi verification code expires in 15 minutes.");
}

/* ------------------------------------------------------------------ */
/* Internal mutations                                                  */
/* ------------------------------------------------------------------ */

export const _findWaitlistByEmail = mutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    return await ctx.db.query("waitlist").withIndex("by_email", (q) => q.eq("email", email)).first();
  },
});

export const _findWaitlistById = query({
  args: { recordId: v.id("waitlist") },
  handler: async (ctx, { recordId }) => {
    return await ctx.db.get(recordId);
  },
});

export const _saveOnboardingAnswers = mutation({
  args: {
    email: v.string(),
    firstName: v.optional(v.string()),
    role: v.optional(v.union(v.literal("student"), v.literal("parent"), v.literal("teacher"), v.literal("school_admin"), v.literal("counsellor"), v.literal("other"))),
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
      institutionWebsite: args.institutionWebsite?.trim().slice(0, 200) || undefined,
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
    return await ctx.db.insert("waitlist", { email: args.email, source: args.source, verified: false, createdAt: Date.now(), ...data });
  },
});

export const _patchWaitlistOtp = mutation({
  args: { recordId: v.id("waitlist"), otpCodeHash: v.string() },
  handler: async (ctx, { recordId, otpCodeHash }) => {
    await ctx.db.patch(recordId, { otpCode: otpCodeHash, otpExpiry: Date.now() + OTP_EXPIRY_MS, otpSentAt: Date.now(), otpAttempts: 0 });
  },
});

export const _insertWaitlistPending = mutation({
  args: { email: v.string(), source: v.optional(v.string()), otpCodeHash: v.string() },
  handler: async (ctx, { email, source, otpCodeHash }) => {
    return await ctx.db.insert("waitlist", { email, source, verified: false, otpCode: otpCodeHash, otpExpiry: Date.now() + OTP_EXPIRY_MS, otpSentAt: Date.now(), otpAttempts: 0, createdAt: Date.now() });
  },
});

export const _patchWelcomeEmail = mutation({
  args: { recordId: v.id("waitlist"), status: v.union(v.literal("pending"), v.literal("sent"), v.literal("failed")), messageId: v.optional(v.string()), errorDetail: v.optional(v.string()) },
  handler: async (ctx, { recordId, status, messageId, errorDetail }) => {
    const update: Record<string, unknown> = { welcomeEmailStatus: status, lastWelcomeEmailAttempt: Date.now() };
    if (status === "sent" && messageId) { update.welcomeEmailSentAt = Date.now(); update.welcomeEmailMessageId = messageId; }
    if (status === "failed" && errorDetail) { update.welcomeEmailError = errorDetail; }
    await ctx.db.patch(recordId, update);
  },
});

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/** Submit onboarding + request OTP. */
export const submitWaitlistOnboarding = action({
  args: {
    email: v.string(), firstName: v.string(),
    role: v.union(v.literal("student"), v.literal("parent"), v.literal("teacher"), v.literal("school_admin"), v.literal("counsellor"), v.literal("other")),
    countryCode: v.optional(v.string()), city: v.optional(v.string()), educationLevel: v.optional(v.string()),
    classOrYear: v.optional(v.string()), ageRange: v.optional(v.string()), studyInterests: v.optional(v.array(v.string())),
    primaryGoal: v.optional(v.string()), targetCountries: v.optional(v.array(v.string())), biggestChallenge: v.optional(v.string()),
    childEducationLevel: v.optional(v.string()), subjectsTaught: v.optional(v.array(v.string())), educationLevelsTaught: v.optional(v.array(v.string())),    institutionName: v.optional(v.string()), institutionWebsite: v.optional(v.string()), institutionRole: v.optional(v.string()), institutionType: v.optional(v.string()),
    studentCountRange: v.optional(v.string()), foundingSchoolInterest: v.optional(v.string()),
    counsellingArea: v.optional(v.string()), partnershipInterest: v.optional(v.string()), referralSource: v.optional(v.string()), marketingConsent: v.optional(v.boolean()), source: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const normalized = args.email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) return { status: "otp_sent" as const };
    const existing = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: normalized });
    if (existing && existing.verified) return { status: "otp_sent" as const };
    if (existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) {
      if (existing) await ctx.runMutation(api.waitlist._saveOnboardingAnswers, { ...args, email: normalized, recordId: existing._id });
      return { status: "otp_sent" as const };
    }
    if ((existing?.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
      if (existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) return { status: "otp_sent" as const };
    }
    let recordId: string;
    if (existing) { await ctx.runMutation(api.waitlist._saveOnboardingAnswers, { ...args, email: normalized, recordId: existing._id }); recordId = existing._id; }
    else { recordId = (await ctx.runMutation(api.waitlist._saveOnboardingAnswers, { ...args, email: normalized })) as string; }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await hashOtp(code);
    await ctx.runMutation(api.waitlist._patchWaitlistOtp, { recordId: recordId as any, otpCodeHash: codeHash });
    try { await sendOtpEmail(normalized, code); } catch { /* logged inside sendOtpEmail */ }
    return { status: "otp_sent" as const };
  },
});

/** Legacy OTP request. */
export const requestWaitlistOtp = action({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) return { status: "otp_sent" as const };
    const existing = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: normalized });
    if (existing && existing.verified) return { status: "otp_sent" as const };
    if (existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) return { status: "otp_sent" as const };
    if ((existing?.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS && existing?.otpSentAt && Date.now() - existing.otpSentAt < RESEND_COOLDOWN_MS) return { status: "otp_sent" as const };
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await hashOtp(code);
    if (existing) { await ctx.runMutation(api.waitlist._patchWaitlistOtp, { recordId: existing._id, otpCodeHash: codeHash }); }
    else { const newId = await ctx.runMutation(api.waitlist._insertWaitlistPending, { email: normalized, source, otpCodeHash: codeHash }); if (source) await ctx.runMutation(api.waitlist._saveOnboardingAnswers, { email: normalized, recordId: newId as any, source }); }
    try { await sendOtpEmail(normalized, code); } catch { /* logged */ }
    return { status: "otp_sent" as const };
  },
});

/**
 * Verify OTP — MUTATION.
 * On success: marks verified, sets welcomeEmailStatus: "pending",
 * then schedules the welcome-email action via ctx.scheduler.runAfter.
 */
export const verifyWaitlistOtp = mutation({
  args: { email: v.string(), code: v.string() },
  handler: async (ctx, { email, code }) => {
    const normalized = email.trim().toLowerCase();
    const pending = await ctx.db.query("waitlist").withIndex("by_email", (q) => q.eq("email", normalized)).first();
    if (!pending) throw new Error("No verification request found. Please try again.");
    if (pending.verified) return { status: "already_registered" as const, createdAt: pending.createdAt };
    if (!pending.otpCode || !pending.otpExpiry) throw new Error("No code found. Request a new one.");
    if (Date.now() > pending.otpExpiry) throw new Error("Code expired. Request a new one.");
    if ((pending.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) throw new Error("Too many failed attempts. Request a new code.");

    const submittedHash = await hashOtp(code.trim());
    if (submittedHash !== pending.otpCode) {
      await ctx.db.patch(pending._id, { otpAttempts: (pending.otpAttempts ?? 0) + 1 });
      throw new Error("Incorrect code. Please try again.");
    }

    // Success: mark verified, invalidate OTP, set welcome email pending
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
      welcomeEmailStatus: "pending",
    });

    // Schedule welcome email via action (mutations cannot use fetch)
    ctx.scheduler.runAfter(0, api.waitlist.sendWaitlistWelcomeEmail, { recordId: pending._id });

    const all = await ctx.db.query("waitlist").collect();
    return { status: "registered" as const, position: all.length, createdAt: pending.createdAt, firstName: pending.firstName, role: pending.role, email: normalized, unsubscribeToken };
  },
});

/** Resend OTP. */
export const resendWaitlistOtp = action({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normalized = email.trim().toLowerCase();
    const pending = await ctx.runMutation(api.waitlist._findWaitlistByEmail, { email: normalized });
    if (!pending || pending.verified) return { status: "otp_sent" as const };
    if (pending.otpSentAt && Date.now() - pending.otpSentAt < RESEND_COOLDOWN_MS) return { status: "otp_sent" as const };
    if ((pending.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS && pending.otpSentAt && Date.now() - pending.otpSentAt < RESEND_COOLDOWN_MS) return { status: "otp_sent" as const };
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    await ctx.runMutation(api.waitlist._patchWaitlistOtp, { recordId: pending._id, otpCodeHash: await hashOtp(code) });
    try { await sendOtpEmail(normalized, code); } catch { /* logged */ }
    return { status: "otp_sent" as const };
  },
});

/**
 * Send welcome email — ACTION.
 * Called by scheduler after verification. Idempotent: checks welcomeEmailStatus.
 */
export const sendWaitlistWelcomeEmail = action({
  args: { recordId: v.id("waitlist") },
  handler: async (ctx, { recordId }): Promise<{ ok: boolean; messageId?: string }> => {
    // Load record via query
    const record = await ctx.runQuery(api.waitlist._findWaitlistById, { recordId });
    if (!record) { console.error(`[waitlist] Welcome email: record ${recordId} not found`); return { ok: false }; }
    if (!record.verified) { console.warn(`[waitlist] Welcome email: record not verified`); return { ok: false }; }
    // Idempotency: skip if already sent
    if (record.welcomeEmailStatus === "sent" || record.welcomeEmailSentAt) { return { ok: true, messageId: record.welcomeEmailMessageId }; }
    // Only send if pending (first attempt or retry after failure)
    if (record.welcomeEmailStatus !== "pending" && record.welcomeEmailStatus !== "failed") { return { ok: false }; }

    const result = await sendWelcomeEmail(
      record.email,
      record.firstName ?? "there",
      record.role ?? "other",
      record.unsubscribeToken ?? "",
      record.foundingPartnerStatus === "approved",
    );
    if (result.ok && result.messageId) {
      await ctx.runMutation(api.waitlist._patchWelcomeEmail, { recordId, status: "sent", messageId: result.messageId });
      console.log(`[waitlist] Welcome email sent to ${record.email.slice(0, 3)}*** — id: ${result.messageId}`);
    } else {
      await ctx.runMutation(api.waitlist._patchWelcomeEmail, { recordId, status: "failed", errorDetail: result.error ?? "unknown" });
      console.error(`[waitlist] Welcome email failed for ${record.email.slice(0, 3)}***: ${result.error}`);
    }
    return result;
  },
});

/**
 * Admin retry welcome email — ACTION.
 * Requires platform_admin. Only retries records with status "failed" or null/"pending" that are verified.
 */
export const adminRetryWelcomeEmail = action({
  args: { recordId: v.id("waitlist") },
  handler: async (ctx, { recordId }): Promise<{ ok: boolean; messageId?: string }> => {
    const { getAuthUserId } = await import("@convex-dev/auth/server");
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Authentication required.");
    const isAdmin = await ctx.runMutation(api.waitlist._checkAdmin, { userId });
    if (!isAdmin) throw new Error("Platform admin authorization required.");

    const record = await ctx.runQuery(api.waitlist._findWaitlistById, { recordId });
    if (!record) throw new Error("Record not found.");
    if (!record.verified) throw new Error("Record is not verified.");
    if (record.welcomeEmailStatus === "sent" && record.welcomeEmailSentAt) throw new Error("Welcome email already sent.");

    const result = await sendWelcomeEmail(
      record.email,
      record.firstName ?? "there",
      record.role ?? "other",
      record.unsubscribeToken ?? "",
      record.foundingPartnerStatus === "approved",
    );
    if (result.ok && result.messageId) {
      await ctx.runMutation(api.waitlist._patchWelcomeEmail, { recordId, status: "sent", messageId: result.messageId });
      return { ok: true, messageId: result.messageId };
    } else {
      await ctx.runMutation(api.waitlist._patchWelcomeEmail, { recordId, status: "failed", errorDetail: result.error ?? "unknown" });
      throw new Error(`Email send failed: ${result.error}`);
    }
  },
});

export const _checkAdmin = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    return isAdminUser(user);
  },
});

/** Backward-compatible join. */
export const join = mutation({
  args: { email: v.string(), source: v.optional(v.string()) },
  handler: async (ctx, { email, source }) => {
    const normalized = email.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_RE.test(normalized)) throw new Error("Please enter a valid email.");
    const existing = await ctx.db.query("waitlist").withIndex("by_email", (q) => q.eq("email", normalized)).first();
    if (existing && existing.verified) { const all = await ctx.db.query("waitlist").collect(); return { position: all.length }; }
    if (existing) { await ctx.db.patch(existing._id, { verified: true, verificationStatus: "verified", verifiedAt: Date.now(), otpCode: undefined, otpExpiry: undefined, otpSentAt: undefined, otpAttempts: undefined }); }
    else { await ctx.db.insert("waitlist", { email: normalized, source, verified: true, verificationStatus: "verified", verifiedAt: Date.now(), createdAt: Date.now() }); }
    const all = await ctx.db.query("waitlist").collect();
    return { position: all.length };
  },
});

export const waitlistCount = query({ args: {}, handler: async (ctx) => { const all = await ctx.db.query("waitlist").collect(); return all.filter((r) => r.verified).length; } });

/** Enhanced admin stats. */
export const adminStats = query({
  args: {},
  handler: async (ctx) => {
    const { getAuthUserId } = await import("@convex-dev/auth/server");
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Please sign in first.");
    const user = await ctx.db.get(userId);
    if (!user || !isAdminUser(user)) throw new Error("Only Zorbi team admins can view waitlist data.");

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
      const role = r.role ?? "unknown"; roleCounts[role] = (roleCounts[role] ?? 0) + 1;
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
      total: verified.length, totalAll: all.length,
      pending: all.filter((r) => !r.verified).length,
      thisWeek: verified.filter((r) => r.createdAt >= weekAgo).length,
      thisMonth: verified.filter((r) => r.createdAt >= monthAgo).length,
      verificationRate: all.length > 0 ? Math.round((verified.length / all.length) * 100) : 0,
      roleCounts, countryCounts, educationLevelCounts, studyInterestCounts, goalCounts, challengeCounts, teacherSubjectCounts, referralCounts,
      schoolAdminCount: roleCounts.school_admin ?? 0,
      foundingSchoolYes: verified.filter((r) => r.foundingSchoolInterest === "yes_contact").length,
      welcomeEmailStats,
      schoolSignups: verified.filter((r) => looksLikeSchool(r.email, r.source)).length,
      registeredSchools: schools.length,
      recent,
    };
  },
});

/**
 * Platform-admin list of waitlist records.
 *
 * This deliberately returns onboarding answers but never returns OTP hashes
 * or unsubscribe tokens. The frontend guard is only a UX layer; this query
 * performs the real authorization check on the server.
 */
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

/**
 * Verify a pending waitlist record and queue its confirmation email.
 * A founding-partner approval is explicit and separate from email
 * verification so ordinary students are not accidentally labelled partners.
 */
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
      record.role === "school_admin" ||
      record.foundingSchoolInterest === "yes_contact";

    if (record.verified) {
      // Email OTP verification may complete before an admin reviews an
      // institution applicant. Allow the separate partner approval step and
      // send the updated confirmation email once it is approved.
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

    if (
      approvingFoundingPartner &&
      !institutionApplicant
    ) {
      throw new Error(
        "Only an institution applicant who requested the founding-school program can be approved as a founding partner.",
      );
    }

    const now = Date.now();
    const foundingPartnerStatus = approvingFoundingPartner
      ? "approved"
      : record.foundingPartnerStatus ?? "none";

    await ctx.db.patch(record._id, {
      verified: true,
      verificationStatus: "verified",
      verifiedAt: now,
      otpCode: undefined,
      otpExpiry: undefined,
      otpSentAt: undefined,
      otpAttempts: undefined,
      unsubscribeToken: record.unsubscribeToken ?? generateUnsubscribeToken(),
      welcomeEmailStatus: "pending",
      foundingPartnerStatus,
      adminReviewedAt: now,
      adminReviewedBy: userId,
      adminReviewNote: args.note?.trim().slice(0, 500) || undefined,
      updatedAt: now,
    });

    await ctx.db.insert("schoolAuditLog", {
      actorUserId: userId,
      action: approvingFoundingPartner
        ? "waitlist_verified_and_founding_partner_approved"
        : "waitlist_verified",
      details: `Waitlist record ${record._id} for ${record.email.slice(0, 3)}***`,
      createdAt: now,
    });

    ctx.scheduler.runAfter(0, api.waitlist.sendWaitlistWelcomeEmail, {
      recordId: record._id,
    });

    return {
      ok: true,
      status: "verified" as const,
      foundingPartnerStatus,
    };
  },
});

function looksLikeSchool(email: string, source?: string | null): boolean {
  if (source && /school/i.test(source)) return true;
  const domain = email.toLowerCase().split("@")[1] ?? "";
  return /(^|\.)edu(\.[a-z]{2})?$/i.test(domain) || /(^|\.)ac(\.[a-z]{2})$/i.test(domain) || /(^|\.)school(\.[a-z]{2})?$/i.test(domain);
}
