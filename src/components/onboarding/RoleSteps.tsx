import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Loader2, Check } from "lucide-react";
import {
  EDUCATION_LEVELS,
  STUDY_INTERESTS,
  ACADEMIC_CHALLENGES,
  TARGET_COUNTRIES,
  PARENT_GOALS,
  PARENT_CONCERNS,
  TEACHER_ROLES,
  TEACHER_GOALS,
  TEACHER_CHALLENGES,
  INSTITUTION_TYPES,
  CURRICULUMS,
  STAFF_CATEGORIES,
  COUNSELLING_AREAS,
  SUBJECTS,
} from "@/lib/onboarding";

export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
        selected
          ? "border-[#4a6fd6] bg-[#5b7fd4]/15 text-[#4a6fd6] dark:text-[#8ea8f7]"
          : "border-border/80 bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
      {message}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* PARENT STEPS                                                       */
/* ------------------------------------------------------------------ */

export function ParentStep2({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [name, setName] = React.useState(answers.name || "");
  const [country, setCountry] = React.useState(answers.country || "Pakistan");
  const [city, setCity] = React.useState(answers.city || "");
  const [referralCode, setReferralCode] = React.useState(answers.referralCode || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleContinue = async () => {
    if (!name.trim()) return setErr("Please enter your full name.");
    if (!country.trim()) return setErr("Please enter your country.");
    if (!city.trim()) return setErr("Please enter your city.");
    setErr(null);
    await persist({ name: name.trim(), country: country.trim(), city: city.trim(), referralCode: referralCode.trim() || undefined }, 3);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Name *</label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tariq Mehmood" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email</label>
        <Input value={answers.email || ""} disabled className="mt-1.5 h-11 opacity-70 cursor-not-allowed" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Country *</label>
          <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Pakistan" className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">City *</label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Lahore" className="mt-1.5 h-11" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Referral Code (Optional)</label>
        <Input value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} placeholder="e.g. ZORBI30" className="mt-1.5 h-11 font-mono uppercase" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function ParentStep3({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [childName, setChildName] = React.useState(answers.childName || "");
  const [childSchool, setChildSchool] = React.useState(answers.childSchool || "");
  const [childEducationLevel, setChildEducationLevel] = React.useState(answers.childEducationLevel || "");
  const [childClass, setChildClass] = React.useState(answers.childClass || "");
  const [childrenCount, setChildrenCount] = React.useState(answers.childrenCount || 1);
  const [err, setErr] = React.useState<string | null>(null);

  const handleContinue = async () => {
    if (!childName.trim()) return setErr("Please enter your child's name or preferred identifier.");
    if (!childSchool.trim()) return setErr("Please enter your child's school.");
    if (!childEducationLevel) return setErr("Please select your child's education level.");
    if (!childClass.trim()) return setErr("Please enter your child's current grade or class.");
    if (childrenCount < 1) return setErr("Number of children must be at least 1.");
    setErr(null);
    await persist({
      childName: childName.trim(),
      childSchool: childSchool.trim(),
      childEducationLevel,
      childClass: childClass.trim(),
      childrenCount,
    }, 4);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Child's Name or Identifier *</label>
        <Input value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="e.g. Aayan or Child 1" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Child's School *</label>
        <Input value={childSchool} onChange={(e) => setChildSchool(e.target.value)} placeholder="e.g. Lahore Grammar School" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Education Level *</label>
        <div className="flex flex-wrap gap-2">
          {EDUCATION_LEVELS.map((level) => (
            <Chip key={level} selected={childEducationLevel === level} onClick={() => setChildEducationLevel(level)}>
              {level}
            </Chip>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Class / Grade *</label>
          <Input value={childClass} onChange={(e) => setChildClass(e.target.value)} placeholder="e.g. 10th / O2" className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Number of Children *</label>
          <Input type="number" min={1} max={10} value={childrenCount} onChange={(e) => setChildrenCount(Number(e.target.value) || 1)} className="mt-1.5 h-11" />
        </div>
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function ParentStep4({
  answers,
  onComplete,
  saving,
}: {
  answers: any;
  onComplete: (data: any) => Promise<void>;
  saving: boolean;
}) {
  const [selectedGoals, setSelectedGoals] = React.useState<string[]>(answers.learningGoals || []);
  const [biggestConcern, setBiggestConcern] = React.useState(answers.biggestConcern || "");
  const [err, setErr] = React.useState<string | null>(null);

  const toggleGoal = (goal: string) => {
    setSelectedGoals((prev) => prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]);
  };

  const handleFinish = async () => {
    if (selectedGoals.length === 0) return setErr("Please select at least one main goal.");
    if (!biggestConcern) return setErr("Please select your biggest concern.");
    setErr(null);
    await onComplete({
      learningGoals: selectedGoals,
      primaryGoal: selectedGoals[0],
      biggestConcern,
    });
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-6 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Main Goals for Your Child *</label>
        <div className="flex flex-wrap gap-2">
          {PARENT_GOALS.map((g) => (
            <Chip key={g} selected={selectedGoals.includes(g)} onClick={() => toggleGoal(g)}>
              {g}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Biggest Academic Concern *</label>
        <div className="flex flex-wrap gap-2">
          {PARENT_CONCERNS.map((c) => (
            <Chip key={c} selected={biggestConcern === c} onClick={() => setBiggestConcern(c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleFinish} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />}
          Complete Parent Setup
        </Button>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* TEACHER STEPS                                                      */
/* ------------------------------------------------------------------ */

export function TeacherStep2({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [name, setName] = React.useState(answers.name || "");
  const [country, setCountry] = React.useState(answers.country || "Pakistan");
  const [city, setCity] = React.useState(answers.city || "");
  const [institutionName, setInstitutionName] = React.useState(answers.institutionName || answers.schoolName || "");
  const [institutionWebsite, setInstitutionWebsite] = React.useState(answers.institutionWebsite || "");
  const [referralCode, setReferralCode] = React.useState(answers.referralCode || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleContinue = async () => {
    if (!name.trim()) return setErr("Please enter your full name.");
    if (!country.trim()) return setErr("Please enter your country.");
    if (!city.trim()) return setErr("Please enter your city.");
    if (!institutionName.trim()) return setErr("Please enter your school or institution name.");
    setErr(null);
    await persist({
      name: name.trim(),
      country: country.trim(),
      city: city.trim(),
      institutionName: institutionName.trim(),
      schoolName: institutionName.trim(),
      institutionWebsite: institutionWebsite.trim() || undefined,
      referralCode: referralCode.trim() || undefined,
    }, 3);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Name *</label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr. Asad Ullah" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email</label>
        <Input value={answers.email || ""} disabled className="mt-1.5 h-11 opacity-70 cursor-not-allowed" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Country *</label>
          <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Pakistan" className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">City *</label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Islamabad" className="mt-1.5 h-11" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">School or Institution Name *</label>
        <Input value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} placeholder="e.g. Army Public School or City School" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Institution Website (Optional)</label>
        <Input value={institutionWebsite} onChange={(e) => setInstitutionWebsite(e.target.value)} placeholder="https://..." className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Referral Code (Optional)</label>
        <Input value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} placeholder="e.g. REF123" className="mt-1.5 h-11 font-mono uppercase" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function TeacherStep3({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [teachingRole, setTeachingRole] = React.useState(answers.teachingRole || "");
  const [subjectsTaught, setSubjectsTaught] = React.useState<string[]>(answers.subjectsTaught || []);
  const [educationLevelsTaught, setEducationLevelsTaught] = React.useState<string[]>(answers.educationLevelsTaught || []);
  const [studentsTaughtCount, setStudentsTaughtCount] = React.useState(answers.studentsTaughtCount || 50);
  const [yearsExperience, setYearsExperience] = React.useState(answers.yearsExperience ?? 3);
  const [err, setErr] = React.useState<string | null>(null);

  const toggleSubject = (s: string) => {
    setSubjectsTaught((prev) => prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s]);
  };

  const toggleLevel = (l: string) => {
    setEducationLevelsTaught((prev) => prev.includes(l) ? prev.filter((item) => item !== l) : [...prev, l]);
  };

  const handleContinue = async () => {
    if (!teachingRole) return setErr("Please select your teaching role.");
    if (subjectsTaught.length === 0) return setErr("Please select at least one subject taught.");
    if (educationLevelsTaught.length === 0) return setErr("Please select at least one education level taught.");
    if (studentsTaughtCount < 1) return setErr("Please enter an approximate number of students taught.");
    if (yearsExperience < 0) return setErr("Years of experience cannot be negative.");
    setErr(null);
    await persist({
      teachingRole,
      subjectsTaught,
      educationLevelsTaught,
      studentsTaughtCount,
      yearsExperience,
    }, 4);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-5 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Teaching Role *</label>
        <div className="flex flex-wrap gap-2">
          {TEACHER_ROLES.map((r) => (
            <Chip key={r} selected={teachingRole === r} onClick={() => setTeachingRole(r)}>
              {r}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Subjects Taught *</label>
        <div className="flex flex-wrap gap-2">
          {SUBJECTS.map((s) => (
            <Chip key={s} selected={subjectsTaught.includes(s)} onClick={() => toggleSubject(s)}>
              {s}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Education Levels Taught *</label>
        <div className="flex flex-wrap gap-2">
          {EDUCATION_LEVELS.map((l) => (
            <Chip key={l} selected={educationLevelsTaught.includes(l)} onClick={() => toggleLevel(l)}>
              {l}
            </Chip>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Approx. Students *</label>
          <Input type="number" min={1} value={studentsTaughtCount} onChange={(e) => setStudentsTaughtCount(Number(e.target.value) || 1)} className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Years Experience *</label>
          <Input type="number" min={0} value={yearsExperience} onChange={(e) => setYearsExperience(Number(e.target.value) || 0)} className="mt-1.5 h-11" />
        </div>
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function TeacherStep4({
  answers,
  onComplete,
  saving,
}: {
  answers: any;
  onComplete: (data: any) => Promise<void>;
  saving: boolean;
}) {
  const [primaryGoal, setPrimaryGoal] = React.useState(answers.primaryGoal || "");
  const [biggestChallenge, setBiggestChallenge] = React.useState(answers.biggestChallenge || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleFinish = async () => {
    if (!primaryGoal) return setErr("Please select your main teaching goal.");
    if (!biggestChallenge) return setErr("Please select your biggest instructional challenge.");
    setErr(null);
    await onComplete({
      primaryGoal,
      biggestChallenge,
    });
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-6 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Main Goals for Using Zorbi *</label>
        <div className="flex flex-wrap gap-2">
          {TEACHER_GOALS.map((g) => (
            <Chip key={g} selected={primaryGoal === g} onClick={() => setPrimaryGoal(g)}>
              {g}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Biggest Teaching Challenge *</label>
        <div className="flex flex-wrap gap-2">
          {TEACHER_CHALLENGES.map((c) => (
            <Chip key={c} selected={biggestChallenge === c} onClick={() => setBiggestChallenge(c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleFinish} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />}
          Complete Educator Setup
        </Button>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* SCHOOL ADMINISTRATOR STEPS                                         */
/* ------------------------------------------------------------------ */

export function SchoolAdminStep2({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [name, setName] = React.useState(answers.name || "");
  const [phone, setPhone] = React.useState(answers.phone || "");
  const [institutionRole, setInstitutionRole] = React.useState(answers.institutionRole || "");
  const [schoolName, setSchoolName] = React.useState(answers.schoolName || "");
  const [institutionType, setInstitutionType] = React.useState(answers.institutionType || "");
  const [institutionWebsite, setInstitutionWebsite] = React.useState(answers.institutionWebsite || "");
  const [country, setCountry] = React.useState(answers.country || "Pakistan");
  const [city, setCity] = React.useState(answers.city || "");
  const [institutionAddress, setInstitutionAddress] = React.useState(answers.institutionAddress || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleContinue = async () => {
    if (!name.trim()) return setErr("Please enter your full name.");
    if (!phone.trim()) return setErr("Please enter your phone number.");
    if (!institutionRole.trim()) return setErr("Please enter your title/role in the institution.");
    if (!schoolName.trim()) return setErr("Please enter your school or institution name.");
    if (!institutionType) return setErr("Please select your institution type.");
    if (!institutionWebsite.trim()) return setErr("Please enter your official website (or placeholder URL).");
    if (!country.trim()) return setErr("Please enter country.");
    if (!city.trim()) return setErr("Please enter city.");
    if (!institutionAddress.trim()) return setErr("Please enter your institution's full address.");
    setErr(null);
    await persist({
      name: name.trim(),
      phone: phone.trim(),
      institutionRole: institutionRole.trim(),
      schoolName: schoolName.trim(),
      institutionType,
      institutionWebsite: institutionWebsite.trim(),
      country: country.trim(),
      city: city.trim(),
      institutionAddress: institutionAddress.trim(),
    }, 3);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Admin Full Name *</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Salman Ahmed" className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Phone Number *</label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+92 300 1234567" className="mt-1.5 h-11" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Role / Title *</label>
          <Input value={institutionRole} onChange={(e) => setInstitutionRole(e.target.value)} placeholder="e.g. Principal / Director" className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Official Website *</label>
          <Input value={institutionWebsite} onChange={(e) => setInstitutionWebsite(e.target.value)} placeholder="https://..." className="mt-1.5 h-11" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">School / Institution Name *</label>
        <Input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} placeholder="e.g. Beaconhouse School System" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Institution Type *</label>
        <div className="flex flex-wrap gap-2">
          {INSTITUTION_TYPES.map((t) => (
            <Chip key={t} selected={institutionType === t} onClick={() => setInstitutionType(t)}>
              {t}
            </Chip>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Country *</label>
          <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Pakistan" className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">City *</label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Karachi" className="mt-1.5 h-11" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Institution Address *</label>
        <Input value={institutionAddress} onChange={(e) => setInstitutionAddress(e.target.value)} placeholder="Street, Block, Sector, City" className="mt-1.5 h-11" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function SchoolAdminStep3({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [curriculum, setCurriculum] = React.useState(answers.curriculum || "");
  const [educationLevelsOffered, setEducationLevelsOffered] = React.useState<string[]>(answers.educationLevelsOffered || []);
  const [studentCount, setStudentCount] = React.useState(answers.studentCount || 500);
  const [teachingStaffCount, setTeachingStaffCount] = React.useState(answers.teachingStaffCount || 35);
  const [totalStaffCount, setTotalStaffCount] = React.useState(answers.totalStaffCount || 50);
  const [staffRoleCategories, setStaffRoleCategories] = React.useState<string[]>(answers.staffRoleCategories || []);
  const [schoolContactEmail, setSchoolContactEmail] = React.useState(answers.schoolContactEmail || answers.email || "");
  const [err, setErr] = React.useState<string | null>(null);

  const toggleLevel = (l: string) => {
    setEducationLevelsOffered((prev) => prev.includes(l) ? prev.filter((item) => item !== l) : [...prev, l]);
  };

  const toggleCategory = (c: string) => {
    setStaffRoleCategories((prev) => prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]);
  };

  const handleContinue = async () => {
    if (!curriculum) return setErr("Please select the curriculum or education board.");
    if (educationLevelsOffered.length === 0) return setErr("Please select at least one education level offered.");
    if (studentCount < 1) return setErr("Student count must be at least 1.");
    if (teachingStaffCount < 1) return setErr("Teaching staff count must be at least 1.");
    if (totalStaffCount < 1) return setErr("Total staff count must be at least 1.");
    if (staffRoleCategories.length === 0) return setErr("Please select at least one staff department/role category.");
    if (!schoolContactEmail.trim()) return setErr("Please enter official contact email for the school.");
    setErr(null);
    await persist({
      curriculum,
      educationLevelsOffered,
      studentCount,
      teachingStaffCount,
      totalStaffCount,
      staffRoleCategories,
      schoolContactEmail: schoolContactEmail.trim(),
    }, 4);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-5 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Curriculum / Education Board *</label>
        <div className="flex flex-wrap gap-2">
          {CURRICULUMS.map((c) => (
            <Chip key={c} selected={curriculum === c} onClick={() => setCurriculum(c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Education Levels Offered *</label>
        <div className="flex flex-wrap gap-2">
          {EDUCATION_LEVELS.map((l) => (
            <Chip key={l} selected={educationLevelsOffered.includes(l)} onClick={() => toggleLevel(l)}>
              {l}
            </Chip>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Students *</label>
          <Input type="number" min={1} value={studentCount} onChange={(e) => setStudentCount(Number(e.target.value) || 1)} className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Teaching Staff *</label>
          <Input type="number" min={1} value={teachingStaffCount} onChange={(e) => setTeachingStaffCount(Number(e.target.value) || 1)} className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Staff *</label>
          <Input type="number" min={1} value={totalStaffCount} onChange={(e) => setTotalStaffCount(Number(e.target.value) || 1)} className="mt-1.5 h-11" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Staff Role Categories / Departments *</label>
        <div className="flex flex-wrap gap-2">
          {STAFF_CATEGORIES.map((c) => (
            <Chip key={c} selected={staffRoleCategories.includes(c)} onClick={() => toggleCategory(c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">School Contact Email *</label>
        <Input type="email" value={schoolContactEmail} onChange={(e) => setSchoolContactEmail(e.target.value)} placeholder="contact@school.edu.pk" className="mt-1.5 h-11" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function SchoolAdminStep4({
  answers,
  onComplete,
  saving,
}: {
  answers: any;
  onComplete: (data: any) => Promise<void>;
  saving: boolean;
}) {
  const [schoolGoals, setSchoolGoals] = React.useState(answers.schoolGoals || "");
  const [institutionalChallenge, setInstitutionalChallenge] = React.useState(answers.institutionalChallenge || "");
  const [preferredSlug, setPreferredSlug] = React.useState(answers.preferredSlug || "");
  const [schoolDescription, setSchoolDescription] = React.useState(answers.schoolDescription || "");
  const [foundingPartnerInterest, setFoundingPartnerInterest] = React.useState(answers.foundingPartnerInterest ?? true);
  const [referralCode, setReferralCode] = React.useState(answers.referralCode || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleFinish = async () => {
    if (!schoolGoals.trim()) return setErr("Please enter the primary goals for your school.");
    if (!institutionalChallenge.trim()) return setErr("Please describe the biggest challenge facing your school.");
    if (!preferredSlug.trim()) return setErr("Please enter your preferred URL slug (e.g. your-school-name).");
    if (!schoolDescription.trim()) return setErr("Please provide a short public description for your school.");
    setErr(null);
    await onComplete({
      schoolGoals: schoolGoals.trim(),
      institutionalChallenge: institutionalChallenge.trim(),
      preferredSlug: preferredSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      schoolDescription: schoolDescription.trim(),
      foundingPartnerInterest,
      referralCode: referralCode.trim() || undefined,
    });
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">School Goals on Zorbi *</label>
        <Input value={schoolGoals} onChange={(e) => setSchoolGoals(e.target.value)} placeholder="e.g. Modernize learning with AI, improve board exam pass rates" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Biggest Institutional Challenge *</label>
        <Input value={institutionalChallenge} onChange={(e) => setInstitutionalChallenge(e.target.value)} placeholder="e.g. Teacher workload and remediation of weak students" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Preferred School URL Slug *</label>
        <Input value={preferredSlug} onChange={(e) => setPreferredSlug(e.target.value)} placeholder="e.g. lahore-grammar-main" className="mt-1.5 h-11 font-mono text-sm" />
        <p className="mt-1 text-xs text-muted-foreground">This becomes your profile link: zorbi.site/schools/{preferredSlug || "your-school"}</p>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Public School Description *</label>
        <textarea
          value={schoolDescription}
          onChange={(e) => setSchoolDescription(e.target.value)}
          rows={3}
          placeholder="A brief overview of your school's vision, history, and achievements..."
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
      </div>
      <div className="flex items-center gap-3 p-3.5 rounded-xl border border-border/80 bg-card">
        <input
          type="checkbox"
          id="foundingPartnerInterest"
          checked={foundingPartnerInterest}
          onChange={(e) => setFoundingPartnerInterest(e.target.checked)}
          className="size-4 rounded border-border text-[#4a6fd6] focus:ring-[#4a6fd6]"
        />
        <label htmlFor="foundingPartnerInterest" className="text-sm font-medium cursor-pointer">
          Apply for Founding Partner Program (50 school limit, locked PKR 5,000 onboarding fee)
        </label>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Referral Code (Optional)</label>
        <Input value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} placeholder="e.g. REF123" className="mt-1.5 h-11 font-mono uppercase" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleFinish} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />}
          Submit School Application
        </Button>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* COUNSELLOR STEPS                                                   */
/* ------------------------------------------------------------------ */

export function CounsellorStep2({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [name, setName] = React.useState(answers.name || "");
  const [country, setCountry] = React.useState(answers.country || "Pakistan");
  const [city, setCity] = React.useState(answers.city || "");
  const [organizationName, setOrganizationName] = React.useState(answers.organizationName || "");
  const [organizationWebsite, setOrganizationWebsite] = React.useState(answers.organizationWebsite || "");
  const [referralCode, setReferralCode] = React.useState(answers.referralCode || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleContinue = async () => {
    if (!name.trim()) return setErr("Please enter your full name.");
    if (!country.trim()) return setErr("Please enter your country.");
    if (!city.trim()) return setErr("Please enter your city.");
    if (!organizationName.trim()) return setErr("Please enter your organization or practice name.");
    setErr(null);
    await persist({
      name: name.trim(),
      country: country.trim(),
      city: city.trim(),
      organizationName: organizationName.trim(),
      organizationWebsite: organizationWebsite.trim() || undefined,
      referralCode: referralCode.trim() || undefined,
    }, 3);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Name *</label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Zainab Siddiqui" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email</label>
        <Input value={answers.email || ""} disabled className="mt-1.5 h-11 opacity-70 cursor-not-allowed" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Country *</label>
          <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Pakistan" className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">City *</label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Islamabad" className="mt-1.5 h-11" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Organization or Practice Name *</label>
        <Input value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} placeholder="e.g. EduAdmit Advisory" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Website (Optional)</label>
        <Input value={organizationWebsite} onChange={(e) => setOrganizationWebsite(e.target.value)} placeholder="https://..." className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Referral Code (Optional)</label>
        <Input value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} placeholder="e.g. REF123" className="mt-1.5 h-11 font-mono uppercase" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function CounsellorStep3({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [counsellingArea, setCounsellingArea] = React.useState(answers.counsellingArea || "");
  const [studentsSupportedCount, setStudentsSupportedCount] = React.useState(answers.studentsSupportedCount || 40);
  const [targetRegions, setTargetRegions] = React.useState<string[]>(answers.targetRegions || []);
  const [err, setErr] = React.useState<string | null>(null);

  const toggleRegion = (r: string) => {
    setTargetRegions((prev) => prev.includes(r) ? prev.filter((item) => item !== r) : [...prev, r]);
  };

  const handleContinue = async () => {
    if (!counsellingArea) return setErr("Please select your counselling specialization area.");
    if (studentsSupportedCount < 1) return setErr("Students supported count must be at least 1.");
    if (targetRegions.length === 0) return setErr("Please select at least one target country or region.");
    setErr(null);
    await persist({
      counsellingArea,
      studentsSupportedCount,
      targetRegions,
    }, 4);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-5 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Counselling Area *</label>
        <div className="flex flex-wrap gap-2">
          {COUNSELLING_AREAS.map((a) => (
            <Chip key={a} selected={counsellingArea === a} onClick={() => setCounsellingArea(a)}>
              {a}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Approx. Students Supported Per Year *</label>
        <Input type="number" min={1} value={studentsSupportedCount} onChange={(e) => setStudentsSupportedCount(Number(e.target.value) || 1)} className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Target Countries / Regions *</label>
        <div className="flex flex-wrap gap-2">
          {TARGET_COUNTRIES.map((c) => (
            <Chip key={c} selected={targetRegions.includes(c)} onClick={() => toggleRegion(c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function CounsellorStep4({
  answers,
  onComplete,
  saving,
}: {
  answers: any;
  onComplete: (data: any) => Promise<void>;
  saving: boolean;
}) {
  const [primaryGoal, setPrimaryGoal] = React.useState(answers.primaryGoal || "");
  const [biggestChallenge, setBiggestChallenge] = React.useState(answers.biggestChallenge || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleFinish = async () => {
    if (!primaryGoal.trim()) return setErr("Please enter your main goals.");
    if (!biggestChallenge.trim()) return setErr("Please describe your biggest challenge.");
    setErr(null);
    await onComplete({
      primaryGoal: primaryGoal.trim(),
      biggestChallenge: biggestChallenge.trim(),
    });
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Main Goals for Joining Zorbi *</label>
        <Input value={primaryGoal} onChange={(e) => setPrimaryGoal(e.target.value)} placeholder="e.g. Guide students with data-backed profile building and test prep" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Biggest Challenge in Counselling *</label>
        <Input value={biggestChallenge} onChange={(e) => setBiggestChallenge(e.target.value)} placeholder="e.g. Keeping students accountable to deadlines and standardized prep" className="mt-1.5 h-11" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleFinish} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />}
          Complete Counsellor Setup
        </Button>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* OTHER ROLE STEPS                                                   */
/* ------------------------------------------------------------------ */

export function OtherStep2({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [name, setName] = React.useState(answers.name || "");
  const [country, setCountry] = React.useState(answers.country || "Pakistan");
  const [city, setCity] = React.useState(answers.city || "");
  const [referralCode, setReferralCode] = React.useState(answers.referralCode || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleContinue = async () => {
    if (!name.trim()) return setErr("Please enter your full name.");
    if (!country.trim()) return setErr("Please enter your country.");
    if (!city.trim()) return setErr("Please enter your city.");
    setErr(null);
    await persist({
      name: name.trim(),
      country: country.trim(),
      city: city.trim(),
      referralCode: referralCode.trim() || undefined,
    }, 3);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Name *</label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Farhan Ali" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email</label>
        <Input value={answers.email || ""} disabled className="mt-1.5 h-11 opacity-70 cursor-not-allowed" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Country *</label>
          <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Pakistan" className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">City *</label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Karachi" className="mt-1.5 h-11" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Referral Code (Optional)</label>
        <Input value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} placeholder="e.g. REF123" className="mt-1.5 h-11 font-mono uppercase" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function OtherStep3({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [educationRelationship, setEducationRelationship] = React.useState(answers.educationRelationship || "");
  const [joinReason, setJoinReason] = React.useState(answers.joinReason || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleContinue = async () => {
    if (!educationRelationship.trim()) return setErr("Please describe your relationship to education.");
    if (!joinReason.trim()) return setErr("Please describe why you are joining Zorbi.");
    setErr(null);
    await persist({
      educationRelationship: educationRelationship.trim(),
      joinReason: joinReason.trim(),
    }, 4);
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Relationship to Education *</label>
        <Input value={educationRelationship} onChange={(e) => setEducationRelationship(e.target.value)} placeholder="e.g. EdTech enthusiast, community mentor, researcher" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Reason for Joining Zorbi *</label>
        <Input value={joinReason} onChange={(e) => setJoinReason(e.target.value)} placeholder="e.g. Looking to support students, explore AI learning tools" className="mt-1.5 h-11" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

export function OtherStep4({
  answers,
  onComplete,
  saving,
}: {
  answers: any;
  onComplete: (data: any) => Promise<void>;
  saving: boolean;
}) {
  const [primaryGoal, setPrimaryGoal] = React.useState(answers.primaryGoal || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleFinish = async () => {
    if (!primaryGoal.trim()) return setErr("Please enter your primary goals on Zorbi.");
    setErr(null);
    await onComplete({
      primaryGoal: primaryGoal.trim(),
    });
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your Goals on Zorbi *</label>
        <Input value={primaryGoal} onChange={(e) => setPrimaryGoal(e.target.value)} placeholder="e.g. Discover educational innovations, collaborate with mentors" className="mt-1.5 h-11" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleFinish} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />}
          Complete Setup
        </Button>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* STUDENT BASIC INFO STEP                                            */
/* ------------------------------------------------------------------ */

export function StudentStep2({
  answers,
  persist,
  saving,
}: {
  answers: any;
  persist: (next: any, nextStep?: number) => Promise<boolean>;
  saving: boolean;
}) {
  const [name, setName] = React.useState(answers.name || "");
  const [country, setCountry] = React.useState(answers.country || "Pakistan");
  const [city, setCity] = React.useState(answers.city || "");
  const [referralCode, setReferralCode] = React.useState(answers.referralCode || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleContinue = async () => {
    if (!name.trim()) return setErr("Please enter your full name.");
    if (!country.trim()) return setErr("Please enter your country.");
    if (!city.trim()) return setErr("Please enter your city.");
    setErr(null);
    await persist(
      {
        name: name.trim(),
        country: country.trim(),
        city: city.trim(),
        referralCode: referralCode.trim() || undefined,
      },
      3,
    );
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="mt-8 space-y-4 max-w-lg mx-auto">
      <ErrorNote message={err} />
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Name *</label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ayesha Khan" className="mt-1.5 h-11" />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email</label>
        <Input value={answers.email || ""} disabled className="mt-1.5 h-11 opacity-70 cursor-not-allowed" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Country *</label>
          <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Pakistan" className="mt-1.5 h-11" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">City *</label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Lahore" className="mt-1.5 h-11" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Referral Code (Optional)</label>
        <Input value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} placeholder="e.g. ZORBI30" className="mt-1.5 h-11 font-mono uppercase" />
      </div>
      <div className="pt-4 flex justify-center">
        <Button onClick={handleContinue} disabled={saving} className="px-8 cursor-pointer">
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
          Continue
        </Button>
      </div>
    </motion.div>
  );
}

