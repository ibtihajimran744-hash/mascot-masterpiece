/**
 * Zorbi catalog — shared between the frontend (catalog, detail, checkout)
 * and the Convex checkout action. Prices are in USD dollars; the checkout
 * action converts to cents. When the business is ready, add `priceId`
 * (Paddle price id) per product so the payment gateway seam can use it.
 */

export type ProductCategory = "program" | "membership";

export interface Product {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: ProductCategory;
  /** Price in whole USD dollars. */
  price: number;
  billing: "one-time" | "monthly";
  durationLabel: string;
  level: string;
  includes: string[];
  featured?: boolean;
  order: number;
  /**
   * Pre-launch products cannot be purchased yet. Instead of checkout they
   * show a "Join the Waitlist" flow until Zorbi launches.
   */
  prelaunch?: boolean;
}

export const PRODUCTS: Product[] = [
  {
    slug: "zorbi-companion",
    name: "Zorbi Student",
    tagline: "The main Zorbi subscription — advanced AI tutoring, every day.",
    description:
      "The full Zorbi experience for individual students. Advanced AI tutoring, personalized study assistance, complete progress tracking and every gamified feature — plus access to the human tutoring marketplace, all in one subscription.",
    category: "membership",
    price: 5,
    billing: "monthly",
    durationLabel: "Monthly",
    level: "Everyone",
    includes: [
      "Advanced AI tutor access — unlimited",
      "Personalized learning assistance and study plans",
      "Full progress tracking and weekly reviews",
      "All XP, level, streak and achievement features",
      "Premium learning features and competition rewards",
      "Human tutoring marketplace access",
      "Priority support from the Zorbi team",
    ],
    featured: true,
    order: 1,
    prelaunch: true,
  },
  {
    slug: "focused-study-foundations",
    name: "Foundations of Focused Study",
    tagline: "Six weeks to calmer, sharper study habits.",
    description:
      "A structured introduction to evidence-based study technique. Learn how to plan a semester, protect your focus, and build a routine that actually holds — with Zorbi guiding each week's work.",
    category: "program",
    price: 49,
    billing: "one-time",
    durationLabel: "6 weeks",
    level: "Beginner",
    includes: [
      "12 guided lessons, one per session",
      "Weekly review drills and checkpoints",
      "Printable worksheets and templates",
      "Lifetime access, including future updates",
    ],
    order: 2,
  },
  {
    slug: "math-without-fear",
    name: "Math, Without the Fear",
    tagline: "A calm, patient path through the numbers.",
    description:
      "Math anxiety is learned — and it can be unlearned. This program rebuilds your confidence from first principles, using spaced practice and clear, friendly explanations for the concepts students struggle with most.",
    category: "program",
    price: 79,
    billing: "one-time",
    durationLabel: "8 weeks",
    level: "Beginner to intermediate",
    includes: [
      "Core concept video walkthroughs",
      "Spaced practice problem sets",
      "Progress check-ins with Zorbi",
      "Lifetime access, including future updates",
    ],
    featured: true,
    order: 3,
  },
  {
    slug: "memory-that-lasts",
    name: "Memory That Lasts",
    tagline: "Retain more with less effort.",
    description:
      "Forget cramming. This program teaches the spaced repetition and active recall methods that make knowledge stick, then puts them to work across all of your subjects with Zorbi's daily review prompts.",
    category: "program",
    price: 69,
    billing: "one-time",
    durationLabel: "5 weeks",
    level: "All levels",
    includes: [
      "Method guides for spaced repetition",
      "Daily review prompts powered by Zorbi",
      "Subject templates you keep forever",
      "Lifetime access, including future updates",
    ],
    featured: true,
    order: 4,
  },
  {
    slug: "essay-craft",
    name: "Essay Craft: Writing with Clarity",
    tagline: "From blank page to confident draft.",
    description:
      "A practical writing program for students who freeze at the blank page. Develop clear arguments, structured outlines, and polished prose — with Zorbi as your tireless editor and sounding board.",
    category: "program",
    price: 59,
    billing: "one-time",
    durationLabel: "4 weeks",
    level: "All levels",
    includes: [
      "Outlining and drafting frameworks",
      "Feedback loops with Zorbi's editor",
      "Style and clarity checklists",
      "Lifetime access, including future updates",
    ],
    order: 5,
  },
  {
    slug: "exam-season-bootcamp",
    name: "Exam Season Bootcamp",
    tagline: "Your final stretch, mapped out day by day.",
    description:
      "When the exam calendar looms, this four-week intensive turns panic into a plan. Daily targets, past-paper drills, and Zorbi check-ins keep you accountable from the first revision day to the night before.",
    category: "program",
    price: 89,
    billing: "one-time",
    durationLabel: "4 weeks",
    level: "Intermediate",
    includes: [
      "Day-by-day revision schedule",
      "Past-paper practice drills",
      "Daily accountability check-ins",
      "Lifetime access, including future updates",
    ],
    order: 6,
  },
];

export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}

export function formatPrice(product: Product): string {
  if (product.billing === "monthly") {
    return `$${product.price}/mo`;
  }
  return `$${product.price}`;
}
