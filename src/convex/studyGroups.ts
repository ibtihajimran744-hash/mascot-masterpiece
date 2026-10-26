import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { QueryCtx, MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { checkRateLimit } from "./lib/auth";

type Ctx = QueryCtx | MutationCtx;

async function requireUserId(ctx: Ctx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("Please sign in to use study groups.");
  const user = await ctx.db.get(userId);
  if (!user || user.isAnonymous === true) {
    throw new Error("Please use a verified account to use study groups.");
  }
  return userId;
}

async function requireMembership(ctx: Ctx, groupId: Id<"studyGroups">, userId: Id<"users">) {
  const membership = await ctx.db
    .query("studyGroupMembers")
    .withIndex("by_group_user", (q) =>
      q.eq("groupId", groupId).eq("userId", userId),
    )
    .unique();
  if (!membership) throw new Error("You must join this group first.");
  return membership;
}

/** Return only groups the authenticated user has joined. */
export const listMyGroups = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    const memberships = await ctx.db
      .query("studyGroupMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const groups = await Promise.all(
      memberships.map(async (membership) => {
        const group = await ctx.db.get(membership.groupId);
        if (!group) return null;
        const members = await ctx.db
          .query("studyGroupMembers")
          .withIndex("by_group", (q) => q.eq("groupId", group._id))
          .collect();
        return {
          ...group,
          memberCount: members.length,
          myRole: membership.role,
        };
      }),
    );
    return groups.filter((group) => group !== null).sort((a, b) => b.createdAt - a.createdAt);
  },
});

/** Public directory; private group content is never returned here. */
export const discoverGroups = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    const groups = await ctx.db
      .query("studyGroups")
      .withIndex("by_public_created", (q) => q.eq("isPublic", true))
      .order("desc")
      .take(50);

    return await Promise.all(
      groups.map(async (group) => {
        const members = await ctx.db
          .query("studyGroupMembers")
          .withIndex("by_group", (q) => q.eq("groupId", group._id))
          .collect();
        const membership = userId
          ? await ctx.db
              .query("studyGroupMembers")
              .withIndex("by_group_user", (q) =>
                q.eq("groupId", group._id).eq("userId", userId),
              )
              .unique()
          : null;
        return {
          _id: group._id,
          name: group.name,
          subject: group.subject,
          createdAt: group.createdAt,
          memberCount: members.length,
          isMember: Boolean(membership),
        };
      }),
    );
  },
});

/** Create a public study group and make its creator the owner atomically. */
export const createGroup = mutation({
  args: {
    name: v.string(),
    subject: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const rate = await checkRateLimit(ctx, userId, "study_group_create", 3, 60 * 60_000);
    if (!rate.allowed) throw new Error("You've created several groups recently. Please try again later.");
    const name = args.name.trim();
    const subject = args.subject.trim();
    if (name.length < 3 || name.length > 60) {
      throw new Error("Group names must be between 3 and 60 characters.");
    }
    if (subject.length < 2 || subject.length > 40) {
      throw new Error("Please choose a valid subject.");
    }

    const now = Date.now();
    const groupId = await ctx.db.insert("studyGroups", {
      name,
      subject,
      createdBy: userId,
      createdAt: now,
      isPublic: true,
    });
    await ctx.db.insert("studyGroupMembers", {
      groupId,
      userId,
      joinedAt: now,
      role: "owner",
    });
    return groupId;
  },
});

/** Join a public group; duplicate membership requests are idempotent. */
export const joinGroup = mutation({
  args: { groupId: v.id("studyGroups") },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const rate = await checkRateLimit(ctx, userId, "study_group_join", 20, 60_000);
    if (!rate.allowed) throw new Error("You're joining groups too quickly. Please wait a moment.");
    const group = await ctx.db.get(args.groupId);
    if (!group || !group.isPublic) throw new Error("This group is not available.");
    const existing = await ctx.db
      .query("studyGroupMembers")
      .withIndex("by_group_user", (q) =>
        q.eq("groupId", args.groupId).eq("userId", userId),
      )
      .unique();
    if (existing) return { joined: true, alreadyMember: true };

    await ctx.db.insert("studyGroupMembers", {
      groupId: args.groupId,
      userId,
      joinedAt: Date.now(),
      role: "member",
    });
    return { joined: true, alreadyMember: false };
  },
});

/** Messages are visible only to current members of the selected group. */
export const listMessages = query({
  args: { groupId: v.id("studyGroups") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    await requireMembership(ctx, args.groupId, userId);
    const rows = await ctx.db
      .query("studyGroupMessages")
      .withIndex("by_group_created", (q) => q.eq("groupId", args.groupId))
      .order("desc")
      .take(100);
    const messages = await Promise.all(
      rows.reverse().map(async (row) => {
        const author = await ctx.db.get(row.userId);
        return {
          _id: row._id,
          content: row.content,
          createdAt: row.createdAt,
          userId: row.userId,
          authorName: author?.name ?? "Student",
        };
      }),
    );
    return messages;
  },
});

/** Validate and persist a message only for an authenticated group member. */
export const sendMessage = mutation({
  args: {
    groupId: v.id("studyGroups"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const rate = await checkRateLimit(ctx, userId, "study_group_message", 15, 60_000);
    if (!rate.allowed) throw new Error("You're sending messages too quickly. Please wait a moment.");
    await requireMembership(ctx, args.groupId, userId);
    const content = args.content.trim();
    if (!content) throw new Error("Write a message first.");
    if (content.length > 1000) throw new Error("Messages must be 1,000 characters or fewer.");
    return await ctx.db.insert("studyGroupMessages", {
      groupId: args.groupId,
      userId,
      content,
      createdAt: Date.now(),
    });
  },
});
