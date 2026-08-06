import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed
export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove
    }).index("email", ["email"]), // index for the email. do not remove or modify

    // purchases records orders for catalog products. The checkout action
    // (src/convex/payments.ts) inserts demo orders today; once a payment
    // gateway (Paddle or another) is wired up, its webhook should insert
    // pending/paid orders through purchases.recordPurchase.
    purchases: defineTable({
      userId: v.string(), // convex user id of the buyer
      productSlug: v.string(), // product slug from src/lib/catalog.ts
      productName: v.string(), // snapshot of the product name
      amount: v.number(), // price in cents
      currency: v.string(), // e.g. "usd"
      status: v.union(
        v.literal("demo"), // placed without a connected gateway
        v.literal("pending"), // payment started
        v.literal("paid"), // payment confirmed
      ),
      provider: v.string(), // "demo" | "paddle" | "stripe" | ...
    }).index("by_user", ["userId"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
