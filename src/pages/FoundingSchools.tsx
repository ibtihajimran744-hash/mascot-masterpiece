import { useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Link } from "react-router";
import { api } from "@/convex/_generated/api";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Shield,
  Users,
  Trophy,
  Link2,
  Zap,
  Calendar,
  CreditCard,
  Building2,
  Mail,
  Phone,
  Globe,
  MapPin,
  GraduationCap,
  Star,
} from "lucide-react";

const INSTITUTION_TYPES = [
  "School", "College", "University", "Academy",
  "Technical Institute", "Coaching Centre", "Other",
];

const EDUCATION_LEVELS = [
  "Primary", "Middle School", "Secondary", "Higher Secondary",
  "Undergraduate", "Graduate", "Vocational", "Multiple Levels",
];

const STEPS = ["details", "contact", "payment", "complete"];

export default function FoundingSchools() {
  const { isAuthenticated } = useConvexAuth();
  // This page is public marketing, but myApplication is protected. Skipping
  // the query while signed out prevents an avoidable Convex authorization
  // error before the visitor has chosen to apply.
  const myApp = useQuery(
    api.foundingSchools.myApplication,
    isAuthenticated ? {} : "skip",
  );
  const submitApp = useMutation(api.foundingSchools.submitApplication);
  const generateReceiptUploadUrl = useMutation(api.foundingSchools.generateReceiptUploadUrl);
  const submitPay = useMutation(api.foundingSchools.submitPayment);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    schoolName: "",
    institutionType: "School",
    country: "Pakistan",
    city: "",
    website: "",
    adminFullName: "",
    adminPosition: "",
    officialEmail: "",
    phone: "",
    studentCount: "",
    teacherCount: "",
    educationLevels: [] as string[],
    reasonForJoining: "",
    description: "",
    preferredSlug: "",
    totalStaffCount: "",
    staffRoleCategories: [] as string[],
    institutionAddress: "",
    curriculum: "",
    schoolContactEmail: "",
    schoolGoals: "",
    institutionalChallenge: "",
    foundingPartnerInterest: true,
    referralCode: "",
  });

  const [payment, setPayment] = useState({
    paymentMethod: "jazzcash" as "jazzcash" | "easypaisa" | "bank_transfer" | "raast",
    senderName: "",
    senderAccount: "",
    amount: "5000",
    transactionId: "",
    paymentDate: new Date().toISOString().split("T")[0],
    senderPhone: "",
    note: "",
  });
  const [receiptFile, setReceiptFile] = useState<File | null>(null);

  const patch = (field: string, value: string | string[]) => {
    setForm((f) => ({ ...f, [field]: value }));
    setError("");
  };

  const patchPay = (field: string, value: string) => {
    setPayment((p) => ({ ...p, [field]: value }));
    setError("");
  };

  const toggleLevel = (level: string) => {
    setForm((f) => ({
      ...f,
      educationLevels: f.educationLevels.includes(level)
        ? f.educationLevels.filter((l) => l !== level)
        : [...f.educationLevels, level],
    }));
  };

  const handleDetailsSubmit = async () => {
    if (!isAuthenticated) return setError("Please sign in before submitting a founding-school application.");
    if (!form.schoolName.trim()) return setError("School name is required.");
    if (!form.city.trim()) return setError("City is required.");
    if (!form.adminFullName.trim()) return setError("Administrator name is required.");
    if (!form.adminPosition.trim()) return setError("Position is required.");
    if (!form.officialEmail.trim()) return setError("Email is required.");
    if (!form.institutionAddress.trim()) return setError("Institution address is required.");
    if (!form.curriculum.trim()) return setError("Curriculum or education board is required.");
    if (!form.schoolContactEmail.trim()) return setError("Official school contact email is required.");
    if (!form.schoolGoals.trim()) return setError("School goals are required.");
    if (!form.institutionalChallenge.trim()) return setError("Institutional challenge is required.");
    if (!form.description.trim()) return setError("School description is required.");
    setLoading(true);
    try {
      await submitApp({
        ...form,
        studentCount: form.studentCount ? parseInt(form.studentCount) : undefined,
        teacherCount: form.teacherCount ? parseInt(form.teacherCount) : undefined,
        totalStaffCount: form.totalStaffCount ? parseInt(form.totalStaffCount) : undefined,
        staffRoleCategories: form.staffRoleCategories.length ? form.staffRoleCategories : undefined,
        institutionAddress: form.institutionAddress,
        curriculum: form.curriculum,
        schoolContactEmail: form.schoolContactEmail,
        schoolGoals: form.schoolGoals,
        institutionalChallenge: form.institutionalChallenge,
        foundingPartnerInterest: form.foundingPartnerInterest,
        referralCode: form.referralCode || undefined,
        agreedToTerms: true,
        consentToContact: true,
      });
      setStep(1);
      toast.success("Application submitted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSubmit = async () => {
    if (!isAuthenticated) return setError("Please sign in before submitting payment details.");
    if (!myApp) return;
    if (!payment.senderName.trim()) return setError("Sender name is required.");
    if (!payment.transactionId.trim()) return setError("Transaction ID is required.");
    if (!payment.amount || parseInt(payment.amount) < 5000) return setError("Minimum payment is PKR 5,000.");
    if (!receiptFile) return setError("Please attach a screenshot or photo of the payment receipt.");
    if (receiptFile.size > 5 * 1024 * 1024) return setError("Receipt must be smaller than 5 MB.");
    if (!["image/png", "image/jpeg", "application/pdf"].includes(receiptFile.type)) return setError("Receipt must be a PNG, JPG or PDF file.");
    setLoading(true);
    try {
      const uploadUrl = await generateReceiptUploadUrl();
      const uploadResponse = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": receiptFile.type || "application/octet-stream" },
        body: receiptFile,
      });
      if (!uploadResponse.ok) throw new Error("Receipt upload failed. Please try again.");
      const uploadResult = (await uploadResponse.json()) as { storageId?: string };
      if (!uploadResult.storageId) throw new Error("Receipt upload did not return a file ID.");
      await submitPay({
        applicationId: myApp._id,
        paymentMethod: payment.paymentMethod,
        senderName: payment.senderName,
        senderAccount: payment.senderAccount || undefined,
        amount: parseInt(payment.amount),
        transactionId: payment.transactionId,
        paymentDate: new Date(payment.paymentDate).getTime(),
        senderPhone: payment.senderPhone || undefined,
        receiptStorageId: uploadResult.storageId as any,
        note: payment.note || undefined,
      });
      setStep(2);
      toast.success("Payment submitted for review.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // If already applied, show status
  if (myApp && myApp.status !== "draft") {
    return (
      <PageShell>
        <section className="mx-auto max-w-2xl px-5 py-24 sm:px-8">
          <div className="rounded-2xl border border-border/80 bg-card p-8">
            <div className="flex items-center gap-3">
              <div className={`flex size-10 items-center justify-center rounded-full ${
                myApp.status === "approved" ? "bg-emerald-500/10" :
                myApp.status === "rejected" ? "bg-red-500/10" : "bg-yellow-500/10"
              }`}>
                {myApp.status === "approved" ? (
                  <CheckCircle2 className="size-5 text-emerald-500" />
                ) : myApp.status === "rejected" ? (
                  <Building2 className="size-5 text-red-500" />
                ) : (
                  <Calendar className="size-5 text-yellow-600" />
                )}
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  {myApp.status === "approved" ? "Application Approved" :
                   myApp.status === "rejected" ? "Application Not Approved" :
                   "Application Under Review"}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {myApp.schoolName}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <StatusRow label="Application" value={myApp.status.replace(/_/g, " ")} />
              <StatusRow label="Payment" value={myApp.paymentStatus ?? "Not submitted"} />
              {myApp.paymentMethod && (
                <StatusRow label="Method" value={myApp.paymentMethod.replace(/_/g, " ")} />
              )}
              {myApp.paymentAmount && (
                <StatusRow label="Amount" value={`PKR ${myApp.paymentAmount.toLocaleString()}`} />
              )}
            </div>

            {myApp.status === "submitted" && (
              <div className="mt-6">
                <Button
                  className="w-full cursor-pointer"
                  onClick={() => setStep(1)}
                >
                  Submit Payment
                  <CreditCard className="ml-2 size-4" />
                </Button>
              </div>
            )}

            {myApp.status === "approved" && myApp.schoolProfileId && (
              <div className="mt-6 flex flex-col gap-3">
                <Link to={`/schools/${myApp.schoolName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`}>
                  <Button className="w-full cursor-pointer">
                    View Public Profile
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
                <Link to="/school/partner">
                  <Button variant="outline" className="w-full cursor-pointer">
                    Open Partner Portal
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </section>
      </PageShell>
    );
  }

  return (
    <PageShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[500px] bg-[radial-gradient(55%_50%_at_50%_34%,oklch(0.94_0.004_255),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-4xl px-5 pb-16 pt-20 text-center sm:px-8 sm:pt-28">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#6c3aef]/20 bg-[#6c3aef]/5 px-4 py-1.5">
            <Shield className="size-3.5 text-[#6c3aef]" />
            <span className="text-xs font-medium text-[#6c3aef]">
              Founding School Program
            </span>
          </div>
          <h1 className="mx-auto mt-8 max-w-2xl text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            Shape the future of learning at your institution.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
            Join Zorbi as a Founding School. Reserve your position, lock in early pricing,
            and help build the platform your students and teachers will use.
          </p>
        </div>
      </section>

      {/* Offer */}
      <section className="mx-auto max-w-4xl px-5 pb-16 sm:px-8">
        <div className="rounded-2xl border border-[#6c3aef]/20 bg-[#6c3aef]/5 p-8">
          <div className="text-center">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#6c3aef]">
              Founding School
            </p>
            <p className="mt-3 flex items-baseline justify-center gap-1">
              <span className="text-4xl font-bold tracking-tight">PKR 5,000</span>
              <span className="text-sm text-muted-foreground">/month</span>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Reservation payment today, credited as your first month when Zorbi launches.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              { icon: Shield, text: "Founding School badge" },
              { icon: Users, text: "Student, parent, teacher and admin accounts" },
              { icon: Trophy, text: "Pre-launch challenge invitations" },
              { icon: Link2, text: "Unique referral link" },
              { icon: Star, text: "Priority feedback channel" },
              { icon: Zap, text: "12-month founding price lock" },
            ].map((benefit) => (
              <div key={benefit.text} className="flex items-start gap-3">
                <benefit.icon className="mt-0.5 size-4 shrink-0 text-[#6c3aef]" />
                <span className="text-sm text-foreground">{benefit.text}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-border/70 bg-background p-4">
            <p className="text-xs leading-5 text-muted-foreground">
              Recurring monthly billing begins when Zorbi launches in November 2026.
              One school campus is included. AI usage, messaging and storage are subject to fair-use limits.
              If Zorbi rejects your institution during verification, your reservation payment will be marked for refund.
            </p>
          </div>
        </div>
      </section>

      {/* What is Zorbi */}
      <section className="border-t border-border/70 bg-card/40">
        <div className="mx-auto max-w-4xl px-5 py-16 sm:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-center">
            What is Zorbi?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-sm leading-7 text-muted-foreground">
            Zorbi is an AI-powered education platform launching in November 2026.
            It helps students stay consistent, discover scholarships and opportunities,
            and gives teachers tools for quizzes, engagement tracking and school-wide rankings.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {[
              { icon: Zap, title: "What is available now", desc: "Founding School portal, challenge invitations and the Zorbi School Network directory." },
              { icon: GraduationCap, title: "What launches in November", desc: "Full student dashboard, AI tutor, teacher quiz system, competitions and parent accounts." },
              { icon: Users, title: "What your school gets", desc: "Admin dashboard, teacher management, class setup, student accounts and school analytics." },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-border/80 bg-card p-6">
                <item.icon className="size-5 text-muted-foreground" />
                <h3 className="mt-4 text-sm font-semibold">{item.title}</h3>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Application Form */}
      <section className="mx-auto max-w-2xl px-5 py-16 sm:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight">Apply as a Founding School</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Complete the form below. We aim to review applications within two business days.
          </p>
        </div>

        {/* Progress */}
        <div className="mt-8 flex items-center justify-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${
                i <= step ? "bg-[#6c3aef] text-white" : "bg-muted text-muted-foreground"
              }`}>
                {i < step ? <CheckCircle2 className="size-3.5" /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`h-px w-8 ${i < step ? "bg-[#6c3aef]" : "bg-border"}`} />
              )}
            </div>
          ))}
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-center text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Step 0: School Details */}
        {step === 0 && (
          <div className="mt-8 space-y-5">
            <Field label="School / Institution Name" required>
              <Input value={form.schoolName} onChange={(e) => patch("schoolName", e.target.value)} placeholder="e.g. Beacon Academy" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Institution Type" required>
                <select
                  value={form.institutionType}
                  onChange={(e) => patch("institutionType", e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {INSTITUTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="City" required>
                <Input value={form.city} onChange={(e) => patch("city", e.target.value)} placeholder="e.g. Lahore" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Country" required>
                <Input value={form.country} onChange={(e) => patch("country", e.target.value)} />
              </Field>
              <Field label="Website (optional)">
                <Input type="url" value={form.website} onChange={(e) => patch("website", e.target.value)} placeholder="https://..." />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Approx. Students">
                <Input type="number" min="1" value={form.studentCount} onChange={(e) => patch("studentCount", e.target.value)} placeholder="e.g. 500" />
              </Field>
              <Field label="Approx. Teachers">
                <Input type="number" min="1" value={form.teacherCount} onChange={(e) => patch("teacherCount", e.target.value)} placeholder="e.g. 30" />
              </Field>
            </div>
            <Field label="Institution Address" required>
              <Input value={form.institutionAddress} onChange={(e) => patch("institutionAddress", e.target.value)} placeholder="Street, area, city" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Curriculum / Board" required>
                <Input value={form.curriculum} onChange={(e) => patch("curriculum", e.target.value)} placeholder="e.g. Punjab Board / Cambridge" />
              </Field>
              <Field label="Total Staff" required>
                <Input type="number" min="1" value={form.totalStaffCount} onChange={(e) => patch("totalStaffCount", e.target.value)} placeholder="e.g. 50" />
              </Field>
            </div>
            <Field label="Staff Departments" hint="Select all that apply" required>
              <div className="flex flex-wrap gap-2 mt-1">
                {["Science", "Mathematics", "Languages", "Humanities", "Computer Science", "Administration", "Student Support"].map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, staffRoleCategories: f.staffRoleCategories.includes(category) ? f.staffRoleCategories.filter((x) => x !== category) : [...f.staffRoleCategories, category] }))}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${form.staffRoleCategories.includes(category) ? "border-[#6c3aef] bg-[#6c3aef]/5 text-[#6c3aef]" : "border-border text-muted-foreground hover:border-foreground/25"}`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Official School Contact Email" required>
              <Input type="email" value={form.schoolContactEmail} onChange={(e) => patch("schoolContactEmail", e.target.value)} placeholder="contact@school.edu.pk" />
            </Field>
            <Field label="Education Levels" hint="Select all that apply">
              <div className="flex flex-wrap gap-2 mt-1">
                {EDUCATION_LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => toggleLevel(level)}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      form.educationLevels.includes(level)
                        ? "border-[#6c3aef] bg-[#6c3aef]/5 text-[#6c3aef]"
                        : "border-border text-muted-foreground hover:border-foreground/25"
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Why do you want to join Zorbi?" required>
              <Textarea value={form.reasonForJoining} onChange={(e) => patch("reasonForJoining", e.target.value)} placeholder="Tell us what matters most to your school..." rows={3} />
            </Field>
            <Field label="School Goals" required>
              <Textarea value={form.schoolGoals} onChange={(e) => patch("schoolGoals", e.target.value)} placeholder="What should Zorbi help your institution achieve?" rows={3} />
            </Field>
            <Field label="Biggest Institutional Challenge" required>
              <Textarea value={form.institutionalChallenge} onChange={(e) => patch("institutionalChallenge", e.target.value)} placeholder="What is the biggest learning or administration challenge?" rows={3} />
            </Field>
            <Field label="School Description" required hint="Shown on your public profile">
              <Textarea value={form.description} onChange={(e) => patch("description", e.target.value)} placeholder="A brief description of your institution..." rows={3} />
            </Field>
            <Button className="w-full cursor-pointer" onClick={handleDetailsSubmit} disabled={loading}>
              {loading ? "Submitting..." : "Submit Application"}
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </div>
        )}

        {/* Step 1: Payment */}
        {step === 1 && (
          <div className="mt-8 space-y-5">
            <div className="rounded-xl border border-border/80 bg-card p-5">
              <p className="text-sm font-semibold">Reservation Payment</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Send PKR 5,000 via one of the methods below, then enter the transaction details.
              </p>
              <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                <p><strong>JazzCash:</strong> 0318-7700523 (Nighat Yasmin)</p>
                <p><strong>Easypaisa:</strong> 0318-7700523 (Nighat Yasmin)</p>
                <p><strong>Bank / RAAST:</strong> Contact Zorbi support before sending through another method.</p>
              </div>
            </div>

            <Field label="Payment Method" required>
              <select
                value={payment.paymentMethod}
                onChange={(e) => patchPay("paymentMethod", e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="jazzcash">JazzCash</option>
                <option value="easypaisa">Easypaisa</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="raast">RAAST</option>
              </select>
            </Field>
            <Field label="Sender Name" required>
              <Input value={payment.senderName} onChange={(e) => patchPay("senderName", e.target.value)} placeholder="Name on the account" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Amount (PKR)" required>
                <Input type="number" min="5000" value={payment.amount} onChange={(e) => patchPay("amount", e.target.value)} />
              </Field>
              <Field label="Transaction ID" required>
                <Input value={payment.transactionId} onChange={(e) => patchPay("transactionId", e.target.value)} placeholder="e.g. 1234567890" />
              </Field>
            </div>
            <Field label="Payment Date" required>
              <Input type="date" value={payment.paymentDate} onChange={(e) => patchPay("paymentDate", e.target.value)} />
            </Field>
            <Field label="Sender Account / Phone" hint="Optional">
              <Input value={payment.senderAccount} onChange={(e) => patchPay("senderAccount", e.target.value)} placeholder="Account or phone number" />
            </Field>
            <Field label="Sender Phone" required>
              <Input value={payment.senderPhone} onChange={(e) => patchPay("senderPhone", e.target.value)} placeholder="Phone used for the payment" />
            </Field>
            <Field label="Payment Receipt" required hint="PNG, JPG or PDF; keep it under 5 MB">
              <Input type="file" accept="image/png,image/jpeg,application/pdf" onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)} />
            </Field>
            <Field label="Note" hint="Optional">
              <Textarea value={payment.note} onChange={(e) => patchPay("note", e.target.value)} placeholder="Any additional details..." rows={2} />
            </Field>
            <div className="flex gap-3">
              <Button variant="outline" className="cursor-pointer" onClick={() => setStep(0)}>
                <ArrowLeft className="mr-2 size-4" /> Back
              </Button>
              <Button className="flex-1 cursor-pointer" onClick={handlePaymentSubmit} disabled={loading}>
                {loading ? "Submitting..." : "Submit Payment"}
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Confirmation */}
        {step === 2 && (
          <div className="mt-8 rounded-2xl border border-border/80 bg-card p-8 text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-[#6c3aef]/10">
              <CheckCircle2 className="size-7 text-[#6c3aef]" />
            </div>
            <h3 className="text-lg font-bold tracking-tight">Payment submitted</h3>
            <p className="mt-2 max-w-md mx-auto text-sm leading-6 text-muted-foreground">
              Your reservation payment is under review. We aim to verify payments within two business days.
              You will be able to access your Founding Partner portal once your application is approved.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link to="/founding-schools">
                <Button variant="outline" className="cursor-pointer">Back to Overview</Button>
              </Link>
              <Link to="/">
                <Button className="cursor-pointer">Return Home</Button>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* FAQ */}
      <section className="border-t border-border/70 bg-card/40">
        <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-center">Frequently Asked Questions</h2>
          <div className="mt-8 space-y-4">
            {[
              {
                q: "Is the PKR 5,000 a one-time payment?",
                a: "It is a monthly reservation. PKR 5,000 is credited as your first subscription month when Zorbi launches. Recurring billing starts in November 2026 at the same founding price for 12 months.",
              },
              {
                q: "What happens if my application is rejected?",
                a: "Your reservation payment will be marked for refund. Zorbi will contact you with next steps.",
              },
              {
                q: "When does Zorbi launch?",
                a: "Zorbi's full student and teacher platform is planned for November 2026. Founding Schools get early access before the public rollout.",
              },
              {
                q: "How long does review take?",
                a: "We aim to review applications and payments within two business days.",
              },
              {
                q: "Can I change my application after submitting?",
                a: "Contact support@zorbi.site if you need to update your application details.",
              },
            ].map((faq) => (
              <div key={faq.q} className="rounded-2xl border border-border/80 bg-card p-6">
                <p className="text-sm font-semibold">{faq.q}</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label className="text-sm">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-1">{children}</div>
    </div>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-4 py-2.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium capitalize">{value}</span>
    </div>
  );
}
