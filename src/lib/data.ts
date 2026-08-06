/**
 * Public content for Achievo — leaderboards, schools, competitions, blog,
 * pricing and FAQs. Deterministic (seeded) generation keeps the demo data
 * stable between reloads while giving the site real depth.
 */

/* ------------------------------------------------------------------ */
/* Seeded RNG                                                          */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  "Aarav", "Sofia", "Liam", "Ananya", "Noah", "Meera", "Ethan", "Ishaan",
  "Mia", "Kabir", "Emma", "Rohan", "Olivia", "Arjun", "Ava", "Vihaan",
  "Isabella", "Aditya", "Amelia", "Dev", "Charlotte", "Riya", "Lucas",
  "Priya", "Henry", "Naina", "Jack", "Saanvi", "Oliver", "Aadhya",
  "Daniel", "Zara", "Mateo", "Diya", "Elijah", "Nikhil", "Grace", "Samar",
  "Hana", "Kian", "Layla", "Omar", "Freya", "Yusuf", "Nora", "Ibrahim",
];

const LAST_NAMES = [
  "Sharma", "Chen", "Patel", "Johnson", "Kumar", "Kim", "Gupta", "Walker",
  "Singh", "Nguyen", "Rao", "Brown", "Iyer", "Davis", "Reddy", "Martin",
  "Nair", "Wilson", "Das", "Taylor", "Menon", "Anderson", "Kaur", "Thomas",
  "Bhatt", "Moore", "Verma", "Jackson", "Joshi", "White", "Desai", "Harris",
  "Krishnan", "Lewis", "Nanda", "Walker", "Sundaram", "Clark", "Pillai",
  "Lopez", "Chopra", "Young", "Agarwal", "Hill", "Mehta", "Scott",
];

const BADGES = [
  "Focus", "Consistency", "Quiz Master", "Early Bird", "Marathon",
  "Scholar", "Team Player", "Climber", "Precision", "Explorer",
];

/* ------------------------------------------------------------------ */
/* Schools                                                             */
/* ------------------------------------------------------------------ */

export interface School {
  slug: string;
  name: string;
  city: string;
  country: string;
  board: string;
  type: string;
  students: number;
  teachers: number;
  xp: number;
  avgStreak: number;
  nationalRank: number;
  cityRank: number;
  achievements: string[];
  competitions: { name: string; status: "Live" | "Upcoming" | "Finished" }[];
  announcements: string[];
  featuredStudents: { name: string; xp: number; level: number }[];
  gallery: string[];
  description: string;
  joinedYear: number;
}

export const SCHOOLS: School[] = [
  {
    slug: "meridian-school-of-science",
    name: "Meridian School of Science",
    city: "Bengaluru",
    country: "India",
    board: "CBSE",
    type: "Private",
    students: 3100,
    teachers: 210,
    xp: 5620000,
    avgStreak: 32,
    nationalRank: 1,
    cityRank: 1,
    achievements: [
      "National Science Fair Champions 2026",
      "CBSE Topper School 2025",
      "AI Innovation Award 2025",
      "Inter-School Quiz Winners 2025",
    ],
    competitions: [
      { name: "National STEM Olympiad", status: "Live" },
      { name: "World Quiz Championship", status: "Upcoming" },
    ],
    announcements: [
      "New AI Study Lab now open to Grades 11–12",
      "Semester exams begin March 2 — revision schedules are live in Achievo",
    ],
    featuredStudents: [
      { name: "Aarav Sharma", xp: 48210, level: 96 },
      { name: "Ananya Iyer", xp: 45120, level: 90 },
      { name: "Kabir Nair", xp: 41050, level: 82 },
    ],
    gallery: ["#dfe7f5", "#e8ecf8", "#d8e3f2", "#eef1f8", "#dfe9f7", "#e4e9f4"],
    description:
      "Meridian is a research-oriented school in Bengaluru that treats curiosity as a subject. Its students lead the national leaderboard, run the school's AI club, and publish more than 200 study sets every week.",
    joinedYear: 2018,
  },
  {
    slug: "bluebell-international-academy",
    name: "Bluebell International Academy",
    city: "Mumbai",
    country: "India",
    board: "IB",
    type: "Private",
    students: 2400,
    teachers: 180,
    xp: 4280000,
    avgStreak: 26,
    nationalRank: 3,
    cityRank: 1,
    achievements: [
      "IB Excellence Award 2025",
      "National STEM Finalists 2026",
      "City Debate Champions 2025",
    ],
    competitions: [
      { name: "National STEM Olympiad", status: "Live" },
      { name: "Science Fair Sprint", status: "Upcoming" },
    ],
    announcements: [
      "Winter exam schedule released",
      "Grade 11 parent–teacher meetings on Friday",
    ],
    featuredStudents: [
      { name: "Sofia Fernandes", xp: 39400, level: 79 },
      { name: "Rohan Mehta", xp: 36280, level: 73 },
    ],
    gallery: ["#e6ecf6", "#dde6f4", "#eef1f9", "#e0e8f5", "#d9e4f4", "#e8edf7"],
    description:
      "Bluebell pairs a rigorous IB diploma with one of the strongest humanities and debate programmes in the city. Their students consistently hold the top city ranks and run mentorship circles for younger grades.",
    joinedYear: 2012,
  },
  {
    slug: "riverview-high-school",
    name: "Riverview High School",
    city: "Austin",
    country: "United States",
    board: "AP Curriculum",
    type: "Public",
    students: 1850,
    teachers: 120,
    xp: 3140000,
    avgStreak: 21,
    nationalRank: 8,
    cityRank: 1,
    achievements: [
      "State Robotics Winners 2025",
      "AP Scholar Honor Roll 2025",
      "Community Service Award 2024",
    ],
    competitions: [
      { name: "Math Masters Cup", status: "Live" },
      { name: "Spelling Bee Nationals", status: "Upcoming" },
    ],
    announcements: [
      "AP exam registration closes Friday",
      "Robotics club tryouts — sign up in the library",
    ],
    featuredStudents: [
      { name: "Ethan Walker", xp: 33750, level: 68 },
      { name: "Mia Johnson", xp: 30480, level: 61 },
    ],
    gallery: ["#e3e9f4", "#eef1f8", "#dce6f4", "#e8edf6", "#e1e8f3", "#eef2f9"],
    description:
      "A neighbourhood public school with an outsized robotics and science record. Riverview uses Achievo across every AP classroom, and its weekly review circles are the most active in the state.",
    joinedYear: 2019,
  },
  {
    slug: "kingsbridge-grammar",
    name: "Kingsbridge Grammar",
    city: "London",
    country: "United Kingdom",
    board: "National Curriculum",
    type: "Public",
    students: 1450,
    teachers: 95,
    xp: 2860000,
    avgStreak: 24,
    nationalRank: 11,
    cityRank: 2,
    achievements: [
      "UK Maths Challenge Gold 2025",
      "National Reading Initiative Award",
      "Duke of Edinburgh Partner School",
    ],
    competitions: [
      { name: "World Quiz Championship", status: "Live" },
      { name: "Reading Challenge 2026", status: "Finished" },
    ],
    announcements: [
      "Year 11 mock exam timetable is out",
      "Library extended hours during revision week",
    ],
    featuredStudents: [
      { name: "Charlotte Wilson", xp: 29560, level: 59 },
      { name: "Oliver Davies", xp: 27890, level: 56 },
    ],
    gallery: ["#e5eaf4", "#dde5f3", "#eef1f8", "#e2e9f5", "#dae3f2", "#e9edf7"],
    description:
      "Kingsbridge is a selective grammar with a quiet, disciplined culture. It runs the capital's largest reading programme, and its sixth form uses Achievo to coach younger students through mock exams.",
    joinedYear: 2017,
  },
  {
    slug: "orchard-fields-college",
    name: "Orchard Fields College",
    city: "Singapore",
    country: "Singapore",
    board: "IGCSE",
    type: "Private",
    students: 1200,
    teachers: 102,
    xp: 2910000,
    avgStreak: 27,
    nationalRank: 9,
    cityRank: 1,
    achievements: [
      "Singapore Math Olympiad Gold 2025",
      "Green School Award 2025",
      "Debate League Finalists",
    ],
    competitions: [
      { name: "World Quiz Championship", status: "Live" },
      { name: "Science Fair Sprint", status: "Upcoming" },
    ],
    announcements: [
      "IGCSE coursework deadline — submit via Achievo uploads",
      "Sustainability week starts Monday",
    ],
    featuredStudents: [
      { name: "Layla Tan", xp: 31240, level: 62 },
      { name: "Kian Lim", xp: 29680, level: 60 },
    ],
    gallery: ["#dfe9f7", "#e7edf6", "#dbe5f3", "#eef1f9", "#e1e9f5", "#d8e3f2"],
    description:
      "Orchard Fields blends the IGCSE with a strong sustainability and leadership curriculum. Its students hold Singapore's top streaks and run weekly cross-school study jams on the platform.",
    joinedYear: 2020,
  },
  {
    slug: "al-noor-model-school",
    name: "Al Noor Model School",
    city: "Dubai",
    country: "United Arab Emirates",
    board: "CBSE",
    type: "Private",
    students: 2700,
    teachers: 175,
    xp: 3960000,
    avgStreak: 23,
    nationalRank: 5,
    cityRank: 1,
    achievements: [
      "GCC Debate Champions 2025",
      "STEM Excellence Award 2025",
      "Sports & Studies Balance Prize",
    ],
    competitions: [
      { name: "National STEM Olympiad", status: "Live" },
      { name: "Spelling Bee Nationals", status: "Upcoming" },
    ],
    announcements: [
      "Annual sports day moved to March 12",
      "Grade 10 revision camp sign-ups are open",
    ],
    featuredStudents: [
      { name: "Zara Al-Farsi", xp: 38400, level: 77 },
      { name: "Omar Rashid", xp: 35120, level: 71 },
    ],
    gallery: ["#e2e9f5", "#eef1f9", "#dde6f4", "#e6ecf6", "#dbe5f3", "#e9edf7"],
    description:
      "Al Noor is one of the Gulf's largest CBSE schools, known for a balanced culture of academics and sport. Its debating society has won three consecutive GCC championships.",
    joinedYear: 2016,
  },
  {
    slug: "pacific-crest-academy",
    name: "Pacific Crest Academy",
    city: "San Francisco",
    country: "United States",
    board: "IB",
    type: "Private",
    students: 980,
    teachers: 88,
    xp: 2240000,
    avgStreak: 30,
    nationalRank: 14,
    cityRank: 2,
    achievements: [
      "Model UN Best Delegation 2025",
      "Robotics Semifinalists 2025",
      "Design Thinking Showcase Winner",
    ],
    competitions: [
      { name: "World Quiz Championship", status: "Live" },
      { name: "Science Fair Sprint", status: "Upcoming" },
    ],
    announcements: [
      "CAS project showcase this Thursday",
      "Final IB internal assessment dates confirmed",
    ],
    featuredStudents: [
      { name: "Grace Chen", xp: 33920, level: 69 },
      { name: "Mateo Garcia", xp: 31560, level: 64 },
    ],
    gallery: ["#e7edf6", "#dfe8f4", "#eef1f9", "#e0e8f5", "#dce6f3", "#e9eef7"],
    description:
      "A small IB school on the Pacific coast with an outsized creative streak. Pacific Crest students run one of the platform's most collaborative study groups, sharing annotated notes across grades.",
    joinedYear: 2021,
  },
  {
    slug: "harborview-charter-school",
    name: "Harborview Charter School",
    city: "Chicago",
    country: "United States",
    board: "Charter",
    type: "Charter",
    students: 860,
    teachers: 64,
    xp: 1680000,
    avgStreak: 19,
    nationalRank: 22,
    cityRank: 3,
    achievements: [
      "City Coding Challenge Winners 2025",
      "Music Programme Award 2025",
      "Attendance Excellence 2024",
    ],
    competitions: [
      { name: "Math Masters Cup", status: "Live" },
      { name: "Reading Challenge 2026", status: "Finished" },
    ],
    announcements: [
      "Coding club meets Tuesdays after school",
      "Family engagement night — March 4",
    ],
    featuredStudents: [
      { name: "Amelia Brooks", xp: 25410, level: 51 },
      { name: "Daniel Reyes", xp: 23870, level: 48 },
    ],
    gallery: ["#e4eaf5", "#eef1f8", "#dfe7f4", "#e6ecf6", "#dde6f3", "#eaEef7"],
    description:
      "Harborview is a community charter with a nationally recognised coding and music programme. Its teachers use Achievo to keep every student visible, whatever their starting point.",
    joinedYear: 2022,
  },
  {
    slug: "stratford-stem-institute",
    name: "Stratford STEM Institute",
    city: "Sydney",
    country: "Australia",
    board: "National Curriculum",
    type: "Private",
    students: 1500,
    teachers: 130,
    xp: 3420000,
    avgStreak: 29,
    nationalRank: 7,
    cityRank: 1,
    achievements: [
      "National Physics Olympiad Finalists 2026",
      "Innovation Showcase Winner 2025",
      "Maths Relay Champions 2025",
    ],
    competitions: [
      { name: "National STEM Olympiad", status: "Live" },
      { name: "Spelling Bee Nationals", status: "Upcoming" },
    ],
    announcements: [
      "Physics Olympiad selection tests — register now",
      "Term 1 reports available in the dashboard",
    ],
    featuredStudents: [
      { name: "Freya Mitchell", xp: 36250, level: 73 },
      { name: "Yusuf Ali", xp: 33890, level: 69 },
    ],
    gallery: ["#dfe8f4", "#e7edf6", "#dbe4f3", "#eef1f8", "#e1e9f5", "#d9e3f2"],
    description:
      "Stratford is a specialist STEM institute with a pipeline into national olympiad teams. Its students keep the country's highest average streak and publish rigorous, well-cited study sets.",
    joinedYear: 2015,
  },
];

/* ------------------------------------------------------------------ */
/* Students & leaderboards                                             */
/* ------------------------------------------------------------------ */

export interface Student {
  id: string;
  name: string;
  school: string;
  city: string;
  country: string;
  className: string;
  xp: number;
  level: number;
  achievements: number;
  streak: number;
  badges: string[];
  /** Rank change vs. the previous period: +up, −down, 0 unchanged. */
  change: number;
}

const SCHOOL_LOOKUP = SCHOOLS.map((s) => ({
  name: s.name,
  city: s.city,
  country: s.country,
}));

function generateStudents(seed: number, count: number): Student[] {
  const rng = mulberry32(seed);
  const students: Student[] = [];
  for (let i = 0; i < count; i++) {
    const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
    const school = SCHOOL_LOOKUP[Math.floor(rng() * SCHOOL_LOOKUP.length)];
    const xp = Math.round((1400 + rng() * 47000) / 10) * 10;
    const streak = 1 + Math.floor(rng() * 58);
    const achievements = Math.floor(rng() * 22);
    const badgeCount = 2 + Math.floor(rng() * 3);
    const badges = new Set<string>();
    while (badges.size < badgeCount) {
      badges.add(BADGES[Math.floor(rng() * BADGES.length)]);
    }
    students.push({
      id: `${seed}-${i}`,
      name: `${first} ${last}`,
      school: school.name,
      city: school.city,
      country: school.country,
      className: `Grade ${9 + Math.floor(rng() * 4)} · ${
        ["A", "B", "C"][Math.floor(rng() * 3)]
      }`,
      xp,
      level: Math.floor(xp / 500) + 1,
      achievements,
      streak,
      badges: [...badges],
      change: Math.floor(rng() * 21) - 10,
    });
  }
  return students.sort((a, b) => b.xp - a.xp);
}

export const WEEKLY_STUDENTS = generateStudents(7, 48);
export const MONTHLY_STUDENTS = generateStudents(13, 48);

export type LeaderboardScope = "global" | "country" | "city" | "school" | "class";

export function uniqueCountries(): string[] {
  return [...new Set(SCHOOLS.map((s) => s.country))].sort();
}

export function uniqueCities(): string[] {
  return [...new Set(SCHOOLS.map((s) => s.city))].sort();
}

export function uniqueClasses(students: Student[]): string[] {
  return [...new Set(students.map((s) => s.className))].sort().slice(0, 14);
}

export function filterStudents(
  students: Student[],
  scope: LeaderboardScope,
  value: string,
): Student[] {
  if (scope === "global") return students;
  const key =
    scope === "country"
      ? "country"
      : scope === "city"
        ? "city"
        : scope === "school"
          ? "school"
          : "className";
  return students.filter((s) => s[key] === value);
}

/* ------------------------------------------------------------------ */
/* Competitions                                                        */
/* ------------------------------------------------------------------ */

export interface CompetitionTeam {
  name: string;
  slug?: string;
  score: number;
  xp: number;
}

export interface Competition {
  slug: string;
  name: string;
  scope: "Schools" | "Classes";
  status: "Live" | "Upcoming" | "Finished";
  /** Milliseconds until the event ends (live) or begins (upcoming). */
  timeMs: number;
  teams: CompetitionTeam[];
  reward: string;
  participants: number;
  region: string;
  winner?: string;
}

export const COMPETITIONS: Competition[] = [
  {
    slug: "national-stem-olympiad",
    name: "National STEM Olympiad",
    scope: "Schools",
    status: "Live",
    timeMs: 1000 * 60 * 60 * 53,
    reward: "Championship trophy + 3 months of Achievo Pro for every participant",
    participants: 420,
    region: "National",
    teams: [
      { name: "Meridian School of Science", slug: "meridian-school-of-science", score: 12840, xp: 8420 },
      { name: "Bluebell International Academy", slug: "bluebell-international-academy", score: 11420, xp: 7310 },
      { name: "Stratford STEM Institute", slug: "stratford-stem-institute", score: 9805, xp: 6540 },
      { name: "Pacific Crest Academy", slug: "pacific-crest-academy", score: 8450, xp: 5920 },
    ],
  },
  {
    slug: "math-masters-cup",
    name: "Math Masters Cup",
    scope: "Classes",
    status: "Live",
    timeMs: 1000 * 60 * 60 * 26,
    reward: "Class pizza day + exclusive Math Master badges",
    participants: 148,
    region: "Austin · Chicago",
    teams: [
      { name: "Grade 12 · A", score: 890, xp: 620 },
      { name: "Grade 11 · B", score: 845, xp: 585 },
      { name: "Grade 10 · A", score: 812, xp: 552 },
      { name: "Grade 9 · C", score: 766, xp: 510 },
    ],
  },
  {
    slug: "world-quiz-championship",
    name: "World Quiz Championship",
    scope: "Schools",
    status: "Live",
    timeMs: 1000 * 60 * 60 * 118,
    reward: "Championship trophy + a feature story on the Achievo blog",
    participants: 512,
    region: "Worldwide",
    teams: [
      { name: "Orchard Fields College", slug: "orchard-fields-college", score: 9620, xp: 6110 },
      { name: "Kingsbridge Grammar", slug: "kingsbridge-grammar", score: 9140, xp: 5880 },
      { name: "Al Noor Model School", slug: "al-noor-model-school", score: 8710, xp: 5540 },
      { name: "Harborview Charter School", slug: "harborview-charter-school", score: 7480, xp: 4760 },
    ],
  },
  {
    slug: "science-fair-sprint",
    name: "Science Fair Sprint",
    scope: "Schools",
    status: "Upcoming",
    timeMs: 1000 * 60 * 60 * 24 * 12,
    reward: "Prototype funding + a lab day with the Achievo science team",
    participants: 96,
    region: "Regional",
    teams: [
      { name: "Bluebell International Academy", score: 0, xp: 0 },
      { name: "Orchard Fields College", score: 0, xp: 0 },
      { name: "Pacific Crest Academy", score: 0, xp: 0 },
    ],
  },
  {
    slug: "spelling-bee-nationals",
    name: "Spelling Bee Nationals",
    scope: "Schools",
    status: "Upcoming",
    timeMs: 1000 * 60 * 60 * 24 * 34,
    reward: "National trophy + Spotlight interview on the blog",
    participants: 230,
    region: "National",
    teams: [
      { name: "Stratford STEM Institute", score: 0, xp: 0 },
      { name: "Al Noor Model School", score: 0, xp: 0 },
      { name: "Riverview High School", score: 0, xp: 0 },
    ],
  },
  {
    slug: "reading-challenge-2026",
    name: "Reading Challenge 2026",
    scope: "Schools",
    status: "Finished",
    timeMs: -1000 * 60 * 60 * 24 * 3,
    reward: "12,000 books read across the community",
    participants: 810,
    region: "Worldwide",
    winner: "Meridian School of Science",
    teams: [
      { name: "Meridian School of Science", score: 1240, xp: 9100 },
      { name: "Kingsbridge Grammar", score: 1110, xp: 8120 },
      { name: "Harborview Charter School", score: 968, xp: 7200 },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Blog                                                                */
/* ------------------------------------------------------------------ */

export interface BlogSection {
  heading?: string;
  paragraphs: string[];
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  role: string;
  date: string;
  readTime: string;
  accent: string;
  sections: BlogSection[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "train-an-ai-tutor-on-your-own-notes",
    title: "How to train an AI tutor on your own notes",
    excerpt:
      "Upload your PDFs, slides and handwritten notes, and Achievo builds a tutor that answers from your material — not from the internet.",
    category: "AI Study Tips",
    author: "Dr. Priya Raman",
    role: "Head of Learning Science",
    date: "2026-07-28",
    readTime: "6 min read",
    accent: "#9db8ff",
    sections: [
      {
        heading: "Why your material matters",
        paragraphs: [
          "Textbooks explain concepts in general terms, but your course has its own emphasis — your teacher's examples, your syllabus, the way marks are awarded. A tutor that only knows general knowledge can answer questions, but it can't answer them the way your course expects.",
          "When Achievo trains on your own notes, PDFs, books and slides, it grounds every answer in the material you'll actually be examined on. It can quote your lecture slides, reference the exact page of your textbook, and explain a concept using the notation your class uses.",
        ],
      },
      {
        heading: "How it works",
        paragraphs: [
          "Upload your files in the AI Tutor — we accept PDFs, Word documents, PowerPoint decks and text notes. Achievo indexes each document, understands its structure, and maps the ideas to a knowledge graph of your subject.",
          "The whole process takes a few minutes. You don't need to tag, organise or clean anything: the tutor figures out which chapter a concept belongs to, and it updates as you upload new material through the year.",
        ],
      },
      {
        heading: "Good questions to ask",
        paragraphs: [
          "The best questions are the ones your teacher would ask: “Explain the Krebs cycle using the notation from Lecture 6”, “Generate five practice questions on Chapter 3”, or “Where did we cover hypothesis testing, and what were the three assumptions?”.",
          "Every answer is cited, so you can jump straight back to the source slide or page and verify it yourself — the way a good study partner would.",
        ],
      },
    ],
  },
  {
    slug: "spaced-repetition-in-five-minutes",
    title: "Spaced repetition, explained in five minutes",
    excerpt:
      "The single most effective study technique ever measured — and the simplest to set up.",
    category: "Learning Techniques",
    author: "James Okafor",
    role: "Curriculum Lead",
    date: "2026-07-14",
    readTime: "5 min read",
    accent: "#a8bcf0",
    sections: [
      {
        paragraphs: [
          "Your memory fades on a predictable curve. Learn something today and, without review, you'll forget most of it within a week. Spaced repetition simply schedules reviews at the moments when you're about to forget — which retrains your brain to remember far longer, for far less effort.",
        ],
      },
      {
        heading: "The practical version",
        paragraphs: [
          "You don't need an app to start. After a study session, review the material the next day, then three days later, then a week later, then a month later. Each review should be an active recall test — cover the notes and try to reproduce the idea — not a re-read.",
          "Achievo automates this for you. When you train a tutor on your notes, it can generate daily review questions from exactly the topics you're most likely to forget, based on when you last practised them.",
        ],
      },
    ],
  },
  {
    slug: "streaks-work-heres-the-science",
    title: "Streaks work — here's the science",
    excerpt:
      "Why a 10-minute daily habit beats a four-hour Sunday cram, every single time.",
    category: "Motivation",
    author: "Sofia Mendes",
    role: "Behavioural Researcher",
    date: "2026-06-30",
    readTime: "4 min read",
    accent: "#b9c8f2",
    sections: [
      {
        paragraphs: [
          "Motivation isn't a resource you run out of — it's a signal your brain sends when it expects reward. Streaks hijack that signal. Each completed day is a small win your brain registers, and the growing number becomes a record you're reluctant to break.",
          "The key is the size of the habit. A ten-minute session every day creates more cumulative learning than a single weekend marathon, because consolidation happens during sleep — and every day of practice gives your brain a fresh consolidation cycle.",
        ],
      },
      {
        heading: "Make the streak easy to keep",
        paragraphs: [
          "Set the bar embarrassingly low: one question, one page, one flashcard. The streak keeps you showing up, and showing up is what compounds. Achievo's daily check-ins are designed around this — a gentle nudge at the moment you usually study, never a guilt trip.",
        ],
      },
    ],
  },
  {
    slug: "achievo-2-0-leaderboards-schools-competitions",
    title: "Achievo 2.0: leaderboards, schools and competitions",
    excerpt:
      "The biggest update yet — public rankings, school profiles, and live academic competitions.",
    category: "Product Update",
    author: "The Achievo Team",
    role: "Product",
    date: "2026-06-12",
    readTime: "7 min read",
    accent: "#8fb0f5",
    sections: [
      {
        paragraphs: [
          "Today we're shipping the largest update in Achievo's history. Learning on Achievo was always personal; now it's communal too. Students can explore public leaderboards — global, national, city, school and class — without even signing in.",
        ],
      },
      {
        heading: "What's new",
        paragraphs: [
          "Public leaderboards with weekly and monthly rankings, XP, levels, achievements, streaks and badges. A schools directory with rich public profiles — stats, achievements, competitions and featured students. And live academic competitions where schools and classes compete in real time, with countdowns, live scores and real rewards.",
          "Schools can now create accounts for students, manage teachers and classes, upload study resources, and monitor engagement and progress through a dedicated analytics dashboard.",
        ],
      },
      {
        heading: "What's next",
        paragraphs: [
          "Nationwide rankings are rolling out to more countries through the year, along with class-to-class head-to-heads and seasonal championship ladders. If you're a school leader and want early access, the contact page is the fastest way to reach us.",
        ],
      },
    ],
  },
  {
    slug: "study-for-exams-without-burning-out",
    title: "How to study for exams without burning out",
    excerpt:
      "A calm, practical revision plan that protects your sleep, your focus, and your results.",
    category: "Wellbeing",
    author: "Dr. Lena Fischer",
    role: "Student Wellbeing Lead",
    date: "2026-05-25",
    readTime: "6 min read",
    accent: "#a5b9ec",
    sections: [
      {
        paragraphs: [
          "Exam season is a marathon disguised as a sprint. The students who perform best aren't the ones who revise the most hours — they're the ones who protect their sleep, take real breaks, and revise with a plan instead of panic.",
        ],
      },
      {
        heading: "A plan that works",
        paragraphs: [
          "Map every subject onto the days before each exam, starting from the end and working backwards. Allocate harder subjects to your peak hours. Build in one rest day per week — it's not a reward, it's part of the method.",
          "In each session, alternate between active recall (testing yourself) and practice (past papers). Achievo's exam countdown coaching can pace this for you, day by day, right down to the night before.",
        ],
      },
    ],
  },
  {
    slug: "why-xp-beats-grades-for-building-habits",
    title: "Why XP beats grades for building study habits",
    excerpt:
      "Grades measure the outcome. XP measures the effort — and effort is what you can control.",
    category: "Gamification",
    author: "Marcus Bell",
    role: "Design Lead",
    date: "2026-05-02",
    readTime: "5 min read",
    accent: "#93b4f7",
    sections: [
      {
        paragraphs: [
          "A grade arrives once a term and tells you how you did. XP arrives every time you study and tells you that you showed up. That difference matters: behaviour research consistently shows that frequent, immediate feedback builds habits far more reliably than rare, high-stakes feedback.",
        ],
      },
      {
        heading: "Designed to be earned, not gamed",
        paragraphs: [
          "You earn XP for actions that genuinely help you learn — completing review sessions, answering practice questions, teaching a concept to a classmate, keeping a streak. The system deliberately avoids rewarding raw time, so there's no incentive to leave the app open.",
          "Levels and achievements exist to give your effort a shape. But the real product is the streak of days you show up, which is why every leaderboard on Achievo starts with consistency, not just points.",
        ],
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Pricing                                                             */
/* ------------------------------------------------------------------ */

export interface PricingPlan {
  name: string;
  audience: string;
  price: string;
  period: string;
  description: string;
  cta: string;
  href: string;
  highlighted?: boolean;
  features: string[];
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    name: "Student",
    audience: "For individual learners",
    price: "$0",
    period: "forever",
    description:
      "Everything you need to start learning smarter — free, for as long as you study.",
    cta: "Start free",
    href: "/auth",
    features: [
      "Chat with your AI tutor (daily limit)",
      "Upload and train on up to 5 documents",
      "XP, levels, streaks and achievements",
      "Explore public leaderboards",
      "Join school and class rankings",
    ],
  },
  {
    name: "Student Pro",
    audience: "For students going all-in",
    price: "$12",
    period: "/month",
    description:
      "The full Achievo Companion. Unlimited tutoring, unlimited training, and every gamified feature unlocked.",
    cta: "Start Pro",
    href: "/catalog/achievo-companion",
    highlighted: true,
    features: [
      "Unlimited AI tutor conversations",
      "Train the AI on unlimited notes, PDFs and slides",
      "Adaptive study plans for any subject",
      "Daily review questions from your own material",
      "Compete in all competitions and win rewards",
      "Priority support from the Achievo team",
    ],
  },
  {
    name: "School",
    audience: "For schools and classrooms",
    price: "$4",
    period: "/student/mo",
    description:
      "A complete learning ecosystem for your school — accounts, classes, analytics and national rankings.",
    cta: "Contact sales",
    href: "/contact",
    features: [
      "Create and manage student accounts",
      "Manage teachers, classes and timetables",
      "Upload study resources for the whole school",
      "Analytics dashboard with engagement tracking",
      "Monitor progress and intervene early",
      "Participate in nationwide rankings and competitions",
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
    href: "/contact",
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

/* ------------------------------------------------------------------ */
/* FAQs                                                                */
/* ------------------------------------------------------------------ */

export interface Faq {
  question: string;
  answer: string;
}

export const FAQS: Faq[] = [
  {
    question: "What exactly does the AI tutor do?",
    answer:
      "The AI tutor is trained on your own material — notes, PDFs, books and slides. It answers questions using your course's content, cites the exact source, and can generate practice questions and daily reviews from what you're studying. It's a study partner that knows your syllabus, not a generic chatbot.",
  },
  {
    question: "Is my data private?",
    answer:
      "Yes. Your uploaded documents are only used to answer your own questions. They're never used to train shared models, and you can delete any document — and your whole account — at any time.",
  },
  {
    question: "Do I need to pay to use Achievo?",
    answer:
      "No. The free Student plan includes daily AI tutor chats, training on up to five documents, and full access to streaks, XP and public leaderboards. Student Pro removes the limits for $12 a month.",
  },
  {
    question: "Can my school join even if we're not a private school?",
    answer:
      "Absolutely. Public, charter, private and international schools all use Achievo. The School plan is designed around what teachers actually need — accounts, classes, resources and analytics — regardless of institution type.",
  },
  {
    question: "How do competitions and rankings work?",
    answer:
      "Schools and classes compete in timed academic challenges with live scores and rewards. Rankings run on weekly and monthly cycles across global, country, city, school and class levels, based on XP, consistency, achievements and participation.",
  },
  {
    question: "What devices does Achievo work on?",
    answer:
      "Achievo runs in any modern browser on desktop, tablet and phone. There's nothing to install — your streaks, documents and progress follow your account across devices.",
  },
];

/* ------------------------------------------------------------------ */
/* Testimonials                                                        */
/* ------------------------------------------------------------------ */

export const TESTIMONIALS = [
  {
    quote:
      "My students upload their notes and suddenly every revision session has a tutor who actually knows our syllabus. Engagement is up across every class I teach.",
    name: "Mrs. Anita Deshpande",
    role: "Biology Teacher, Bluebell International Academy",
  },
  {
    quote:
      "I used to dread exam season. Now I just ask my tutor for a practice question, and it pulls from my own notes. I've kept a 40-day streak and my grades have never been better.",
    name: "Aarav Sharma",
    role: "Grade 12 Student, Meridian School of Science",
  },
  {
    quote:
      "The leaderboards turned studying into something our whole school does together. The kids cheer each other on — it's competitive in the best possible way.",
    name: "Principal James Whitfield",
    role: "Riverview High School",
  },
];
