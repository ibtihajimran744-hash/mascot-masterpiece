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
 * Send a Zorbi-branded verification code email via Resend.
 *
 * Requires the RESEND_API_KEY environment variable in the Convex deployment.
 * SECURITY: Never logs API keys or OTP codes.
 */
export async function sendZorbiVerificationEmail(
  email: string,
  token: string,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error(
      "[auth] RESEND_API_KEY is not set. Cannot send OTP email.",
    );
    throw new Error(
      "Email verification is temporarily unavailable. Please try again shortly or contact support.",
    );
  }

  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Zorbi AI <onboarding@resend.dev>",
        to: [email],
        subject: `Your Zorbi verification code: ${token}`,
        html: otpHtml(token),
        text: `Your Zorbi verification code is: ${token}. It expires in 15 minutes.`,
      }),
    });

    if (resp.ok) {
      console.log("[auth] OTP email sent successfully via Resend.");
      return;
    }

    const body = await resp.text().catch(() => "");
    console.error(
      `[auth] Resend API returned HTTP ${resp.status}: ${body.slice(0, 300)}`,
    );
    throw new Error(
      "Failed to send verification email. Please try again.",
    );
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Failed to send")) {
      throw error;
    }
    console.error("[auth] Resend request failed:", error);
    throw new Error(
      "Failed to send verification email. Please try again.",
    );
  }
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
