// THIS FILE IS READ ONLY. Do not touch this file unless you are correctly adding a new auth provider in accordance to the vly auth documentation

import { convexAuth } from "@convex-dev/auth/server";
import { Anonymous } from "@convex-dev/auth/providers/Anonymous";
import { Password } from "@convex-dev/auth/providers/Password";
import {
  emailOtp,
  passwordResetEmail,
  passwordVerifyEmail,
} from "./auth/emailOtp";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    emailOtp,
    Anonymous,
    Password({
      id: "password",
      // Friendly, sensible password policy. Hashed with Scrypt by Convex
      // Auth — plaintext passwords are never stored or sent to the client.
      validatePasswordRequirements(password) {
        if (!password || password.length < 8) {
          throw new Error("Password must be at least 8 characters.");
        }
      },
      // Normalize the email to lowercase so the same address always maps to
      // the same account. A returning user's profile — including completed
      // onboarding, XP and role — is the source of truth and is never
      // duplicated by logging in again.
      profile(params) {
        const email =
          typeof params.email === "string"
            ? params.email.trim().toLowerCase()
            : "";
        const name =
          typeof params.name === "string" ? params.name.trim() : "";
        return {
          email,
          ...(name ? { name } : {}),
        };
      },
      // One-time verification after sign-up, and reset codes for
      // "Forgot password?" — delivered by the same Zorbi-branded email
      // gateway as the sign-in OTP.
      reset: passwordResetEmail,
      verify: passwordVerifyEmail,
    }),
  ],
});
