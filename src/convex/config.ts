import { query } from "./_generated/server";

/**
 * Server-side feature configuration checks.
 * Each query checks whether the required env var is set and returns a boolean.
 * The UI uses these to disable features that aren't wired up yet.
 */
export const features = query({
  args: {},
  handler: async () => {
    return {
      aiChat: !!process.env.DEEPSEEK_API_KEY,
      // Whether OTP / verification emails can be sent.
      // VLY_INTEGRATION_KEY is auto-injected by the platform.
      emailProvider:
        !!process.env.VLY_INTEGRATION_KEY ||
        !!process.env.FREEBUFF_EMAIL_API_KEY,
    };
  },
});
