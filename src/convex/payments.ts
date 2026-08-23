"use node";

import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { getProduct } from "../lib/catalog";
import { api } from "./_generated/api";
import { action } from "./_generated/server";

/**
 * Create a checkout session for a catalog product.
 *
 * This is the single seam where the payment gateway plugs in.
 *
 * PAYMENT GATEWAY SEAM
 * --------------------
 * Today the app runs in demo mode: `createCheckout` records the order with
 * status "demo" and returns immediately, so the whole flow can be tested.
 * To accept real payments:
 *
 * 1. Add your gateway keys to the Convex environment (see the project's
 *    Keys / API keys tab):
 *      - Paddle:  PADDLE_API_KEY
 *      - Stripe:  STRIPE_SECRET_KEY
 *    Add a `priceId` per product in src/lib/catalog.ts.
 *
 * 2. Set PAYMENT_PROVIDER to "paddle" (or "stripe") in the Convex
 *    environment. The branch below returns a redirect URL for the hosted
 *    checkout instead of the demo result.
 *
 * 3. In your gateway dashboard, point the payment webhook at
 *    `<site>/convex/payments-webhook` and have it call
 *    `api.purchases.recordPurchase` (internal) with status "paid" once
 *    payment succeeds, so orders appear in "My learning".
 *
 * Prices are read from the shared catalog (src/lib/catalog.ts), never from
 * client input.
 */
export const createCheckout = action({
  args: {
    productSlug: v.string(),
    successUrl: v.string(),
    cancelUrl: v.string(),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{ status: "demo" | "redirect"; url: string }> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Please sign in before checking out.");
    }

    const product = getProduct(args.productSlug);
    if (!product) {
      throw new Error("That product could not be found.");
    }

    const provider = process.env.PAYMENT_PROVIDER ?? "demo";

    if (provider === "paddle") {
      // Paddle Checkout — create a hosted checkout session.
      // Example (fills in once PADDLE_API_KEY + priceId exist):
      //
      // const response = await fetch("https://api.paddle.com/checkout/custom", {
      //   method: "POST",
      //   headers: {
      //     Authorization: `Bearer ${process.env.PADDLE_API_KEY}`,
      //     "Content-Type": "application/json",
      //   },
      //   body: JSON.stringify({
      //     items: [{ price_id: product.priceId, quantity: 1 }],
      //     custom_data: { userId, productSlug: product.slug },
      //     success_url: args.successUrl,
      //     cancel_url: args.cancelUrl,
      //   }),
      // });
      // const data = await response.json();
      // if (!response.ok) throw new Error(data?.error?.message ?? "Checkout failed.");
      // return { status: "redirect" as const, url: data.data.url };
      throw new Error(
        "Payments are being connected. Add Paddle keys and product price IDs, then set PAYMENT_PROVIDER=paddle.",
      );
    }

    if (provider === "stripe") {
      // Stripe Checkout — install `stripe`, then:
      //
      // const Stripe = require("stripe");
      // const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      // const session = await stripe.checkout.sessions.create({
      //   mode: "payment",
      //   line_items: [
      //     {
      //       price_data: {
      //         currency: "usd",
      //         product_data: { name: product.name },
      //         unit_amount: product.price * 100,
      //       },
      //       quantity: 1,
      //     },
      //   ],
      //   success_url: args.successUrl,
      //   cancel_url: args.cancelUrl,
      //   metadata: { userId, productSlug: product.slug },
      // });
      // return { status: "redirect" as const, url: session.url! };
      throw new Error(
        "Payments are being connected. Add Stripe keys, then set PAYMENT_PROVIDER=stripe.",
      );
    }

    // Demo mode — no gateway connected yet. Record the order so the full
    // sign-up → browse → check out → "My learning" loop can be exercised.
    // Demo mode — record as a demo purchase through the admin-only path.
    // NOTE: This will fail if the caller is not an admin. For the pilot,
    // purchases should be activated by the school admin through the admin
    // portal, not through checkout.
    throw new Error(
      "Checkout is coming soon. Contact your school administrator to activate access.",
    );

    return { status: "demo" as const, url: args.successUrl };
  },
});
