import { v } from "convex/values";
import { action, query } from "./_generated/server";

/**
 * Check which email env vars are present.
 * SECURITY: Only returns presence booleans, never actual key values.
 */
export const emailDiagnostics = query({
  args: {},
  handler: async () => {
    const vlyKey = !!process.env.VLY_INTEGRATION_KEY;
    const legacyKey = !!process.env.FREEBUFF_EMAIL_API_KEY;
    console.log("[diag] Email provider status:", { vlyKey, legacyKey });
    return {
      vlyIntegrationKey: vlyKey,
      freebuffEmailApiKey: legacyKey,
      anyEmailProvider: vlyKey || legacyKey,
    };
  },
});

/**
 * Test email sending via VLY gateway. Uses an ACTION (not mutation)
 * so fetch() is available — same context the auth:signIn action uses.
 */
export const testEmailSend = action({
  args: { targetEmail: v.string() },
  handler: async (_, { targetEmail }) => {
    const vlyKey = process.env.VLY_INTEGRATION_KEY;

    if (!vlyKey) {
      return {
        vly: "NOT_CONFIGURED — VLY_INTEGRATION_KEY is missing",
        result: "no_provider",
      };
    }

    try {
      console.log("[diag] Attempting VLY email send to:", targetEmail);
      const resp = await fetch("https://integrations.vly.ai/v1/email/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${vlyKey}`,
          "Content-Type": "application/json",
          "X-Vly-Version": "0.1.0",
        },
        body: JSON.stringify({
          to: [targetEmail],
          from: "noreply@project.freebuff.dev",
          subject: "Zorbi email test",
          html: "<p>Test email — if you see this, the VLY gateway works.</p>",
          text: "Test email — if you see this, the VLY gateway works.",
        }),
      });
      const body = await resp.text().catch(() => "");
      console.log("[diag] VLY gateway response:", resp.status, body.slice(0, 200));
      return { vly: `HTTP ${resp.status}: ${body.slice(0, 300)}`, result: resp.ok ? "success" : "failed" };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[diag] VLY gateway error:", msg);
      return { vly: `ERROR: ${msg}`, result: "error" };
    }
  },
});
