/**
 * Zorbi pricing — the single source of truth for plan pricing and the
 * affiliate program. Change a price here and it updates everywhere the
 * site reads plans. Do not hardcode prices elsewhere.
 */

/** Commission an affiliate earns on qualifying referred purchases (30%). */
export const AFFILIATE_COMMISSION_RATE = 0.3;

export interface Plan {
  name: string;
  audience: string;
  /** Display price, e.g. "$5". */
  price: string;
  /** Display period, e.g. "/month". */
  period: string;
  description: string;
  cta: string;
  /** Internal target for the primary action. */
  action: "auth" | "contact";
  /** Catalog slug when the plan is purchasable through checkout. */
  productSlug?: string;
  highlighted?: boolean;
  /** Short availability label, e.g. "Coming at launch" or "Planned launch pricing". */
  badge?: string;
  features: string[];
}

export const PLANS: Plan[] = [
  {
    name: "Student",
    audience: "Free for individual learners",
    price: "$0",
    period: "forever",
    description:
      "Everything you need to start learning smarter — free, for as long as you study. Part of the planned launch offering.",
    cta: "Join the Waitlist",
    action: "auth",
    badge: "Coming at launch",
    features: [
      "Daily AI tutor conversations",
      "Quizzes and practice on any topic",
      "XP, levels, streaks and achievements",
      "Explore public leaderboards",
      "Join school and class rankings",
    ],
  },
  {
    name: "Zorbi Student",
    audience: "The main individual subscription",
    price: "$5",
    period: "/month",
    description:
      "Advanced AI tutoring, personalized study assistance and every premium learning feature — plus access to the human tutoring marketplace. Planned pricing for launch.",
    cta: "Join the Waitlist",
    action: "auth",
    productSlug: "zorbi-companion",
    highlighted: true,
    badge: "Coming at launch",
    features: [
      "Advanced AI tutor access, unlimited",
      "Personalized learning assistance and study plans",
      "Full progress tracking and weekly reviews",
      "All XP, level, streak and achievement features",
      "Premium learning features and competition rewards",
      "Human tutoring marketplace access",
      "Priority support from the Zorbi team",
    ],
  },
  {
    name: "School",
    audience: "For schools and classrooms",
    price: "$4",
    period: "/student/mo",
    description:
      "A complete learning ecosystem for your school — one plan covers your whole student community, not individual student subscriptions. Planned launch pricing.",
    cta: "Partner With Zorbi",
    action: "contact",
    badge: "Planned launch pricing",
    features: [
      "School admin account and dashboard",
      "Create and manage student accounts",
      "Manage teachers, classes and timetables",
      "Upload study resources for the whole school",
      "School profile and nationwide rankings",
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

export function getPlanByProductSlug(slug: string): Plan | undefined {
  return PLANS.find((plan) => plan.productSlug === slug);
}

export function formatCommissionRate(): string {
  return `${Math.round(AFFILIATE_COMMISSION_RATE * 100)}%`;
}
