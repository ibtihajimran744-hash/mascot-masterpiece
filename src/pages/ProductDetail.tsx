import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Clock, Layers } from "lucide-react";
import { Link, useParams } from "react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { WaitlistButton } from "@/components/WaitlistButton";
import { formatPrice, getProduct } from "@/lib/catalog";

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const product = slug ? getProduct(slug) : undefined;
  const purchases = useQuery(api.purchases.listMyPurchases);
  const alreadyPurchased = purchases?.some(
    (purchase) => purchase.productSlug === product?.slug,
  );

  if (!product) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <SiteHeader />
        <main className="mx-auto flex max-w-6xl flex-col items-center px-5 py-32 text-center sm:px-8">
          <p className="eyebrow">Catalog</p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">
            This program could not be found.
          </h1>
          <p className="mt-4 text-sm text-muted-foreground">
            It may have been moved, or the link is out of date.
          </p>
          <Link to="/catalog" className="mt-8">
            <Button variant="outline" className="cursor-pointer">
              <ArrowLeft className="mr-2 size-4" />
              Back to catalog
            </Button>
          </Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8">
        <Link
          to="/catalog"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Catalog
        </Link>

        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
          {/* Left — details */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
          >
            <p className="eyebrow">
              {product.category === "membership" ? "Membership" : "Learning program"}
            </p>
            <h1 className="mt-4 text-balance text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
              {product.name}
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-lg leading-8 text-muted-foreground">
              {product.tagline}
            </p>

            <div className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-y border-border/70 py-5 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="size-4" />
                {product.durationLabel}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Layers className="size-4" />
                {product.level}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                {product.billing === "monthly"
                  ? "Billed monthly · cancel anytime"
                  : "One-time purchase · lifetime access"}
              </div>
            </div>

            <p className="mt-8 max-w-2xl text-pretty leading-7 text-foreground/90">
              {product.description}
            </p>

            <h2 className="mt-12 text-lg font-semibold tracking-tight">
              What's included
            </h2>
            <ul className="mt-5 grid max-w-2xl gap-3 sm:grid-cols-2">
              {product.includes.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-6">
                  <Check className="mt-0.5 size-4 shrink-0 text-foreground" />
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Right — purchase card */}
          <motion.aside
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="lg:pt-2"
          >
            <div className="rounded-2xl border border-border/80 bg-card p-7 lg:sticky lg:top-24">
              <p className="eyebrow">{product.category === "membership" ? "Membership" : "Program"}</p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-bold tracking-tight">
                  {formatPrice(product)}
                </span>
                {product.billing === "monthly" && (
                  <span className="text-sm text-muted-foreground">USD</span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {product.billing === "monthly"
                  ? "Billed monthly. Cancel anytime."
                  : "One-time payment. Yours forever."}
              </p>

              <div className="mt-7">
                {product.prelaunch ? (
                  <WaitlistButton
                    label="Join the Waitlist"
                    showArrow
                    size="lg"
                    source={`catalog-${product.slug}`}
                    className="w-full"
                  />
                ) : alreadyPurchased ? (
                  <Button className="w-full cursor-pointer" disabled>
                    <Check className="mr-2 size-4" />
                    In your library
                  </Button>
                ) : (
                  <Link to={`/checkout/${product.slug}`} className="block">
                    <Button className="w-full cursor-pointer" size="lg">
                      {product.category === "membership"
                        ? "Start membership"
                        : "Enroll now"}
                      <ArrowRight className="ml-2 size-4" />
                    </Button>
                  </Link>
                )}
              </div>

              {product.prelaunch ? (
                <div className="mt-6 space-y-2.5 border-t border-border/70 pt-5 text-xs leading-5 text-muted-foreground">
                  <p>• Coming at launch — planned pricing</p>
                  <p>• Join the waitlist — no payment required</p>
                  <p>• We'll notify you when Zorbi launches</p>
                </div>
              ) : (
                <div className="mt-6 space-y-2.5 border-t border-border/70 pt-5 text-xs leading-5 text-muted-foreground">
                  <p>• Secure checkout powered by Paddle</p>
                  <p>• Instant access after payment</p>
                  <p>• 14-day money-back guarantee</p>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
