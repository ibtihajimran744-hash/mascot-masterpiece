/**
 * Zorbi blog — Convex-backed posts written in the admin portal.
 *
 * The content model matches the plain-text "sections" editor: a post is a
 * list of sections, each with an optional heading and plain-text paragraphs
 * (no markdown). Only `published` posts are exposed publicly.
 */

import { v } from "convex/values";
import { BLOG_POSTS } from "../lib/data";
import { mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { isAdminUser } from "../lib/admin";
import type { Id } from "./_generated/dataModel";

type SectionInput = {
  heading?: string;
  paragraphs: string[];
};

async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("Please sign in first.");
  const user = await ctx.db.get(userId);
  if (!user || !isAdminUser(user)) {
    throw new Error("Only Zorbi team admins can do that.");
  }
  return user;
}

/** "kebab-case" slug for URLs. Falls back to a timestamp so it's never empty. */
function slugify(input: string): string {
  const base = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
  return base || `post-${Date.now()}`;
}

/** Read time from word count — the same feel as the seeded posts. */
function estimateReadTime(sections: SectionInput[]): string {
  const words = sections.reduce(
    (count, section) =>
      count +
      (section.heading ?? "").split(/\s+/).filter(Boolean).length +
      section.paragraphs.reduce(
        (sum, p) => sum + p.split(/\s+/).filter(Boolean).length,
        0,
      ),
    0,
  );
  const minutes = Math.max(1, Math.round(words / 200));
  return minutes === 1 ? "1 min read" : `${minutes} min read`;
}

function cleanSections(sections: SectionInput[]): SectionInput[] {
  return sections
    .map((section) => ({
      heading: section.heading?.trim() || undefined,
      paragraphs: section.paragraphs
        .map((p) => p.trim())
        .filter((p) => p.length > 0),
    }))
    .filter((section) => section.heading || section.paragraphs.length > 0);
}

/* ------------------------------------------------------------------ */
/* Public                                                              */
/* ------------------------------------------------------------------ */

/** Published posts for the public blog, newest first. */
export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("blogPosts")
      .withIndex("by_published", (q) => q.eq("published", true))
      .collect();
    return rows
      .filter((post) => post.publishedAt !== undefined)
      .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0));
  },
});

/** A single published post by slug, for /blog/:slug. */
export const getPublishedBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const post = await ctx.db
      .query("blogPosts")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (!post || !post.published) return null;
    return post;
  },
});

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */

/** Every post (published and drafts), newest first — admin only. */
export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("blogPosts").collect();
    return rows.sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

/**
 * Create or update a post. Admin only. Validates the required fields,
 * generates a unique slug when one isn't provided, computes read time, and
 * stamps `publishedAt` the first time a post goes live.
 */
export const adminUpsert = mutation({
  args: {
    id: v.optional(v.id("blogPosts")),
    title: v.string(),
    slug: v.string(),
    excerpt: v.string(),
    category: v.string(),
    author: v.string(),
    role: v.string(),
    accent: v.string(),
    sections: v.array(
      v.object({
        heading: v.optional(v.string()),
        paragraphs: v.array(v.string()),
      }),
    ),
    published: v.boolean(),
    seoTitle: v.optional(v.string()),
    seoDescription: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);

    if (!args.title.trim()) throw new Error("Give the post a title.");
    if (!args.excerpt.trim()) throw new Error("Add a short excerpt.");
    if (!args.category.trim()) throw new Error("Pick a category.");
    if (!args.author.trim()) throw new Error("Who's the author?");

    const sections = cleanSections(args.sections);
    if (sections.length === 0) {
      throw new Error("Add at least one section with some text.");
    }

    const slug = slugify(args.slug || args.title);
    const duplicate = await ctx.db
      .query("blogPosts")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (duplicate && duplicate._id !== args.id) {
      throw new Error(
        `The slug "${slug}" is already in use — tweak the title or slug.`,
      );
    }

    const now = Date.now();

    if (args.id) {
      const existing = await ctx.db.get(args.id);
      if (!existing) throw new Error("That post no longer exists.");

      const publishedAt =
        args.published && existing.publishedAt === undefined
          ? now
          : existing.publishedAt;

      await ctx.db.patch(args.id, {
        title: args.title.trim(),
        slug,
        excerpt: args.excerpt.trim(),
        category: args.category.trim(),
        author: args.author.trim(),
        role: args.role.trim() || "Zorbi Team",
        accent: args.accent || "#9db8ff",
        sections,
        published: args.published,
        publishedAt,
        readTime: estimateReadTime(sections),
        seoTitle: args.seoTitle?.trim() || undefined,
        seoDescription: args.seoDescription?.trim() || undefined,
        updatedAt: now,
      });
      return { id: args.id, created: false };
    }

    const id = await ctx.db.insert("blogPosts", {
      title: args.title.trim(),
      slug,
      excerpt: args.excerpt.trim(),
      category: args.category.trim(),
      author: args.author.trim(),
      role: args.role.trim() || "Zorbi Team",
      accent: args.accent || "#9db8ff",
      sections,
      published: args.published,
      publishedAt: args.published ? now : undefined,
      readTime: estimateReadTime(sections),
      seoTitle: args.seoTitle?.trim() || undefined,
      seoDescription: args.seoDescription?.trim() || undefined,
      createdBy: admin._id,
      createdAt: now,
      updatedAt: now,
    });
    return { id, created: true };
  },
});

/** Delete a post permanently. Admin only. */
export const adminDelete = mutation({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const post = await ctx.db.get(id);
    if (!post) throw new Error("That post no longer exists.");
    await ctx.db.delete(id);
    return { ok: true };
  },
});

/**
 * Seed the starter posts (the original static ones) into the database the
 * first time the blog admin is opened — admin only, only when empty. This
 * keeps the blog from looking empty before the team writes its own posts.
 */
export const seedBlogPosts = mutation({
  args: {},
  handler: async (ctx) => {
    const admin = await requireAdmin(ctx);
    const existing = await ctx.db.query("blogPosts").collect();
    if (existing.length > 0) {
      throw new Error("Blog posts already exist.");
    }

    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    for (let i = 0; i < BLOG_POSTS.length; i++) {
      const post = BLOG_POSTS[i];
      await ctx.db.insert("blogPosts", {
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        category: post.category,
        author: post.author,
        role: post.role,
        accent: post.accent,
        sections: post.sections,
        published: true,
        publishedAt: now - i * day,
        readTime: post.readTime,
        seoTitle: undefined,
        seoDescription: undefined,
        createdBy: admin._id,
        createdAt: now,
        updatedAt: now,
      });
    }
    return { seeded: BLOG_POSTS.length };
  },
});
