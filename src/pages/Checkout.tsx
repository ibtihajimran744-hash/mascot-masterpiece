import { api } from "@/convex/_generated/api";
import { useAction, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { formatPrice, getProduct } from "@/lib/catalog";

type CheckoutState = "idle" | "loading" | "done";

export default function Checkout() {
  const { slug } = useParams<{ slug: string }>();
  const product = slug ? getProduct(slug) : undefined;
  const { user } = useAuth();
  const createCheckout = useAction(api.payments.createCheckout);
  const purchases = useQuery(api.purchases.listMyPurchases);
  const [state, setState] = useState<CheckoutState>("idle");
  const [error, setError] = useState<string | null>(null);

  const alreadyPurchased = purchases?.some(
    (purchase) => purchase.productSlug === product?.slug,
  );

  if (!product) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <SiteHeader />
        <main className="mx-auto flex max-w-6xl flex-col items-center px-5 py-32 text-center sm:px-8">
          <p className="eyebrow">Checkout</p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">
            This product could not be found.
          </h1>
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

  // Zorbi is pre-launch: subscriptions cannot be purchased yet.
  if (product.prelaunch) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <SiteHeader />
        <main className="mx-auto flex max-w-6xl flex-col items-center px-5 py-24 text-center sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="mx-auto max-w-xl rounded-2xl border border-border/80 bg-card p-10"
          >
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
              <Rocket className="size-6 text-[#5b7fd4]" />
            </span>
            <p className="eyebrow mt-8">Coming at launch</p>
            <h1 className="mt-4 text-balance text-3xl font-bold tracking-tight">
              {product.name} isn't available yet
            </h1>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              Zorbi is currently preparing for launch, so{" "}
              {product.name} can't be purchased yet. Join the waitlist and
              we'll let you know the moment your Zorbi experience is ready —
              planned at {formatPrice(product)}.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/auth">
                <Button className="w-full cursor-pointer sm:w-auto">
                  Join the Waitlist
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
              <Link to="/catalog">
                <Button
                  variant="outline"
                  className="w-full cursor-pointer sm:w-auto"
                >
                  <ArrowLeft className="mr-2 size-4" />
                  Back to catalog
                </Button>
              </Link>
            </div>
          </motion.div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const handlePay = async () => {
    setState("loading");
    setError(null);
    try {
      const origin = window.location.origin;
      const result = await createCheckout({
        productSlug: product.slug,
        successUrl: `${origin}/dashboard?purchase=success`,
        cancelUrl: `${origin}/catalog/${product.slug}`,
      });
      if (result.status === "redirect") {
        window.location.href = result.url;
        return;
      }
      setState("done");
    } catch (err) {
      console.error("Checkout error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while starting checkout. Please try again.",
      );
      toast.error("Checkout could not be started.");
      setState("idle");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8">
        <Link
          to={`/catalog/${product.slug}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {product.name}
        </Link>

        {state === "done" ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="mx-auto mt-16 max-w-xl rounded-2xl border border-border/80 bg-card p-10 text-center"
          >
            <CheckCircle2 className="mx-auto size-12 text-foreground" />
            <h1 className="mt-6 text-3xl font-bold tracking-tight">
              Order placed
            </h1>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              You're enrolled in <span className="text-foreground">{product.name}</span>.
              This was a demo checkout — once the payment gateway is connected
              (Paddle or another provider), real charges will flow through here.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/dashboard">
                <Button className="w-full cursor-pointer">
                  View my learning
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
              <Link to="/catalog">
                <Button variant="outline" className="w-full cursor-pointer">
                  Continue browsing
                </Button>
              </Link>
            </div>
          </motion.div>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_420px] lg:gap-16">
            {/* Order summary */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
            >
              <p className="eyebrow">Order summary</p>
              <h1 className="mt-4 text-balance text-4xl font-bold tracking-tight sm:text-5xl">
                {product.name}
              </h1>
              <p className="mt-6 max-w-xl text-pretty text-base leading-7 text-muted-foreground">
                {product.description}
              </p>
              <h2 className="mt-10 text-base font-semibold tracking-tight">
                What's included
              </h2>
              <ul className="mt-4 max-w-xl space-y-3">
                {product.includes.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm leading-6">
                    <Check className="mt-0.5 size-4 shrink-0 text-foreground" />
                    <span className="text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Payment panel */}
            <motion.aside
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.21, 0.47, 0.32, 0.98] }}
              className="lg:pt-2"
            >
              <div className="rounded-2xl border border-border/80 bg-card p-7 lg:sticky lg:top-24">
                <p className="eyebrow">Checkout</p>
                <div className="mt-5 space-y-3 border-b border-border/70 pb-5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(product)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Taxes</span>
                    <span>Calculated at payment</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 text-base font-semibold">
                    <span>Total</span>
                    <span>{formatPrice(product)}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-3 text-sm">
                  <span className="rounded-full border border-border/80 bg-muted px-3 py-1 text-xs text-muted-foreground">
                    {user?.email ?? "Signed in"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {product.billing === "monthly"
                      ? "Billed monthly · cancel anytime"
                      : "One-time payment"}
                  </span>
                </div>

                <Button
                  className="mt-6 w-full cursor-pointer"
                  size="lg"
                  onClick={handlePay}
                  disabled={state === "loading" || alreadyPurchased}
                >
                  {state === "loading" ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Preparing checkout…
                    </>
                  ) : alreadyPurchased ? (
                    <>
                      <Check className="mr-2 size-4" />
                      Already enrolled
                    </>
                  ) : (
                    <>
                      <Lock className="mr-2 size-4" />
                      Pay {formatPrice(product)}
                    </>
                  )}
                </Button>

                {error && (
                  <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs leading-5 text-destructive">
                    {error}
                  </p>
                )}

                <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5" />
                  Secure checkout · Powered by Paddle
                </p>
              </div>
            </motion.aside>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
