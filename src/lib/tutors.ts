/**
 * Human tutoring marketplace — public tutor directory.
 *
 * These are independent tutors (not Zorbi employees) who have been
 * reviewed for the marketplace. Bookings, reports and applications live in
 * Convex (src/convex/tutors.ts); this file is the public, read-only
 * catalog, consistent with how schools and leaderboards are seeded.
 *
 * Safety model: no phone numbers, emails or social links are published.
 * All communication and payment stays inside Zorbi.
 */

export type TutorVerification = "verified" | "background_checked" | "new";

export interface TutorReview {
  name: string;
  rating: number; // 1–5
  text: string;
}

export interface Tutor {
  id: string;
  name: string;
  subjects: string[];
  tagline: string;
  bio: string;
  qualifications: string[];
  experienceYears: number;
  /** The tutor sets their own hourly rate in whole USD. */
  hourlyRate: number;
  rating: number; // 1–5
  reviewCount: number;
  reviews: TutorReview[];
  languages: string[];
  responseTime: string;
  verification: TutorVerification;
  timezone: string;
}

export const TUTORS: Tutor[] = [
  {
    id: "priya-raman",
    name: "Dr. Priya Raman",
    subjects: ["Biology", "Chemistry", "Science"],
    tagline: "Patient explanations that make hard science click.",
    bio: "Former university lecturer with 12 years of classroom experience. I break dense topics into calm, step-by-step explanations and make sure you actually understand before we move on.",
    qualifications: ["PhD in Molecular Biology", "B.Ed. Science Education", "8+ years exam coaching"],
    experienceYears: 12,
    hourlyRate: 28,
    rating: 4.9,
    reviewCount: 214,
    reviews: [
      { name: "Aarav", rating: 5, text: "Explained cell biology in a way that finally stuck. Very patient." },
      { name: "Meera", rating: 5, text: "My exam prep went from panic to a clear plan. Highly recommend." },
      { name: "Kabir", rating: 4, text: "Great at simplifying — a little slow-paced if you're in a hurry." },
    ],
    languages: ["English", "Hindi", "Tamil"],
    responseTime: "Under 2 hours",
    verification: "verified",
    timezone: "IST (GMT+5:30)",
  },
  {
    id: "james-okafor",
    name: "James Okafor",
    subjects: ["Mathematics", "Physics"],
    tagline: "Math and physics without the fear.",
    bio: "I help students rebuild confidence in numbers from first principles. Expect worked examples, real-world analogies, and zero judgement about 'silly' questions.",
    qualifications: ["MSc Applied Mathematics", "IB Mathematics Examiner"],
    experienceYears: 9,
    hourlyRate: 24,
    rating: 4.8,
    reviewCount: 176,
    reviews: [
      { name: "Sofia", rating: 5, text: "Went from failing maths to a B+ in one term." },
      { name: "Rohan", rating: 5, text: "Finally understands why the formulas work, not just how to plug them in." },
    ],
    languages: ["English"],
    responseTime: "Under 1 hour",
    verification: "verified",
    timezone: "WAT (GMT+1)",
  },
  {
    id: "lena-fischer",
    name: "Dr. Lena Fischer",
    subjects: ["English", "Essay Writing", "Literature"],
    tagline: "From blank page to confident draft.",
    bio: "I coach essay writing, literary analysis and exam technique. My sessions focus on structure, argument and voice — and on making writing feel less intimidating.",
    qualifications: ["PhD English Literature", "Former College Essay Reader"],
    experienceYears: 10,
    hourlyRate: 26,
    rating: 4.9,
    reviewCount: 142,
    reviews: [
      { name: "Emma", rating: 5, text: "My college essay got me into my first-choice university. Thank you!" },
      { name: "Oliver", rating: 5, text: "Turned my rambling drafts into clear, structured essays." },
    ],
    languages: ["English", "German"],
    responseTime: "Under 3 hours",
    verification: "verified",
    timezone: "CET (GMT+1)",
  },
  {
    id: "marcus-bell",
    name: "Marcus Bell",
    subjects: ["Computer Science", "Programming", "Logic"],
    tagline: "Coding, concepts and computational thinking.",
    bio: "Software engineer turned tutor. I teach programming fundamentals through projects you actually care about, and break down logic problems until they feel obvious.",
    qualifications: ["BSc Computer Science", "Senior Software Engineer (ex-Fintech)"],
    experienceYears: 8,
    hourlyRate: 30,
    rating: 4.8,
    reviewCount: 121,
    reviews: [
      { name: "Grace", rating: 5, text: "Learned more in four sessions than a whole semester." },
      { name: "Daniel", rating: 5, text: "Great with beginners — very encouraging." },
    ],
    languages: ["English"],
    responseTime: "Under 1 hour",
    verification: "background_checked",
    timezone: "PST (GMT-8)",
  },
  {
    id: "sofia-mendes",
    name: "Sofia Mendes",
    subjects: ["History", "Geography", "Social Studies"],
    tagline: "Stories, dates and arguments that stick.",
    bio: "History isn't memorisation — it's narrative. I help students structure essays, use evidence properly and actually remember timelines by understanding why events happened.",
    qualifications: ["MA History", "Curriculum Developer"],
    experienceYears: 7,
    hourlyRate: 20,
    rating: 4.7,
    reviewCount: 98,
    reviews: [
      { name: "Charlotte", rating: 5, text: "Exam essays went from average to top of the class." },
      { name: "Yusuf", rating: 4, text: "Engaging sessions, helped me stay consistent." },
    ],
    languages: ["English", "Portuguese", "Spanish"],
    responseTime: "Under 4 hours",
    verification: "verified",
    timezone: "BRT (GMT-3)",
  },
  {
    id: "dev-patel",
    name: "Dev Patel",
    subjects: ["Chemistry", "Physics", "Science"],
    tagline: "Equations, reactions and exam technique.",
    bio: "Specialist in exam-focused chemistry and physics. Past-paper drills, mark-scheme awareness and the little techniques that turn knowledge into marks.",
    qualifications: ["MSc Chemistry", "Head of Science (former)"],
    experienceYears: 11,
    hourlyRate: 27,
    rating: 4.8,
    reviewCount: 163,
    reviews: [
      { name: "Ananya", rating: 5, text: "The past-paper method is genius. Went up two grade bands." },
      { name: "Kian", rating: 5, text: "Very clear about exactly what examiners want." },
    ],
    languages: ["English", "Gujarati"],
    responseTime: "Under 2 hours",
    verification: "verified",
    timezone: "IST (GMT+5:30)",
  },
  {
    id: "amara-okafor",
    name: "Amara Okafor",
    subjects: ["French", "Spanish", "Languages"],
    tagline: "Speak with confidence, not just memorise words.",
    bio: "Native speaker of three languages and a language-learning researcher. Conversational sessions that build real confidence alongside grammar and vocabulary.",
    qualifications: ["MA Applied Linguistics", "DELF Examiner"],
    experienceYears: 6,
    hourlyRate: 22,
    rating: 4.9,
    reviewCount: 87,
    reviews: [
      { name: "Layla", rating: 5, text: "I finally stopped translating in my head and started speaking." },
      { name: "Nora", rating: 5, text: "Fun, relaxed and genuinely useful." },
    ],
    languages: ["French", "Spanish", "English"],
    responseTime: "Under 3 hours",
    verification: "background_checked",
    timezone: "WAT (GMT+1)",
  },
  {
    id: "ethan-walker",
    name: "Ethan Walker",
    subjects: ["Economics", "Business", "Statistics"],
    tagline: "Diagrams, data and real-world examples.",
    bio: "Economics teacher with a data background. I make supply and demand, elasticities and statistics concrete with real-world examples and past-paper practice.",
    qualifications: ["MA Economics", "Certified Economics Teacher"],
    experienceYears: 8,
    hourlyRate: 25,
    rating: 4.7,
    reviewCount: 74,
    reviews: [
      { name: "Mateo", rating: 5, text: "Great at connecting theory to what's happening in the news." },
      { name: "Zara", rating: 4, text: "Solid sessions, good notes to keep after class." },
    ],
    languages: ["English"],
    responseTime: "Under 5 hours",
    verification: "background_checked",
    timezone: "CST (GMT-6)",
  },
  {
    id: "riya-iyer",
    name: "Riya Iyer",
    subjects: ["Mathematics", "Statistics", "Exam Prep"],
    tagline: "Calm, structured maths coaching for exam season.",
    bio: "I specialise in exam-season maths: weekly revision plans, spaced practice and the confidence work that exam anxiety quietly steals from capable students.",
    qualifications: ["BSc Mathematics", "Education Technology Specialist"],
    experienceYears: 5,
    hourlyRate: 18,
    rating: 4.6,
    reviewCount: 66,
    reviews: [
      { name: "Diya", rating: 5, text: "My anxiety around exams is gone. The plans are so clear." },
      { name: "Ishaan", rating: 4, text: "Really helped me build a revision routine." },
    ],
    languages: ["English", "Tamil"],
    responseTime: "Under 2 hours",
    verification: "new",
    timezone: "IST (GMT+5:30)",
  },
];

export function getTutor(id: string): Tutor | undefined {
  return TUTORS.find((tutor) => tutor.id === id);
}

export function uniqueTutorSubjects(): string[] {
  return [...new Set(TUTORS.flatMap((tutor) => tutor.subjects))].sort();
}
