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
 * Send a Zorbi-branded verification code email through the platform's
 * VLY integration gateway (auto-injected VLY_INTEGRATION_KEY).
 *
 * Falls back to the legacy FREEBUFF_EMAIL_API_KEY + auth.freebuff.app
 * endpoint if the VLY key is available via that path.
 *
 * SECURITY: Never logs API keys, OTP codes, or tokens.
 */
export async function sendZorbiVerificationEmail(
  email: string,
  token: string,
): Promise<void> {
  const vlyKey = process.env.VLY_INTEGRATION_KEY;
  const legacyKey = process.env.FREEBUFF_EMAIL_API_KEY;

  // --- Primary path: VLY integration SDK (auto-injected key) ---
  if (vlyKey) {
    try {
      // Dynamic import to avoid pulling the SDK into non-node contexts.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { createVlyIntegrations } = await import("@vly-ai/integrations");
      const vly = createVlyIntegrations({ deploymentToken: vlyKey });
      const result = await vly.email.send({
        to: email,
        subject: `Your Zorbi verification code: ${token}`,
        html: otpHtml(token),
        text: `Your Zorbi verification code is: ${token}. It expires in 15 minutes.`,
      });
      if (result.success) return;
      // VLY SDK returned a structured failure — fall through to legacy
      console.warn(
        "[auth] VLY email send returned non-success; trying legacy endpoint.",
      );
    } catch (err) {
      // VLY SDK unavailable or network error — fall through to legacy
      console.warn(
        "[auth] VLY email send failed, trying legacy endpoint.",
      );
    }
  }

  // --- Legacy path: auth.freebuff.app with FREEBUFF_EMAIL_API_KEY ---
  if (legacyKey) {
    try {
      const axios = (await import("axios")).default;
      const resp = await axios.post(
        "https://auth.freebuff.app/send_otp",
        { to: email, otp: token, appName: "Zorbi" },
        { headers: { "x-api-key": legacyKey } },
      );
      if (resp.status >= 200 && resp.status < 300) return;
      console.warn(
        `[auth] Legacy email gateway returned HTTP ${resp.status}.`,
      );
    } catch (err) {
      console.warn("[auth] Legacy email gateway request failed.", err);
    }
  }

  // --- Both paths exhausted ---
  console.error(
    "[auth] No email provider configured. Set VLY_INTEGRATION_KEY in the Convex Keys tab.",
  );
  throw new Error(
    "Email verification is temporarily unavailable. Please try again shortly or contact support.",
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
