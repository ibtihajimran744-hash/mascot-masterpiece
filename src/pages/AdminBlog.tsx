import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Rocket,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";

type PostRow = Doc<"blogPosts">;

/** Soft palette used for the header gradient — matches the seeded posts. */
const ACCENTS = [
  "#9db8ff",
  "#a8bcf0",
  "#b9c8f2",
  "#8fb0f5",
  "#a5b9ec",
  "#93b4f7",
  "#a3a8f0",
  "#8fd4c9",
];

interface SectionDraft {
  heading: string;
  body: string; // paragraphs separated by blank lines
}

interface PostDraft {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  author: string;
  role: string;
  accent: string;
  published: boolean;
  seoTitle: string;
  seoDescription: string;
  sections: SectionDraft[];
}

function emptyDraft(authorName: string): PostDraft {
  return {
    title: "",
    slug: "",
    excerpt: "",
    category: "AI Study Tips",
    author: authorName,
    role: "Zorbi Team",
    accent: ACCENTS[0],
    published: false,
    seoTitle: "",
    seoDescription: "",
    sections: [{ heading: "", body: "" }],
  };
}

function draftFromPost(post: PostRow): PostDraft {
  return {
    id: post._id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    category: post.category,
    author: post.author,
    role: post.role,
    accent: post.accent,
    published: post.published,
    seoTitle: post.seoTitle ?? "",
    seoDescription: post.seoDescription ?? "",
    sections: post.sections.map((section) => ({
      heading: section.heading ?? "",
      body: section.paragraphs.join("\n\n"),
    })),
  };
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function wordCount(draft: PostDraft): number {
  const text = [
    draft.title,
    draft.excerpt,
    ...draft.sections.flatMap((s) => [s.heading, s.body]),
  ].join(" ");
  return text.split(/\s+/).filter(Boolean).length;
}

export default function AdminBlog() {
  const adminStatus = useQuery(api.competitions.isAdmin);
  const list = useQuery(api.blog.adminList);
  const upsert = useMutation(api.blog.adminUpsert);
  const remove = useMutation(api.blog.adminDelete);
  const seed = useMutation(api.blog.seedBlogPosts);

  const [editing, setEditing] = useState<PostDraft | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = list ?? [];

  const handleSeed = async () => {
    setBusy(true);
    try {
      const result = await seed();
      toast.success(`Seeded ${result.seeded} starter posts.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't seed posts.");
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!editing) return;
    if (!editing.title.trim()) {
      toast.error("Give the post a title.");
      return;
    }
    if (!editing.excerpt.trim()) {
      toast.error("Add a short excerpt shown on the blog listing.");
      return;
    }
    const hasContent = editing.sections.some(
      (s) => s.heading.trim() || s.body.trim(),
    );
    if (!hasContent) {
      toast.error("Write at least one section with some text.");
      return;
    }

    setBusy(true);
    try {
      await upsert({
        ...(editing.id ? { id: editing.id as Id<"blogPosts"> } : {}),
        title: editing.title,
        slug: editing.slug,
        excerpt: editing.excerpt,
        category: editing.category,
        author: editing.author,
        role: editing.role,
        accent: editing.accent,
        published: editing.published,
        seoTitle: editing.seoTitle || undefined,
        seoDescription: editing.seoDescription || undefined,
        sections: editing.sections.map((section) => ({
          heading: section.heading || undefined,
          paragraphs: section.body
            .split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter((p) => p.length > 0),
        })),
      });
      toast.success(
        editing.published ? "Post published." : "Saved as draft.",
      );
      setEditing(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the post.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (post: PostRow) => {
    setBusy(true);
    try {
      await remove({ id: post._id });
      toast.success("Post deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete the post.");
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- Gate: not an admin ---------------- */
  if (adminStatus && !adminStatus.isAdmin) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-muted">
          <ShieldAlert className="size-6 text-muted-foreground" />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">Zorbi Admin Portal</h1>
        <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
          This area is for Zorbi team members only. Your account doesn't have
          admin access.
        </p>
        <Link to="/dashboard" className="mt-8">
          <Button variant="outline" className="cursor-pointer">
            Back to dashboard
          </Button>
        </Link>
      </main>
    );
  }

  if (adminStatus === undefined || list === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  /* ---------------- Editor ---------------- */
  if (editing) {
    const setField = <K extends keyof PostDraft>(key: K, value: PostDraft[K]) =>
      setEditing((draft) => (draft ? { ...draft, [key]: value } : draft));

    const setSection = (index: number, patch: Partial<SectionDraft>) =>
      setEditing((draft) =>
        draft
          ? {
              ...draft,
              sections: draft.sections.map((section, i) =>
                i === index ? { ...section, ...patch } : section,
              ),
            }
          : draft,
      );

    const addSection = () =>
      setEditing((draft) =>
        draft
          ? { ...draft, sections: [...draft.sections, { heading: "", body: "" }] }
          : draft,
      );

    const removeSection = (index: number) =>
      setEditing((draft) =>
        draft
          ? {
              ...draft,
              sections: draft.sections.filter((_, i) => i !== index),
            }
          : draft,
      );

    const minutes = Math.max(1, Math.round(wordCount(editing) / 200));

    return (
      <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
        <div className="mx-auto w-full max-w-4xl">
          {/* Header */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="flex size-11 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
                <FileText className="size-5 text-[#4a6fd6]" />
              </span>
              <div>
                <p className="eyebrow">Zorbi team · Blog editor</p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight">
                  {editing.id ? "Edit post" : "New post"}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {editing.published ? "Live on /blog" : "Draft — only admins see it"} ·{" "}
                  {minutes} min read
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              All posts
            </button>
          </div>

          <div className="mt-8 flex flex-col gap-6">
            {/* Basics */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <p className="text-sm font-semibold tracking-tight">Post details</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="post-title">Title</Label>
                  <Input
                    id="post-title"
                    value={editing.title}
                    onChange={(e) => {
                      setField("title", e.target.value);
                      if (!editing.slug || editing.slug === slugHint(editing.title)) {
                        setField("slug", slugHint(e.target.value));
                      }
                    }}
                    placeholder="How to study smarter, not harder"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="post-category">Category</Label>
                  <Input
                    id="post-category"
                    value={editing.category}
                    onChange={(e) => setField("category", e.target.value)}
                    placeholder="AI Study Tips"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="post-slug">Slug (URL)</Label>
                  <Input
                    id="post-slug"
                    value={editing.slug}
                    onChange={(e) => setField("slug", e.target.value)}
                    placeholder="how-to-study-smarter"
                    className="mt-2"
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    /blog/{editing.slug || "…"} — auto-generated from the title.
                  </p>
                </div>
                <div>
                  <Label htmlFor="post-author">Author</Label>
                  <Input
                    id="post-author"
                    value={editing.author}
                    onChange={(e) => setField("author", e.target.value)}
                    placeholder="Dr. Priya Raman"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="post-role">Author role</Label>
                  <Input
                    id="post-role"
                    value={editing.role}
                    onChange={(e) => setField("role", e.target.value)}
                    placeholder="Learning Scientist"
                    className="mt-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="post-excerpt">Excerpt</Label>
                  <Textarea
                    id="post-excerpt"
                    value={editing.excerpt}
                    onChange={(e) => setField("excerpt", e.target.value)}
                    placeholder="One or two sentences shown on the blog listing."
                    rows={2}
                    className="mt-2 resize-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>Header color</Label>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {ACCENTS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Accent ${color}`}
                        onClick={() => setField("accent", color)}
                        className={`size-8 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                          editing.accent === color
                            ? "border-foreground"
                            : "border-transparent"
                        }`}
                        style={{ background: color }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-4 py-3 sm:col-span-2">
                  <div>
                    <p className="text-sm font-semibold tracking-tight">Published</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {editing.published
                        ? "Visible to everyone on /blog."
                        : "Hidden from the public site until you publish."}
                    </p>
                  </div>
                  <Switch
                    checked={editing.published}
                    onCheckedChange={(checked) => setField("published", checked)}
                  />
                </div>
              </div>
            </div>

            {/* Sections */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold tracking-tight">Sections</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Each section has an optional heading and plain text. Leave a
                    blank line between paragraphs.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="cursor-pointer"
                  onClick={addSection}
                >
                  <Plus className="mr-1.5 size-4" />
                  Add section
                </Button>
              </div>
              <div className="mt-5 flex flex-col gap-5">
                {editing.sections.map((section, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-border/70 bg-muted/30 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Section {index + 1}
                      </p>
                      {editing.sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSection(index)}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <X className="size-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                    <Input
                      value={section.heading}
                      onChange={(e) => setSection(index, { heading: e.target.value })}
                      placeholder="Heading (optional)"
                      className="mt-3"
                    />
                    <Textarea
                      value={section.body}
                      onChange={(e) => setSection(index, { body: e.target.value })}
                      placeholder={
                        "Write your paragraphs here.\n\nLeave a blank line between paragraphs."
                      }
                      rows={6}
                      className="mt-3 resize-y"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* SEO */}
            <div className="rounded-2xl border border-border/80 bg-card p-6">
              <p className="text-sm font-semibold tracking-tight">
                SEO (optional)
              </p>
              <div className="mt-5 grid gap-4">
                <div>
                  <Label htmlFor="post-seo-title">SEO title</Label>
                  <Input
                    id="post-seo-title"
                    value={editing.seoTitle}
                    onChange={(e) => setField("seoTitle", e.target.value)}
                    placeholder="Defaults to the post title"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="post-seo-desc">SEO description</Label>
                  <Textarea
                    id="post-seo-desc"
                    value={editing.seoDescription}
                    onChange={(e) => setField("seoDescription", e.target.value)}
                    placeholder="Defaults to the excerpt"
                    rows={2}
                    className="mt-2 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3">
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={() => setEditing(null)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button className="cursor-pointer" onClick={handleSave} disabled={busy}>
                {busy ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <BookOpen className="mr-2 size-4" />
                )}
                {editing.published ? "Publish post" : "Save draft"}
              </Button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  /* ---------------- List ---------------- */
  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-11 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
              <FileText className="size-5 text-[#4a6fd6]" />
            </span>
            <div>
              <p className="eyebrow">Zorbi team · Admin</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight">
                Blog management
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Write, edit and publish articles. Only published posts appear
                on /blog.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/admin">
              <Button variant="outline" className="cursor-pointer">
                <ArrowLeft className="mr-1.5 size-4" />
                Competitions
              </Button>
            </Link>
            <Button
              variant="outline"
              className="cursor-pointer"
              onClick={handleSeed}
              disabled={busy || rows.length > 0}
              title={
                rows.length > 0
                  ? "Only available when there are no posts"
                  : "Insert the original starter articles"
              }
            >
              <Rocket className="mr-1.5 size-4" />
              Seed starter posts
            </Button>
            <Button
              className="cursor-pointer"
              onClick={() => setEditing(emptyDraft(""))}
            >
              <Plus className="mr-1.5 size-4" />
              New post
            </Button>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border/80 bg-card/50 p-12 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-border/80 bg-muted">
              <FileText className="size-5 text-muted-foreground" />
            </span>
            <h2 className="mt-5 text-lg font-bold tracking-tight">
              No posts yet
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Write your first article, or seed the original starter posts to
              see how everything looks.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                className="cursor-pointer"
                onClick={() => setEditing(emptyDraft(""))}
              >
                <Plus className="mr-1.5 size-4" />
                Write your first post
              </Button>
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={handleSeed}
                disabled={busy}
              >
                <Rocket className="mr-1.5 size-4" />
                Seed starter posts
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-8 overflow-hidden rounded-2xl border border-border/80 bg-card">
            <ul className="divide-y divide-border/70">
              {rows.map((post) => (
                <li
                  key={post._id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <span
                      className="mt-1 size-10 shrink-0 rounded-xl"
                      style={{
                        background: `linear-gradient(135deg, ${post.accent}55, ${post.accent}20)`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold tracking-tight">
                          {post.title}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            post.published
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-amber-500/10 text-amber-600"
                          }`}
                        >
                          {post.published ? "Published" : "Draft"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {post.category} · {post.readTime} ·{" "}
                        {post.publishedAt !== undefined
                          ? formatDate(post.publishedAt)
                          : "Not published yet"}{" "}
                        · /blog/{post.slug}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {post.published && (
                      <Link to={`/blog/${post.slug}`}>
                        <Button variant="outline" size="sm" className="cursor-pointer">
                          <BookOpen className="mr-1.5 size-3.5" />
                          View
                        </Button>
                      </Link>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="cursor-pointer"
                      onClick={() => setEditing(draftFromPost(post))}
                    >
                      <Pencil className="mr-1.5 size-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="cursor-pointer text-destructive hover:text-destructive"
                      onClick={() => handleDelete(post)}
                      disabled={busy}
                    >
                      <Trash2 className="mr-1.5 size-3.5" />
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}

/** Lowercase, dashed slug hint from a title — mirrors the server slugify. */
function slugHint(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}
