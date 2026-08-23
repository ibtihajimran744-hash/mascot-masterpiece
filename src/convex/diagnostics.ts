/**
 * Diagnostics — test email sending and scheduler from actions.
 * These are safe to leave in production (read-only or single-test).
 */
import { v } from "convex/values";
import { action, query } from "./_generated/server";
import { isAdminUser } from "../lib/admin";

/** Check which email provider keys exist. */
export const emailProvider = query({
  args: {},
  handler: async () => {
    const hasResend = !!process.env.RESEND_API_KEY;
    const hasFreebuff = !!process.env.FREEBUFF_EMAIL_API_KEY;
    return {
      resendApiKey: hasResend,
      freebuffApiKey: hasFreebuff,
      anyProvider: hasResend || hasFreebuff,
    };
  },
});

/** Send a test email via Resend — ACTION so fetch() works. */
export const testSendEmail = action({
  args: { to: v.string() },
  handler: async (_ctx, { to }) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return { ok: false, error: "RESEND_API_KEY is not set in environment." };
    }

    console.log(`[diag] Attempting to send test email to: ${to}`);
    console.log(`[diag] RESEND_API_KEY length: ${apiKey.length}`);

    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Zorbi AI <onboarding@resend.dev>",
          to: [to],
          subject: "Zorbi test email",
          html: "<p>This is a test email from Zorbi.</p>",
          text: "This is a test email from Zorbi.",
        }),
      });

      const body = await resp.text();
      console.log(`[diag] Resend response: ${resp.status} ${body.slice(0, 200)}`);

      if (resp.ok) {
        return { ok: true, status: resp.status };
      }
      return { ok: false, status: resp.status, error: body.slice(0, 300) };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[diag] Resend fetch failed:`, msg);
      return { ok: false, error: msg };
    }
  },
});
