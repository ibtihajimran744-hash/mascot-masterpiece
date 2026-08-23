/**
 * Diagnostics — test email sending from actions.
 */
import { v } from "convex/values";
import { action, query } from "./_generated/server";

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
      resendKeyLength: process.env.RESEND_API_KEY?.length ?? 0,
    };
  },
});

/** Send a test email using the SAME from address as the production waitlist. */
export const testSendEmail = action({
  args: { to: v.string() },
  handler: async (_ctx, { to }) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return { ok: false, error: "RESEND_API_KEY is not set." };
    }

    console.log(`[diag] Sending test email to: ${to}`);
    console.log(`[diag] Using from: Zorbi AI <noreply@zorb.site>`);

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
          subject: "Zorbi test — OTP email verification",
          html: "<p>If you see this, Resend is working with your verified domain. 🎉</p>",
          text: "If you see this, Resend is working with your verified domain.",
        }),
      });

      const body = await resp.text();
      console.log(`[diag] Resend response: ${resp.status} ${body.slice(0, 300)}`);
      return { ok: resp.ok, status: resp.status, body: body.slice(0, 500) };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[diag] Fetch failed:`, msg);
      return { ok: false, error: msg };
    }
  },
});

/** Test the full waitlist flow manually. */
export const testWaitlistFlow = action({
  args: { email: v.string() },
  handler: async (_ctx, { email }) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return { ok: false, error: "No RESEND_API_KEY" };

    const code = "123456"; // test code
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Zorbi AI <onboarding@resend.dev>",
        to: [email],
        subject: `Your Zorbi verification code: ${code}`,
        html: `<p>Your code is <strong>${code}</strong></p>`,
        text: `Your code is ${code}`,
      }),
    });
    const body = await resp.text();
    return { ok: resp.ok, status: resp.status, body: body.slice(0, 500) };
  },
});
