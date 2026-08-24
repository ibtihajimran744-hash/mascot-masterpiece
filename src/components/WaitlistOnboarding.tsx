/**
 * Zorbi gamified onboarding — one question at a time, Zorbi mascot as guide.
 * Persists answers in localStorage so accidental dialog close doesn't lose progress.
 * Final step: OTP verification via existing Resend integration.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { useAction, useMutation } from "convex/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  ExternalLink,
  Share2,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type Role = "student" | "parent" | "teacher" | "school_admin" | "counsellor" | "other";

interface OnboardingAnswers {
  firstName: string;
  role: Role | "";
  countryCode: string;
  city: string;
  educationLevel: string;
  classOrYear: string;
  ageRange: string;
  studyInterests: string[];
  primaryGoal: string;
  targetCountries: string[];
  biggestChallenge: string;
  childEducationLevel: string;
  subjectsTaught: string[];
  educationLevelsTaught: string[];
  institutionName: string;
  institutionRole: string;
  institutionType: string;
  studentCountRange: string;
  foundingSchoolInterest: string;
  counsellingArea: string;
  partnershipInterest: string;
  referralSource: string;
  marketingConsent: boolean;
  email: string;
}

type Step =
  | "name" | "role"
  | "student1" | "student2" | "student3" | "student4" | "student5" | "student6" | "student7"
  | "parent1" | "parent2" | "parent3"
  | "teacher1" | "teacher2" | "teacher3" | "teacher4"
  | "school1" | "school2" | "school3" | "school4" | "school5" | "school6"
  | "counsellor1" | "counsellor2" | "counsellor3"
  | "country" | "city" | "referral" | "email"
  | "otp" | "done" | "already";

const STORAGE_KEY = "zorbi_onboarding_v2";
const CODE_RE = /^\d{6}$/;

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

const ROLE_OPTIONS: { id: Role; emoji: string; label: string; desc: string }[] = [
  { id: "student", emoji: "🎓", label: "Student", desc: "Learning and growing" },
  { id: "parent", emoji: "👨‍👩‍👧", label: "Parent or guardian", desc: "Supporting my child" },
  { id: "teacher", emoji: "📚", label: "Teacher or educator", desc: "Helping students learn" },
  { id: "school_admin", emoji: "🏫", label: "School admin or owner", desc: "Running an institution" },
  { id: "counsellor", emoji: "🧭", label: "Education counsellor", desc: "Guiding students" },
  { id: "other", emoji: "✨", label: "Other", desc: "Something else" },
];

const EDUCATION_LEVELS = [
  "Middle school",
  "Secondary school / Matric",
  "Higher secondary / Intermediate",
  "Diploma / technical education",
  "Undergraduate",
  "Graduate",
  "Other",
];

const AGE_RANGES = ["Under 13", "13–15", "16–18", "19–22", "23+"];

const STUDY_INTERESTS = [
  "Computer Science / IT", "Engineering", "Medicine / Health Sciences",
  "Business / Commerce", "Arts / Humanities", "Social Sciences",
  "Natural Sciences", "Law", "Design / Media", "Technical / Vocational",
  "Still deciding", "Other",
];

const STUDENT_GOALS = [
  "Improve my grades", "Stay consistent and motivated",
  "Discover scholarships", "Study abroad",
  "Prepare for admissions or exams", "Learn useful skills",
  "Discover competitions and extracurriculars", "I'm still exploring",
];

const TARGET_COUNTRIES = [
  "Pakistan", "United Kingdom", "United States", "Canada", "Australia",
  "Germany", "Finland", "Hungary", "Türkiye", "United Arab Emirates",
  "Singapore", "Japan", "China", "Other", "I'm not sure yet",
];

const CHALLENGES = [
  "I miss deadlines and opportunities", "I don't know where to start",
  "I struggle with consistency", "Information is confusing",
  "Cost and funding", "Academic requirements",
  "Lack of guidance", "Other",
];

const PARENT_GOALS = [
  "Better academic consistency", "Scholarship discovery",
  "International study opportunities", "University preparation",
  "Exam preparation", "Skills and extracurricular opportunities",
  "Better visibility into progress", "Other",
];

const PARENT_CHALLENGES = [
  "Missing important opportunities", "Lack of reliable guidance",
  "Student motivation", "Academic performance",
  "Affordability", "Safety and trust", "Other",
];

const TEACHER_SUBJECTS = [
  "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science",
  "English", "Urdu", "Business", "Economics", "History", "Geography",
  "Social Studies", "Art", "Other",
];

const TEACHER_LEVELS = [
  "Middle school", "Secondary school", "Higher secondary",
  "Undergraduate", "Graduate", "All levels",
];

const TEACHER_GOALS = [
  "Creating and managing quizzes", "Improving student engagement",
  "Tracking student progress", "Scholarship and opportunity awareness",
  "Academic planning", "Competitions and leaderboards", "Other",
];

const SCHOOL_ROLES = [
  "Owner or founder", "Principal or head", "Director",
  "Administrator", "Admissions", "IT or technology",
  "Teacher or coordinator", "Other",
];

const INSTITUTION_TYPES = [
  "School", "College", "University", "Academy or coaching centre",
  "Technical or vocational institute", "Education organization", "Other",
];

const STUDENT_COUNTS = [
  "Under 100", "100–249", "250–499", "500–999", "1,000–2,499", "2,500+",
];

const SCHOOL_GOALS = [
  "Increase student engagement", "Improve academic performance",
  "Attract more admissions", "Improve parent satisfaction",
  "Build a stronger institutional reputation",
  "Offer scholarship and global-opportunity guidance",
  "Reduce administrative workload", "Other",
];

const FOUNDING_INTEREST = [
  "Yes, contact me", "Maybe—send me details", "Not right now",
];

const FOUNDING_MAP: Record<string, string> = {
  "Yes, contact me": "yes_contact",
  "Maybe—send me details": "maybe",
  "Not right now": "no",
};

const COUNSELLING_AREAS = [
  "University admissions", "Scholarship guidance", "Career counselling",
  "Study abroad planning", "Academic planning", "Other",
];

const REFERRAL_SOURCES = [
  "School or teacher", "Friend", "LinkedIn", "Instagram", "TikTok",
  "X / Twitter", "Google", "Event or competition", "United Planet", "Other",
];

const COUNTRIES: { code: string; name: string }[] = [
  { code: "PK", name: "Pakistan" }, { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" }, { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" }, { code: "DE", name: "Germany" },
  { code: "FI", name: "Finland" }, { code: "HU", name: "Hungary" },
  { code: "TR", name: "Türkiye" }, { code: "AE", name: "United Arab Emirates" },
  { code: "SG", name: "Singapore" }, { code: "JP", name: "Japan" },
  { code: "CN", name: "China" }, { code: "IN", name: "India" },
  { code: "SA", name: "Saudi Arabia" }, { code: "BD", name: "Bangladesh" },
  { code: "MY", name: "Malaysia" }, { code: "ID", name: "Indonesia" },
  { code: "PH", name: "Philippines" }, { code: "FR", name: "France" },
  { code: "NL", name: "Netherlands" }, { code: "SE", name: "Sweden" },
  { code: "NO", name: "Norway" }, { code: "DK", name: "Denmark" },
  { code: "IE", name: "Ireland" }, { code: "NZ", name: "New Zealand" },
  { code: "ZA", name: "South Africa" }, { code: "NG", name: "Nigeria" },
  { code: "KE", name: "Kenya" }, { code: "GH", name: "Ghana" },
  { code: "EG", name: "Egypt" }, { code: "BR", name: "Brazil" },
  { code: "MX", name: "Mexico" }, { code: "AR", name: "Argentina" },
  { code: "KR", name: "South Korea" }, { code: "TH", name: "Thailand" },
  { code: "VN", name: "Vietnam" }, { code: "PL", name: "Poland" },
  { code: "IT", name: "Italy" }, { code: "ES", name: "Spain" },
  { code: "Other", name: "Other" },
];

const EMPTY: OnboardingAnswers = {
  firstName: "", role: "", countryCode: "", city: "",
  educationLevel: "", classOrYear: "", ageRange: "", studyInterests: [],
  primaryGoal: "", targetCountries: [], biggestChallenge: "",
  childEducationLevel: "", subjectsTaught: [], educationLevelsTaught: [],
  institutionName: "", institutionRole: "", institutionType: "",
  studentCountRange: "", foundingSchoolInterest: "",
  counsellingArea: "", partnershipInterest: "",
  referralSource: "", marketingConsent: false, email: "",
};

/* ------------------------------------------------------------------ */
/* Persistence helpers                                                 */
/* ------------------------------------------------------------------ */

function loadSaved(): Partial<OnboardingAnswers> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data && typeof data === "object" && data._ts) {
      if (Date.now() - data._ts > 24 * 60 * 60 * 1000) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      const { _ts, ...rest } = data;
      return rest as Partial<OnboardingAnswers>;
    }
    return null;
  } catch { return null; }
}

function save(a: OnboardingAnswers) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...a, _ts: Date.now() })); } catch {}
}

function clearSaved() {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

interface Props { source?: string; onSuccess?: () => void; }

export function WaitlistOnboarding({ source, onSuccess }: Props) {
  const submitOnboarding = useAction(api.waitlist.submitWaitlistOnboarding);
  const resendOtp = useAction(api.waitlist.resendWaitlistOtp);
  const verifyOtp = useMutation(api.waitlist.verifyWaitlistOtp);

  const saved = useRef(loadSaved());

  const [answers, setAnswers] = useState<OnboardingAnswers>(() => ({
    ...EMPTY,
    ...(saved.current ?? {}),
  }));

  const [step, setStep] = useState<Step>(() => (saved.current?.firstName ? "role" : "name"));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [position, setPosition] = useState<number | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpCode, setOtpCode] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { save(answers); }, [answers]);
  useEffect(() => { const t = setTimeout(() => inputRef.current?.focus(), 100); return () => clearTimeout(t); }, [step]);
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = setInterval(() => setResendCooldown((p) => (p <= 1 ? 0 : p - 1)), 1000);
    return () => clearInterval(id);
  }, [resendCooldown]);

  const patch = useCallback((partial: Partial<OnboardingAnswers>) => {
    setAnswers((prev) => ({ ...prev, ...partial }));
  }, []);

  /* ---- Step ordering ---- */
  function getRoleSteps(): Step[] {
    const base: Step[] = ["name", "role"];
    switch (answers.role) {
      case "student": return [...base, "student1", "student2", "student3", "student4", "student5", "student6", "student7"];
      case "parent": return [...base, "parent1", "parent2", "parent3"];
      case "teacher": return [...base, "teacher1", "teacher2", "teacher3", "teacher4"];
      case "school_admin": return [...base, "school1", "school2", "school3", "school4", "school5", "school6"];
      case "counsellor": return [...base, "counsellor1", "counsellor2", "counsellor3"];
      default: return [...base, "country"];
    }
  }

  function getAllSteps(): Step[] {
    const roleSteps = getRoleSteps();
    const common: Step[] = ["country", "city", "referral", "email"];
    for (const s of common) { if (!roleSteps.includes(s)) roleSteps.push(s); }
    return roleSteps;
  }

  const allSteps = getAllSteps();
  const idx = allSteps.indexOf(step);
  const progress = allSteps.length > 0 ? Math.round(((idx + 1) / allSteps.length) * 100) : 0;

  function goNext() { if (idx < allSteps.length - 1) { setStep(allSteps[idx + 1]); setError(null); } }
  function goBack() { if (idx > 0) { setStep(allSteps[idx - 1]); setError(null); } }

  function canAdvance(): boolean {
    switch (step) {
      case "name": return answers.firstName.trim().length >= 1;
      case "role": return answers.role !== "";
      case "country": return answers.countryCode !== "";
      case "teacher1": return answers.subjectsTaught.length > 0;
      case "teacher2": return answers.educationLevelsTaught.length > 0;
      case "teacher4": return answers.primaryGoal !== "";
      case "school1": return answers.institutionName.trim().length >= 1;
      case "school2": return answers.institutionRole !== "";
      case "school3": return answers.institutionType !== "";
      case "school4": return answers.studentCountRange !== "";
      case "school5": return answers.primaryGoal !== "";
      case "school6": return answers.foundingSchoolInterest !== "";
      case "counsellor1": return answers.counsellingArea !== "";
      case "counsellor3": return answers.primaryGoal !== "";
      default: return true;
    }
  }

  /* ---- Submit ---- */
  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = answers.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) { setError("Please enter a valid email address."); return; }
    setLoading(true); setError(null);
    try {
      patch({ email: normalized });
      await submitOnboarding({
        email: normalized,
        firstName: answers.firstName,
        role: answers.role as Role,
        countryCode: answers.countryCode || undefined,
        city: answers.city || undefined,
        educationLevel: answers.educationLevel || undefined,
        classOrYear: answers.classOrYear || undefined,
        ageRange: answers.ageRange || undefined,
        studyInterests: answers.studyInterests.length > 0 ? answers.studyInterests : undefined,
        primaryGoal: answers.primaryGoal || undefined,
        targetCountries: answers.targetCountries.length > 0 ? answers.targetCountries : undefined,
        biggestChallenge: answers.biggestChallenge || undefined,
        childEducationLevel: answers.childEducationLevel || undefined,
        subjectsTaught: answers.subjectsTaught.length > 0 ? answers.subjectsTaught : undefined,
        educationLevelsTaught: answers.educationLevelsTaught.length > 0 ? answers.educationLevelsTaught : undefined,
        institutionName: answers.institutionName || undefined,
        institutionRole: answers.institutionRole || undefined,
        institutionType: answers.institutionType || undefined,
        studentCountRange: answers.studentCountRange || undefined,
        foundingSchoolInterest: answers.foundingSchoolInterest || undefined,
        counsellingArea: answers.counsellingArea || undefined,
        partnershipInterest: answers.partnershipInterest || undefined,
        referralSource: answers.referralSource || undefined,
        marketingConsent: answers.marketingConsent,
        source,
      });
      setStep("otp"); setResendCooldown(60);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setLoading(false); }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!CODE_RE.test(otpCode.trim())) { setError("Please enter the 6-digit code."); return; }
    setLoading(true); setError(null);
    try {
      const result = await verifyOtp({ email: answers.email.trim().toLowerCase(), code: otpCode.trim() });
      if (result.status === "already_registered") { setStep("already"); }
      else { setPosition(result.position); setStep("done"); clearSaved(); onSuccess?.(); }
    } catch (err) { setError(err instanceof Error ? err.message : "Incorrect code."); }
    finally { setLoading(false); }
  }

  async function handleResend() {
    if (resendCooldown > 0) return;
    setError(null); setLoading(true);
    try { await resendOtp({ email: answers.email.trim().toLowerCase() }); setResendCooldown(60); }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to resend."); }
    finally { setLoading(false); }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (step === "email" || step === "otp" || step === "done" || step === "already") return;
      if (canAdvance()) goNext();
    }
  }

  const maskedEmail = answers.email ? answers.email.replace(/(.{2})(.*)(@.*)/, "$1***$3") : "";

  /* ================================================================ */
  /* RENDER                                                            */
  /* ================================================================ */

  if (step === "done") {
    return (
      <div className="flex flex-col items-center py-6 text-center" onKeyDown={handleKeyDown}>
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="mb-4 flex size-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
          <CheckCircle2 className="size-8 text-emerald-600 dark:text-emerald-400" />
        </motion.div>
        <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="text-xl font-bold tracking-tight">
          You're officially in, {answers.firstName || "friend"}! 🚀
        </motion.h2>
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="mt-2 max-w-xs text-sm text-muted-foreground">
          {getSuccessCopy(answers.role)}
        </motion.p>
        {position !== null && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
            className="mt-3 text-xs text-muted-foreground">
            You're #{position.toLocaleString()} on the waitlist.
          </motion.p>
        )}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
          className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <a href="https://zorbi.site" target="_blank" rel="noopener noreferrer">
            <Button size="sm" className="cursor-pointer">Visit Zorbi <ExternalLink className="ml-1.5 size-3.5" /></Button>
          </a>
          <a href="https://www.linkedin.com/company/zorbi-ai" target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="outline" className="cursor-pointer">Follow on LinkedIn</Button>
          </a>
          <Button size="sm" variant="outline" className="cursor-pointer" onClick={() => navigator.clipboard.writeText("https://zorbi.site").catch(() => {})}>
            <Share2 className="mr-1.5 size-3.5" /> Share
          </Button>
        </motion.div>
      </div>
    );
  }

  if (step === "already") {
    return (
      <div className="flex flex-col items-center py-6 text-center">
        <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
          <CheckCircle2 className="size-8 text-blue-600 dark:text-blue-400" />
        </div>
        <h2 className="text-xl font-bold tracking-tight">You're already on the list!</h2>
        <p className="mt-2 max-w-xs text-sm text-muted-foreground">This email is already registered and verified. We'll be in touch at launch.</p>
        <Button size="sm" variant="outline" className="mt-6 cursor-pointer" onClick={() => setStep("email")}>Use a different email</Button>
      </div>
    );
  }

  if (step === "otp") {
    return (
      <div className="flex flex-col items-center py-4 text-center" onKeyDown={handleKeyDown}>
        <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/5">
          <Mail className="size-6 text-purple-600 dark:text-purple-400" />
        </div>
        <p className="text-sm font-medium">Check your inbox</p>
        <p className="mb-4 text-xs text-muted-foreground">
          We sent a 6-digit code to <span className="font-medium text-foreground">{maskedEmail}</span>
        </p>
        <form onSubmit={handleVerifyOtp} className="flex w-full max-w-xs flex-col gap-2.5">
          <Input ref={inputRef} type="text" inputMode="numeric" maxLength={6} required placeholder="000000"
            aria-label="Verification code" value={otpCode}
            onChange={(e) => { setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6)); if (error) setError(null); }}
            className="h-11 bg-background text-center text-lg tracking-[0.3em]" />
          <Button type="submit" size="lg" disabled={loading || otpCode.trim().length !== 6} className="h-11 cursor-pointer">
            {loading ? <><Loader2 className="mr-2 size-4 animate-spin" /> Verifying…</> : "Verify & Join"}
          </Button>
        </form>
        {error && <p className="mt-2 text-xs font-medium text-red-500">{error}</p>}
        <p className="mt-3 text-xs text-muted-foreground">
          Didn't get it?{" "}
          {resendCooldown > 0 ? <span>Resend in {resendCooldown}s</span> : (
            <button type="button" onClick={handleResend} disabled={loading}
              className="font-medium text-purple-600 underline-offset-2 hover:underline dark:text-purple-400">Resend code</button>
          )}
        </p>
        <button type="button" onClick={() => { setStep("email"); setOtpCode(""); setError(null); }}
          className="mt-4 flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-3" /> Back
        </button>
      </div>
    );
  }

  // --- All other steps ---
  return (
    <div className="flex flex-col" onKeyDown={handleKeyDown}>
      {/* Progress bar */}
      <div className="mb-5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Building your Zorbi profile…</p>
          <p className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">{progress}%</p>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <motion.div className="h-full rounded-full bg-purple-600 dark:bg-purple-400" initial={false}
            animate={{ width: `${progress}%` }} transition={{ duration: 0.3, ease: "easeOut" }} />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} className="min-h-[320px]">
          {renderStep()}
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      {(step as string) !== "otp" && (step as string) !== "done" && (step as string) !== "already" && (
        <div className="mt-4 flex items-center justify-between">
          <button type="button" onClick={goBack} disabled={idx === 0}
            className={cn("flex items-center gap-1 text-xs transition-colors hover:text-foreground",
              idx === 0 ? "pointer-events-none text-muted-foreground/40" : "text-muted-foreground")}>
            <ArrowLeft className="size-3" /> Back
          </button>
          {step !== "email" && (
            <Button size="sm" className="cursor-pointer bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600"
              disabled={!canAdvance()} onClick={goNext}>
              Continue <ArrowRight className="ml-1 size-3" />
            </Button>
          )}
        </div>
      )}
    </div>
  );

  /* ---- Step renderer ---- */
  function renderStep() {
    switch (step) {
      case "name":
        return <StepCard emoji="👋" question="What should we call you?" hint="We'll use your first name to personalize your experience.">
          <Input ref={inputRef} type="text" placeholder="Your first name" aria-label="First name" value={answers.firstName}
            onChange={(e) => { patch({ firstName: e.target.value.replace(/[^\p{L}\s\-']/gu, "").slice(0, 80) }); if (error) setError(null); }}
            className="h-11 bg-background text-base" autoFocus />
          {error && <p className="mt-1 text-xs font-medium text-red-500">{error}</p>}
        </StepCard>;

      case "role":
        return <StepCard emoji="✨" question="Which one describes you best?">
          <div className="grid grid-cols-2 gap-2">
            {ROLE_OPTIONS.map((r) => (
              <ChoiceCard key={r.id} selected={answers.role === r.id}
                onClick={() => { patch({ role: r.id }); setError(null); setTimeout(goNext, 200); }}
                emoji={r.emoji} label={r.label} desc={r.desc} />
            ))}
          </div>
        </StepCard>;

      // Student
      case "student1":
        return <StepCard emoji="🎓" question="Where are you in your education journey?">
          <OptionList options={EDUCATION_LEVELS} selected={answers.educationLevel} onSelect={(v) => patch({ educationLevel: v })} />
        </StepCard>;
      case "student2":
        return <StepCard emoji="📅" question="What class or year are you currently in?" hint="Optional — skip if you prefer.">
          <Input ref={inputRef} type="text" placeholder="e.g. Grade 12, Year 2, etc." value={answers.classOrYear}
            onChange={(e) => patch({ classOrYear: e.target.value.slice(0, 50) })} className="h-11 bg-background" />
        </StepCard>;
      case "student3":
        return <StepCard emoji="🎂" question="Which age group are you in?" hint="Optional.">
          <OptionList options={AGE_RANGES} selected={answers.ageRange} onSelect={(v) => patch({ ageRange: v })} />
        </StepCard>;
      case "student4":
        return <StepCard emoji="📚" question="What are you studying—or hoping to study?" hint="Select all that apply.">
          <MultiSelect options={STUDY_INTERESTS} selected={answers.studyInterests}
            onToggle={(v) => patch({ studyInterests: toggle(answers.studyInterests, v) })} />
        </StepCard>;
      case "student5":
        return <StepCard emoji="🎯" question="What would you most like Zorbi to help you achieve?">
          <OptionList options={STUDENT_GOALS} selected={answers.primaryGoal} onSelect={(v) => patch({ primaryGoal: v })} />
        </StepCard>;
      case "student6":
        return <StepCard emoji="🌍" question="Where would you love to study?" hint="Optional. Select all that apply.">
          <MultiSelect options={TARGET_COUNTRIES} selected={answers.targetCountries}
            onToggle={(v) => patch({ targetCountries: toggle(answers.targetCountries, v) })} />
        </StepCard>;
      case "student7":
        return <StepCard emoji="💪" question="What usually gets in your way?" hint="Optional.">
          <OptionList options={CHALLENGES} selected={answers.biggestChallenge} onSelect={(v) => patch({ biggestChallenge: v })} />
        </StepCard>;

      // Parent
      case "parent1":
        return <StepCard emoji="🎓" question="Where is your child in their education journey?">
          <OptionList options={EDUCATION_LEVELS} selected={answers.childEducationLevel} onSelect={(v) => patch({ childEducationLevel: v })} />
        </StepCard>;
      case "parent2":
        return <StepCard emoji="🎯" question="What would you most like Zorbi to help your child with?">
          <OptionList options={PARENT_GOALS} selected={answers.primaryGoal} onSelect={(v) => patch({ primaryGoal: v })} />
        </StepCard>;
      case "parent3":
        return <StepCard emoji="💭" question="What's your biggest concern right now?" hint="Optional.">
          <OptionList options={PARENT_CHALLENGES} selected={answers.biggestChallenge} onSelect={(v) => patch({ biggestChallenge: v })} />
        </StepCard>;

      // Teacher
      case "teacher1":
        return <StepCard emoji="📚" question="What do you teach?" hint="Select all that apply.">
          <MultiSelect options={TEACHER_SUBJECTS} selected={answers.subjectsTaught}
            onToggle={(v) => patch({ subjectsTaught: toggle(answers.subjectsTaught, v) })} />
        </StepCard>;
      case "teacher2":
        return <StepCard emoji="👥" question="Which students do you work with?" hint="Select all that apply.">
          <MultiSelect options={TEACHER_LEVELS} selected={answers.educationLevelsTaught}
            onToggle={(v) => patch({ educationLevelsTaught: toggle(answers.educationLevelsTaught, v) })} />
        </StepCard>;
      case "teacher3":
        return <StepCard emoji="🏛️" question="Which institution do you work with?" hint="Optional — doesn't create a verified affiliation.">
          <Input ref={inputRef} type="text" placeholder="e.g. Beacon School, City College…" value={answers.institutionName}
            onChange={(e) => patch({ institutionName: e.target.value.slice(0, 200) })} className="h-11 bg-background" />
        </StepCard>;
      case "teacher4":
        return <StepCard emoji="✨" question="What would make Zorbi most useful for you?">
          <OptionList options={TEACHER_GOALS} selected={answers.primaryGoal} onSelect={(v) => patch({ primaryGoal: v })} />
        </StepCard>;

      // School admin
      case "school1":
        return <StepCard emoji="🏫" question="What's the name of your institution?">
          <Input ref={inputRef} type="text" placeholder="Institution name" value={answers.institutionName}
            onChange={(e) => patch({ institutionName: e.target.value.slice(0, 200) })} className="h-11 bg-background" />
        </StepCard>;
      case "school2":
        return <StepCard emoji="👤" question="What's your role there?">
          <OptionList options={SCHOOL_ROLES} selected={answers.institutionRole} onSelect={(v) => patch({ institutionRole: v })} />
        </StepCard>;
      case "school3":
        return <StepCard emoji="🏢" question="What kind of institution is it?">
          <OptionList options={INSTITUTION_TYPES} selected={answers.institutionType} onSelect={(v) => patch({ institutionType: v })} />
        </StepCard>;
      case "school4":
        return <StepCard emoji="🔢" question="Approximately how many students do you serve?">
          <OptionList options={STUDENT_COUNTS} selected={answers.studentCountRange} onSelect={(v) => patch({ studentCountRange: v })} />
        </StepCard>;
      case "school5":
        return <StepCard emoji="🎯" question="What result matters most to your institution?">
          <OptionList options={SCHOOL_GOALS} selected={answers.primaryGoal} onSelect={(v) => patch({ primaryGoal: v })} />
        </StepCard>;
      case "school6":
        return <StepCard emoji="🤝" question="Would you like to explore Zorbi's Founding School Program?">
          <OptionList options={FOUNDING_INTEREST} selected={answers.foundingSchoolInterest}
            onSelect={(v) => patch({ foundingSchoolInterest: FOUNDING_MAP[v] ?? v })} />
        </StepCard>;

      // Counsellor
      case "counsellor1":
        return <StepCard emoji="🧭" question="What's your main counselling area?">
          <OptionList options={COUNSELLING_AREAS} selected={answers.counsellingArea} onSelect={(v) => patch({ counsellingArea: v })} />
        </StepCard>;
      case "counsellor2":
        return <StepCard emoji="👥" question="Which student levels do you serve?" hint="Select all that apply.">
          <MultiSelect options={TEACHER_LEVELS} selected={answers.educationLevelsTaught}
            onToggle={(v) => patch({ educationLevelsTaught: toggle(answers.educationLevelsTaught, v) })} />
        </StepCard>;
      case "counsellor3":
        return <StepCard emoji="✨" question="What would make Zorbi most useful for you?">
          <OptionList options={TEACHER_GOALS} selected={answers.primaryGoal} onSelect={(v) => patch({ primaryGoal: v })} />
        </StepCard>;

      // Common
      case "country":
        return <StepCard emoji="🌍" question="Where are you joining us from?">
          <CountrySelect value={answers.countryCode} onChange={(v) => patch({ countryCode: v })} />
        </StepCard>;
      case "city":
        return <StepCard emoji="🏙️" question="Which city are you based in?" hint="Optional.">
          <Input ref={inputRef} type="text" placeholder="e.g. Lahore, London, Dubai…" value={answers.city}
            onChange={(e) => patch({ city: e.target.value.slice(0, 100) })} className="h-11 bg-background" />
        </StepCard>;
      case "referral":
        return <StepCard emoji="📣" question="How did you hear about Zorbi?" hint="Optional.">
          <OptionList options={REFERRAL_SOURCES} selected={answers.referralSource} onSelect={(v) => patch({ referralSource: v })} />
        </StepCard>;
      case "email":
        return <StepCard emoji="✉️" question="Almost there—where should we send your verification code?">
          <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
            <Input ref={inputRef} type="email" required autoComplete="email" placeholder="you@example.com" aria-label="Email address"
              value={answers.email} onChange={(e) => { patch({ email: e.target.value }); if (error) setError(null); }} className="h-11 bg-background" />
            <div className="flex items-start gap-2">
              <input type="checkbox" id="privacy-ack" required className="mt-1 size-4 rounded border-gray-300" />
              <label htmlFor="privacy-ack" className="text-xs leading-4 text-muted-foreground">
                I acknowledge the{" "}
                <a href="https://zorbi.site/privacy" target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">Privacy Policy</a>{" "}
                and{" "}
                <a href="https://zorbi.site/terms" target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">Terms of Service</a>.
              </label>
            </div>
            <div className="flex items-start gap-2">
              <input type="checkbox" id="marketing" checked={answers.marketingConsent}
                onChange={(e) => patch({ marketingConsent: e.target.checked })} className="mt-1 size-4 rounded border-gray-300" />
              <label htmlFor="marketing" className="text-xs leading-4 text-muted-foreground">
                Send me Zorbi product updates, scholarship alerts and opportunity news.
              </label>
            </div>
            {error && <p className="text-xs font-medium text-red-500">{error}</p>}
            <Button type="submit" size="lg" disabled={loading || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers.email.trim())}
              className="h-11 cursor-pointer bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600">
              {loading ? <><Loader2 className="mr-2 size-4 animate-spin" /> Sending…</> : "Send verification code"}
            </Button>
          </form>
        </StepCard>;
      default: return null;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                       */
/* ------------------------------------------------------------------ */

function StepCard({ emoji, question, hint, children }: {
  emoji: string; question: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="mb-1 flex items-center gap-2">
        <span className="text-2xl">{emoji}</span>
        <h3 className="text-base font-semibold tracking-tight">{question}</h3>
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {children}
    </div>
  );
}

function ChoiceCard({ selected, onClick, emoji, label, desc }: {
  selected: boolean; onClick: () => void; emoji: string; label: string; desc: string;
}) {
  return (
    <button type="button" onClick={onClick}
      className={cn("flex flex-col items-center gap-1.5 rounded-xl border-2 p-3.5 text-center transition-all hover:shadow-sm",
        selected
          ? "border-purple-500 bg-purple-500/5 shadow-sm dark:border-purple-400 dark:bg-purple-400/5"
          : "border-border/60 bg-background hover:border-purple-300 dark:hover:border-purple-600")}>
      <span className="text-2xl">{emoji}</span>
      <span className="text-sm font-semibold">{label}</span>
      <span className="text-[11px] leading-3.5 text-muted-foreground">{desc}</span>
    </button>
  );
}

function OptionList({ options, selected, onSelect }: {
  options: string[]; selected: string; onSelect: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {options.map((opt) => (
        <button key={opt} type="button" onClick={() => onSelect(opt)}
          className={cn("rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition-all",
            selected === opt
              ? "border-purple-500 bg-purple-500/5 text-foreground dark:border-purple-400 dark:bg-purple-400/5"
              : "border-border/60 bg-background text-muted-foreground hover:border-purple-300 hover:text-foreground dark:hover:border-purple-600")}>
          {opt}
        </button>
      ))}
    </div>
  );
}

function MultiSelect({ options, selected, onToggle }: {
  options: string[]; selected: string[]; onToggle: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button key={opt} type="button" onClick={() => onToggle(opt)}
          className={cn("rounded-full border-2 px-3.5 py-1.5 text-xs font-medium transition-all",
            selected.includes(opt)
              ? "border-purple-500 bg-purple-500/10 text-purple-700 dark:border-purple-400 dark:bg-purple-400/10 dark:text-purple-300"
              : "border-border/60 bg-background text-muted-foreground hover:border-purple-300 hover:text-foreground dark:hover:border-purple-600")}>
          {selected.includes(opt) ? "✓ " : ""}{opt}
        </button>
      ))}
    </div>
  );
}

function CountrySelect({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const [search, setSearch] = useState("");
  const filtered = COUNTRIES.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="flex flex-col gap-2">
      <Input type="text" placeholder="Search countries…" value={search} onChange={(e) => setSearch(e.target.value)}
        className="h-10 bg-background" aria-label="Search countries" />
      <div className="max-h-[200px] overflow-y-auto rounded-xl border border-border/60">
        {filtered.map((c) => (
          <button key={c.code} type="button" onClick={() => onChange(c.code)}
            className={cn("flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50",
              value === c.code && "bg-purple-500/5 font-medium text-purple-700 dark:text-purple-300")}>
            <span className="w-5 text-center text-xs text-muted-foreground">{c.code}</span>
            {c.name}
            {value === c.code && <CheckCircle2 className="ml-auto size-4 text-purple-600 dark:text-purple-400" />}
          </button>
        ))}
        {filtered.length === 0 && <p className="px-3 py-4 text-center text-xs text-muted-foreground">No countries found</p>}
      </div>
    </div>
  );
}

function toggle(arr: string[], val: string): string[] {
  return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
}

function getSuccessCopy(role: string): string {
  switch (role) {
    case "student": return "We'll keep an eye out for the opportunities that could shape your next chapter.";
    case "parent": return "Our team will keep you updated on tools to support your child's academic journey.";
    case "teacher": return "We'll keep you updated on tools for quizzes, engagement and student progress.";
    case "school_admin": return "Our team will keep you updated about the Founding School Program.";
    case "counsellor": return "We'll keep you updated on ways to connect students with academic guidance and opportunities.";
    default: return "We'll keep you updated as Zorbi grows.";
  }
}
