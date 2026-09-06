"use node";

import { v } from "convex/values";
import { internalAction } from "./_generated/server";

function escapeHtml(value: string): string {
  return value.replace(/[&<>'\"]/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;",
  })[char] ?? char);
}

export const sendStatusEmail = internalAction({
  args: {
    email: v.string(),
    name: v.string(),
    status: v.union(v.literal("verified"), v.literal("rejected")),
    role: v.string(),
  },
  handler: async (_ctx, args) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return { ok: false, reason: "RESEND_API_KEY is not configured" };

    const verified = args.status === "verified";
    const safeName = escapeHtml(args.name);
    const schoolCopy = args.role === "school_admin"
      ? "Your school profile and founding-partner review can now continue through the Zorbi team."
      : "Your profile is now eligible for the next Zorbi onboarding steps.";
    const subject = verified ? "Your Zorbi profile has been verified" : "Update on your Zorbi profile";
    const message = verified
      ? `Your Zorbi profile has been reviewed and verified. ${schoolCopy}`
      : "We need a little more information before we can verify your profile. Please contact Zorbi support for the next steps.";

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Zorbi <support@mail.zorbi.site>",
        to: [args.email],
        subject,
        text: `Hi ${args.name},\n\n${message}\n\nZorbi`,
        html: `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:Arial,sans-serif;color:#1e293b"><div style="max-width:520px;margin:32px auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px"><h1 style="font-size:22px;margin:0 0 16px">Zorbi</h1><p style="font-size:16px">Hi ${safeName},</p><p style="font-size:15px;line-height:1.6">${message}</p><p style="font-size:13px;color:#64748b;margin-top:28px">If you need help, reply to this email or contact support.</p></div></body></html>`,
      }),
    });

    return { ok: response.ok };
  },
});
