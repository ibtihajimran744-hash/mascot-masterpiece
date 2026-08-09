/**
 * Zorbi pricing — the single source of truth for plan pricing and the
 * affiliate program. Change a price here and it updates everywhere the
 * site reads plans. Do not hardcode prices elsewhere.
 *
 * The student model is intentionally simple — there are exactly three ways
 * to use Zorbi as a student:
 *   1. Individually        → $5/month
 *   2. Through your school → FREE (your school is a Zorbi partner)
 *   3. Bring your school   → FREE + 30% recurring (you become an affiliate)
 * A student never pays both the individual subscription and school access.
 */

/** Commission an affiliate earns on qualifying referred purchases (30%). */
export const AFFILIATE_COMMISSION_RATE = 0.3;

export type PlanAction = "auth" | "contact" | "schools" | "affiliate";

export interface Plan {
  name: string;
  audience: string;
  /** Display price, e.g. "$5" or "FREE". */
  price: string;
  /** Display period, e.g. "/month". */
  period: string;
  description: string;
  cta: string;
  /** Internal target for the primary action. */
  action: PlanAction;
  /** Catalog slug when the plan is purchasable through checkout. */
  productSlug?: string;
  highlighted?: boolean;
  /** Short availability label, e.g. "Coming at launch" or "Planned launch pricing". */
  badge?: string;
  /** One-line plain-English label, e.g. "$5 on your own". */
  label?: string;
  /** Small reassurance line shown under the CTA. */
  footnote?: string;
  features: string[];
}

/** The three ways a student can use Zorbi. */
export const STUDENT_PLANS: Plan[] = [
  {
    name: "Individual",
    audience: "Joining Zorbi on your own",
    price: "$5",
    period: "/month",
    label: "$5 on your own",
    description:
      "For students joining Zorbi individually, without a Zorbi-affiliated school. You get the full individual Zorbi Student experience.",
    cta: "Join the Waitlist",
    action: "auth",
    productSlug: "zorbi-companion",
    badge: "Coming at launch",
    footnote: "Pay nothing until Zorbi launches.",
    features: [
      "Advanced AI tutor access",
      "Personalized learning assistance and study plans",
      "Progress tracking and weekly reviews",
      "XP, levels, streaks and achievements",
      "Human tutoring marketplace access — at launch",
      "Priority support from the Zorbi team",
    ],
  },
  {
    name: "Through Your School",
    audience: "Your school is a Zorbi partner",
    price: "FREE",
    period: "covered by your school",
    label: "$0 through your school",
    description:
      "If your school is a Zorbi partner, your access is covered by your school — no individual subscription needed. Your school pays, so you don't.",
    cta: "Find Your School",
    action: "schools",
    highlighted: true,
    badge: "The free route",
    footnote: "Check whether your school is already on Zorbi.",
    features: [
      "Zorbi access through your school",
      "School learning environment",
      "School resources and documents",
      "School rankings and leaderboards",
      "AI learning features via the school plan",
    ],
  },
  {
    name: "Bring Your School",
    audience: "Your school hasn't joined yet",
    price: "FREE",
    period: "+ 30% recurring",
    label: "Bring your school → $0 + earn 30%",
    description:
      "Become a Zorbi Affiliate, share your unique referral link with your school, and get Zorbi through them for free once they join — plus 30% of qualifying recurring payments.",
    cta: "Become an Affiliate",
    action: "affiliate",
    badge: "Launch feature",
    footnote: "Commissions begin when Zorbi launches.",
    features: [
      "Unique referral link or code",
      "School referral tracking",
      "FREE Zorbi access once your school is a qualifying Zorbi customer",
      "30% recurring commission on qualifying school payments",
    ],
  },
];

/** Plans for schools and institutions. */
export const SCHOOL_PLANS: Plan[] = [
  {
    name: "School",
    audience: "For schools and classrooms",
    price: "$4",
    period: "/student/mo",
    description:
      "A complete learning ecosystem for your whole school — the school pays for its students, so students don't need individual $5/month subscriptions.",
    cta: "Partner With Zorbi",
    action: "contact",
    badge: "Planned launch pricing",
    features: [
      "School admin account and dashboard",
      "Create and manage student accounts",
      "Upload study resources for the whole school",
      "Public school profile and nationwide rankings",
      "School leaderboards and competitions",
      "Analytics and engagement tracking",
      "AI learning tools for every student",
    ],
  },
  {
    name: "Enterprise",
    audience: "For districts and institutions",
    price: "Custom",
    period: "annual",
    description:
      "Multi-campus deployments, advanced security, and a dedicated team that grows with you.",
    cta: "Talk to us",
    action: "contact",
    features: [
      "Multi-campus management and cross-institution analytics",
      "SSO / SAML and advanced role-based permissions",
      "Custom integrations with your LMS",
      "Dedicated success manager and onboarding",
      "Private cloud or on-premise options",
      "SLA-backed support, 24/7",
    ],
  },
];

/** Combined list of every plan. */
export const PLANS: Plan[] = [...STUDENT_PLANS, ...SCHOOL_PLANS];

export function getPlanByProductSlug(slug: string): Plan | undefined {
  return PLANS.find((plan) => plan.productSlug === slug);
}

export function formatCommissionRate(): string {
  return `${Math.round(AFFILIATE_COMMISSION_RATE * 100)}%`;
}
