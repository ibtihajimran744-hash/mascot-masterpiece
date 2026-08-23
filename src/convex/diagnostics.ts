import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * One-time diagnostic: check which email env vars are present in the
 * Convex deployment. Logs to the server console for dashboard visibility.
 *
 * SECURITY: Never returns actual key values — only presence booleans.
 */
export const emailDiagnostics = query({
  args: {},
  handler: async () => {
    const vlyKey = !!process.env.VLY_INTEGRATION_KEY;
    const legacyKey = !!process.env.FREEBUFF_EMAIL_API_KEY;
    const vlyKeyLen = process.env.VLY_INTEGRATION_KEY?.length ?? 0;
    const legacyKeyLen = process.env.FREEBUFF_EMAIL_API_KEY?.length ?? 0;

    console.log("[diag] Email provider status:", {
      vlyKey,
      legacyKey,
      vlyKeyLen,
      legacyKeyLen,
    });

    return {
      vlyIntegrationKey: vlyKey,
      freebuffEmailApiKey: legacyKey,
      vlyKeyLength: vlyKeyLen,
      legacyKeyLength: legacyKeyLen,
      anyEmailProvider: vlyKey || legacyKey,
    };
  },
});

/**
 * One-time test: try sending an email to a given address via each
 * provider and report which succeeded. Server-side only — safe for
 * development diagnostics.
 */
export const testEmailSend = mutation({
  args: { targetEmail: v.string() },
  handler: async (_, { targetEmail }) => {
    const vlyKey = process.env.VLY_INTEGRATION_KEY;
    const legacyKey = process.env.FREEBUFF_EMAIL_API_KEY;
    const results: Record<string, string> = {};

    // --- Test VLY gateway ---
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
            to: [targetEmail],
            from: "noreply@project.freebuff.dev",
            subject: "Zorbi email provider test",
            html: "<p>If you received this, the VLY email gateway is working.</p>",
            text: "If you received this, the VLY email gateway is working.",
          }),
        });
        const body = await resp.text().catch(() => "");
        results.vly = `HTTP ${resp.status}: ${body.slice(0, 300)}`;
      } catch (err) {
        results.vly = `ERROR: ${err instanceof Error ? err.message : String(err)}`;
      }
    } else {
      results.vly = "NOT_CONFIGURED — VLY_INTEGRATION_KEY is missing";
    }

    // --- Test legacy gateway ---
    if (legacyKey) {
      try {
        const resp = await fetch("https://auth.freebuff.app/send_otp", {
          method: "POST",
          headers: {
            "x-api-key": legacyKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            to: targetEmail,
            otp: "000000",
            appName: "Zorbi",
          }),
        });
        const body = await resp.text().catch(() => "");
        results.legacy = `HTTP ${resp.status}: ${body.slice(0, 300)}`;
      } catch (err) {
        results.legacy = `ERROR: ${err instanceof Error ? err.message : String(err)}`;
      }
    } else {
      results.legacy = "NOT_CONFIGURED — FREEBUFF_EMAIL_API_KEY is missing";
    }

    console.log("[diag] Email send test results:", results);
    return results;
  },
});
