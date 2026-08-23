import { v } from "convex/values";
import { action, query } from "./_generated/server";

/**
 * Check which email env vars are present.
 */
export const emailDiagnostics = query({
  args: {},
  handler: async () => {
    return {
      vlyIntegrationKey: !!process.env.VLY_INTEGRATION_KEY,
      freebuffEmailApiKey: !!process.env.FREEBUFF_EMAIL_API_KEY,
      anyEmailProvider:
        !!process.env.VLY_INTEGRATION_KEY ||
        !!process.env.FREEBUFF_EMAIL_API_KEY,
    };
  },
});

/**
 * Test email sending via VLY gateway (action — fetch() is available).
 */
export const testEmailSend = action({
  args: { targetEmail: v.string() },
  handler: async (_, { targetEmail }) => {
    const vlyKey = process.env.VLY_INTEGRATION_KEY;
    if (!vlyKey) {
      return { vly: "NOT_CONFIGURED", result: "no_provider" as const };
    }

    const email = targetEmail.trim();
    console.log("[diag] Sending test email to:", email);

    // Try sending `to` as a plain string (not an array) — the gateway
    // validation error suggests the array format may not be accepted.
    try {
      const resp = await fetch("https://integrations.vly.ai/v1/email/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${vlyKey}`,
          "Content-Type": "application/json",
          "X-Vly-Version": "0.1.0",
        },
        body: JSON.stringify({
          to: email,
          from: "noreply@project.freebuff.dev",
          subject: "Zorbi email test",
          html: "<p>Test email — if you see this, the VLY gateway works.</p>",
          text: "Test email — if you see this, the VLY gateway works.",
        }),
      });
      const body = await resp.text().catch(() => "");
      console.log("[diag] VLY response:", resp.status, body.slice(0, 300));
      return {
        vly: `HTTP ${resp.status}: ${body.slice(0, 400)}`,
        result: resp.ok ? "success" : "failed",
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[diag] VLY error:", msg);
      return { vly: `ERROR: ${msg}`, result: "error" as const };
    }
  },
});
