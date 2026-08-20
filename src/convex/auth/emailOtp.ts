import { Email } from "@convex-dev/auth/providers/Email";
import axios from "axios";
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
 * Send a Zorbi-branded verification code email through the freebuff email
 * gateway. Used by every email-based auth flow (sign-in OTP, password
 * reset codes, and one-time email verification after password sign-up) so
 * the messages always read "Sign in to Zorbi".
 */
export async function sendZorbiVerificationEmail(
  email: string,
  token: string,
): Promise<void> {
  try {
    await axios.post(
      "https://auth.freebuff.app/send_otp",
      {
        to: email,
        otp: token,
        // The product is Zorbi. Sent explicitly so the verification
        // email reads "Sign in to Zorbi" instead of inheriting the
        // platform project name (e.g. "mascot masterpiece").
        appName: "Zorbi",
      },
      {
        headers: {
          "x-api-key": process.env.FREEBUFF_EMAIL_API_KEY ?? "",
        },
      },
    );
  } catch (error) {
    throw new Error(JSON.stringify(error));
  }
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
