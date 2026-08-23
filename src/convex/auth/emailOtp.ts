import { Email } from "@convex-dev/auth/providers/Email";
import { RandomReader, generateRandomString } from "@oslojs/crypto/random";

/** Six-digit numeric verification code (OTP). */
export async function generateSixDigitToken(): Promise<string> {
  const random: RandomReader = {
    read(bytes: Uint8Array) {
      crypto.getRandomValues(bytes);
    },
  };
  return generateRandomString(random, "0123456789", 6);
}

/**
 * Send a Zorbi-branded verification code email.
 *
 * Email provider priority:
 *   1. VLY_INTEGRATION_KEY — uses the platform integration gateway via fetch
 *   2. FREEBUFF_EMAIL_API_KEY — uses the legacy auth.freebuff.app endpoint
 *
 * SECURITY: Never logs API keys, OTP codes, or tokens.
 * Logs provider status and HTTP status codes only.
 */
export async function sendZorbiVerificationEmail(
  email: string,
  token: string,
): Promise<void> {
  const vlyKey = process.env.VLY_INTEGRATION_KEY;
  const legacyKey = process.env.FREEBUFF_EMAIL_API_KEY;

  // --- Path 1: VLY integration gateway (platform auto-injected key) ---
  if (vlyKey) {
    try {
      const resp = await fetch("https://integrations.vly.ai/v1/email/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${vlyKey}`,
          "Content-Type": "application/json",
          "X-Vly-Version": "0.1.0",
        },
        body: JSON.stringify({
          to: [email],
          from: "noreply@project.freebuff.dev",
          subject: `Your Zorbi verification code: ${token}`,
          html: otpHtml(token),
          text: `Your Zorbi verification code is: ${token}. It expires in 15 minutes.`,
        }),
      });
      if (resp.ok) {
        console.log("[auth] Email sent via VLY integration gateway.");
        return;
      }
      const body = await resp.text().catch(() => "");
      console.warn(
        `[auth] VLY gateway returned HTTP ${resp.status}: ${body.slice(0, 200)}`,
      );
    } catch (err) {
      console.warn("[auth] VLY gateway request failed:", err);
    }
  }

  // --- Path 2: Legacy auth.freebuff.app endpoint ---
  if (legacyKey) {
    try {
      const resp = await fetch("https://auth.freebuff.app/send_otp", {
        method: "POST",
        headers: {
          "x-api-key": legacyKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ to: email, otp: token, appName: "Zorbi" }),
      });
      if (resp.ok) {
        console.log("[auth] Email sent via legacy freebuff gateway.");
        return;
      }
      const body = await resp.text().catch(() => "");
      console.warn(
        `[auth] Legacy gateway returned HTTP ${resp.status}: ${body.slice(0, 200)}`,
      );
    } catch (err) {
      console.warn("[auth] Legacy gateway request failed:", err);
    }
  }

  // --- Neither provider configured ---
  console.error(
    "[auth] No email provider configured. " +
      "VLY_INTEGRATION_KEY present: " +
      String(!!vlyKey) +
      ", FREEBUFF_EMAIL_API_KEY present: " +
      String(!!legacyKey),
  );
  throw new Error(
    "Email verification is temporarily unavailable. The email provider is not configured. Please contact support.",
  );
}

/** Minimal branded OTP email HTML. */
function otpHtml(code: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/></head><body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:480px;margin:40px auto;padding:32px;background:#fff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
  <h2 style="margin:0 0 8px;font-size:20px;color:#1e293b;">Zorbi AI</h2>
  <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Your sign-in verification code</p>
  <div style="text-align:center;padding:20px 0;">
    <span style="display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#4f46e5;font-family:monospace;">${code}</span>
  </div>
  <p style="margin:16px 0 0;font-size:13px;color:#94a3b8;text-align:center;">This code expires in 15 minutes. Do not share it with anyone.</p>
</div>
</body></html>`;
}

/** Password-less sign-in with a one-time email code. */
export const emailOtp = Email({
  id: "email-otp",
  maxAge: 60 * 15, // 15 minutes
  async generateVerificationToken() {
    return generateSixDigitToken();
  },
  async sendVerificationRequest({ identifier: email, token }) {
    await sendZorbiVerificationEmail(email, token);
  },
});

/** Forgot-password reset codes (Password provider `reset` option). */
export const passwordResetEmail = Email({
  id: "password-reset",
  maxAge: 60 * 15, // 15 minutes
  async generateVerificationToken() {
    return generateSixDigitToken();
  },
  async sendVerificationRequest({ identifier: email, token }) {
    await sendZorbiVerificationEmail(email, token);
  },
});

/** One-time email verification after password sign-up (Password `verify`). */
export const passwordVerifyEmail = Email({
  id: "password-verify",
  maxAge: 60 * 15, // 15 minutes
  async generateVerificationToken() {
    return generateSixDigitToken();
  },
  async sendVerificationRequest({ identifier: email, token }) {
    await sendZorbiVerificationEmail(email, token);
  },
});
