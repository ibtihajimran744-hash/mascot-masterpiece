import { v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation } from "./_generated/server";
import { requirePlatformAdmin } from "./lib/auth";

/** Admin-only verification plus a branded status email. */
export const adminVerifyUser = mutation({
  args: {
    userId: v.id("users"),
    status: v.union(v.literal("verified"), v.literal("rejected"), v.literal("pending")),
  },
  handler: async (ctx, args) => {
    const admin = await requirePlatformAdmin(ctx);
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found.");

    const now = Date.now();
    await ctx.db.patch(args.userId, {
      verificationStatus: args.status,
      verifiedAt: args.status === "verified" ? now : undefined,
      verifiedBy: args.status === "verified" ? admin.userId : undefined,
    });

    if (user.email && args.status !== "pending") {
      await ctx.scheduler.runAfter(0, internal.userVerificationEmail.sendStatusEmail, {
        email: user.email,
        name: user.name || "there",
        status: args.status,
        role: user.onboardingRole || user.role || "user",
      });
    }

    return { ok: true };
  },
});
