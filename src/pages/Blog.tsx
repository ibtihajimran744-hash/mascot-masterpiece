import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { Link } from "react-router";
import { PageHero } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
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

export default function Blog() {
  const posts = useQuery(api.blog.listPublished);
  const rows = posts ?? [];
  const [featured, ...rest] = rows;

  return (
    <PageShell>
      <PageHero
        eyebrow="Blog"
        title="Learn how to learn."
        description="Evidence-based study techniques, AI study tips, and the latest from the Zorbi team — written for students, teachers, and lifelong learners."
      />

      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        {posts === undefined ? (
          <div className="flex items-center justify-center py-32">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : rows.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border border-border/80 bg-card p-10 text-center">
            <p className="text-sm font-semibold tracking-tight">
              Fresh articles are on the way
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              The Zorbi team is writing study guides, AI tips, and product
              updates. Join the waitlist and we&apos;ll let you know when the
              first posts go live.
            </p>
            <WaitlistButton
              label="Join the waitlist"
              showArrow
              source="blog-empty"
              className="mx-auto mt-7 cursor-pointer px-7"
            />
          </div>
        ) : (
          <>
            {/* Featured post */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
            >
              <motion.article variants={fadeUp}>
                <Link
                  to={`/blog/${featured.slug}`}
                  className="group grid overflow-hidden rounded-2xl border border-border/80 bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-foreground/5 lg:grid-cols-2"
                >
                  <div
                    className="min-h-[220px]"
                    style={{
                      background: `linear-gradient(135deg, ${featured.accent}44, ${featured.accent}14)`,
                    }}
                  />
                  <div className="flex flex-col justify-center p-8 sm:p-10">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="rounded-full border border-border/80 px-2.5 py-1 font-medium">
                        {featured.category}
                      </span>
                      <span>{featured.readTime}</span>
                      {featured.publishedAt !== undefined && (
                        <span>{formatDate(featured.publishedAt)}</span>
                      )}
                    </div>
                    <h2 className="mt-5 text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
                      {featured.title}
                    </h2>
                    <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">
                      {featured.excerpt}
                    </p>
                    <div className="mt-6 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold tracking-tight">
                          {featured.author}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {featured.role}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                        Read article
                        <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.article>
            </motion.div>

            {/* Grid */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {rest.map((post) => (
                <motion.article key={post.slug} variants={fadeUp}>
                  <Link
                    to={`/blog/${post.slug}`}
                    className="group flex h-full flex-col rounded-2xl border border-border/80 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/5"
                  >
                    <div
                      className="h-28 rounded-xl"
                      style={{
                        background: `linear-gradient(135deg, ${post.accent}33, ${post.accent}14)`,
                      }}
                    />
                    <div className="mt-6 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                      <span>{post.category}</span>
                      <span className="size-0.5 rounded-full bg-border" />
                      <span>{post.readTime}</span>
                    </div>
                    <h3 className="mt-3 text-lg font-semibold leading-snug tracking-tight">
                      {post.title}
                    </h3>
                    <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">
                      {post.excerpt}
                    </p>
                    <div className="mt-6 flex items-center justify-between border-t border-border/70 pt-4">
                      <div>
                        <p className="text-xs font-semibold">{post.author}</p>
                        {post.publishedAt !== undefined && (
                          <p className="text-[11px] text-muted-foreground">
                            {formatDate(post.publishedAt)}
                          </p>
                        )}
                      </div>
                      <ArrowUpRight className="size-4 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </div>
                  </Link>
                </motion.article>
              ))}
            </motion.div>
          </>
        )}

        {/* CTA */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-16 flex flex-col items-center gap-4 rounded-2xl border border-border/80 bg-card p-10 text-center"
        >
          <h2 className="max-w-xl text-balance text-2xl font-bold tracking-tight">
            Prefer to learn by doing?
          </h2>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            The blog is the theory. Zorbi is the practice — upload a note and
            put these techniques to work today.
          </p>
          <WaitlistButton
            label="Join the waitlist"
            showArrow
            source="blog"
            className="cursor-pointer px-7"
          />
        </motion.div>
      </section>
    </PageShell>
  );
}
