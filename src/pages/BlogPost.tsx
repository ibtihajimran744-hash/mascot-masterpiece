import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Loader2 } from "lucide-react";
import { Link, useParams } from "react-router";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { WaitlistButton } from "@/components/WaitlistButton";
import { api } from "@/convex/_generated/api";
import { fadeUp, staggerContainer } from "@/lib/motion";

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const post = useQuery(api.blog.getPublishedBySlug, { slug: slug ?? "" });
  const allPosts = useQuery(api.blog.listPublished);

  if (post === undefined) {
    return (
      <PageShell>
        <div className="flex items-center justify-center py-32">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </PageShell>
    );
  }

  if (post === null) {
    return (
      <PageShell>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-5 py-32 text-center sm:px-8">
          <h1 className="text-3xl font-bold tracking-tight">Article not found</h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            This article doesn't exist or has been moved.
          </p>
          <Link to="/blog" className="mt-8">
            <Button className="cursor-pointer px-7">Back to the blog</Button>
          </Link>
        </div>
      </PageShell>
    );
  }

  const related = (allPosts ?? [])
    .filter((item) => item.slug !== post.slug)
    .slice(0, 3);

  return (
    <PageShell>
      <article className="mx-auto max-w-3xl px-5 pb-24 pt-16 sm:px-8 sm:pt-20">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={fadeUp}>
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              All articles
            </Link>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="rounded-full border border-border/80 px-2.5 py-1 font-medium">
              {post.category}
            </span>
            <span>{post.readTime}</span>
            {post.publishedAt !== undefined && (
              <span>{formatDate(post.publishedAt)}</span>
            )}
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="mt-5 text-balance text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl"
          >
            {post.title}
          </motion.h1>

          <motion.div variants={fadeUp} className="mt-7 flex items-center gap-3.5 border-y border-border/70 py-5">
            <span className="flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-[#e3eaf7] to-[#c9d8f0] text-xs font-bold">
              {post.author
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight">{post.author}</p>
              <p className="text-xs text-muted-foreground">{post.role}</p>
            </div>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-10 h-52 rounded-2xl sm:h-64"
            style={{
              background: `linear-gradient(135deg, ${post.accent}44, ${post.accent}14)`,
            }}
          />

          <motion.div variants={fadeUp} className="mt-12 space-y-10">
            {post.sections.map((section, index) => (
              <div key={index}>
                {section.heading && (
                  <h2 className="text-2xl font-bold tracking-tight">
                    {section.heading}
                  </h2>
                )}
                {section.paragraphs.map((paragraph, paragraphIndex) => (
                  <p
                    key={paragraphIndex}
                    className="mt-4 text-base leading-8 text-muted-foreground first:mt-0"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            ))}
          </motion.div>

          {/* CTA */}
          <div className="mt-16 rounded-2xl border border-border/80 bg-card p-8 text-center sm:p-10">
            <h2 className="text-xl font-bold tracking-tight">
              Put it into practice today.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              Zorbi turns every technique on this blog into a daily routine —
              with a tutor that knows your material.
            </p>
            <WaitlistButton
              label="Join the waitlist"
              showArrow
              source="blog-post"
              className="mt-7 cursor-pointer px-7"
            />
          </div>
        </motion.div>
      </article>

      {/* Related */}
      {related.length > 0 && (
        <section className="border-t border-border/70 bg-card/40">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
            <h2 className="text-xl font-bold tracking-tight">Keep reading</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  to={`/blog/${item.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-border/80 bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
                >
                  <div
                    className="h-20 rounded-xl"
                    style={{
                      background: `linear-gradient(135deg, ${item.accent}33, ${item.accent}14)`,
                    }}
                  />
                  <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    {item.category}
                  </p>
                  <h3 className="mt-2 flex-1 text-base font-semibold leading-snug tracking-tight">
                    {item.title}
                  </h3>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                    Read
                    <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </PageShell>
  );
}
