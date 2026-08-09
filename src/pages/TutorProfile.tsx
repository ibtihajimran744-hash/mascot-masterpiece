import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { getTutor } from "@/lib/tutors";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Flag,
  Globe,
  GraduationCap,
  Loader2,
  Rocket,
  ShieldCheck,
  Star,
} from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { useMutation } from "convex/react";

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

const VERIFICATION_LABEL: Record<string, string> = {
  verified: "Verified",
  background_checked: "Background checked",
  new: "New tutor",
};

const REPORT_REASONS = [
  "Inappropriate or unprofessional behaviour",
  "Session did not happen as booked",
  "Quality of tutoring was very poor",
  "Suspected fake identity or qualifications",
  "Asked for contact details outside Zorbi",
  "Something else",
];

export default function TutorProfile() {
  const { id } = useParams<{ id: string }>();
  const tutor = id ? getTutor(id) : undefined;
  const reportTutor = useMutation(api.tutors.reportTutor);

  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]!);
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);

  if (!tutor) {
    return (
      <PageShell>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-5 py-32 text-center sm:px-8">
          <p className="eyebrow">Tutor</p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">
            This tutor could not be found.
          </h1>
          <Link to="/tutors" className="mt-8">
            <Button variant="outline" className="cursor-pointer">
              <ArrowLeft className="mr-2 size-4" />
              Back to tutors
            </Button>
          </Link>
        </div>
      </PageShell>
    );
  }

  const handleReport = async () => {
    setReporting(true);
    try {
      await reportTutor({
        tutorId: tutor.id,
        reason: reportReason,
        details: reportDetails,
      });
      toast.success("Report submitted — our safety team will review it.");
      setReportDetails("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "The report could not be sent.",
      );
    } finally {
      setReporting(false);
    }
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8">
        <Link
          to="/tutors"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          All tutors
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-14">
          {/* Profile */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            <motion.div
              variants={fadeUp}
              className="flex flex-col gap-5 sm:flex-row sm:items-start"
            >
              <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#a8c4ff] to-[#5b7fd4] text-2xl font-semibold text-white">
                {initials(tutor.name)}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    {tutor.name}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#4a6fd6]">
                    <BadgeCheck className="size-3" />
                    {VERIFICATION_LABEL[tutor.verification]}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-card px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                    <Rocket className="size-3 text-[#5b7fd4]" />
                    Joining at launch
                  </span>
                </div>
                <p className="mt-1.5 text-base font-medium text-muted-foreground">
                  {tutor.tagline}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Star className="size-4 fill-amber-400 text-amber-400" />
                    <span className="font-semibold text-foreground">
                      {tutor.rating.toFixed(1)}
                    </span>
                    ({tutor.reviewCount} reviews)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="size-4" />
                    {tutor.experienceYears} years
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="size-4" />
                    Responds {tutor.responseTime.toLowerCase()}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Globe className="size-4" />
                    {tutor.timezone}
                  </span>
                </div>
              </div>
            </motion.div>

            <motion.div variants={fadeUp} className="mt-8">
              <h2 className="text-base font-semibold tracking-tight">About</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                {tutor.bio}
              </p>
            </motion.div>

            <motion.div variants={fadeUp} className="mt-8">
              <h2 className="text-base font-semibold tracking-tight">
                Qualifications
              </h2>
              <ul className="mt-3 space-y-2.5">
                {tutor.qualifications.map((qualification) => (
                  <li
                    key={qualification}
                    className="flex items-start gap-2.5 text-sm text-muted-foreground"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
                    {qualification}
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div variants={fadeUp} className="mt-8">
              <h2 className="text-base font-semibold tracking-tight">
                Subjects
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {tutor.subjects.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-muted-foreground"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </motion.div>

            <motion.div variants={fadeUp} className="mt-8">
              <h2 className="text-base font-semibold tracking-tight">
                Recent reviews
              </h2>
              <div className="mt-4 space-y-4">
                {tutor.reviews.map((review) => (
                  <div
                    key={review.name + review.text}
                    className="rounded-2xl border border-border/80 bg-card p-5"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-sm font-semibold tracking-tight">
                        {review.name}
                      </p>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        {review.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {review.text}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              variants={fadeUp}
              className="mt-8 flex items-start gap-3 rounded-2xl border border-border/80 bg-card p-5"
            >
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#5b7fd4]" />
              <div className="text-xs leading-5 text-muted-foreground">
                <p>
                  {tutor.name.split(" ")[0]} is an independent tutor using the
                  Zorbi marketplace — not a Zorbi employee. All sessions,
                  payments and messages stay inside Zorbi. Something not
                  right?{" "}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        type="button"
                        className="cursor-pointer font-medium text-foreground underline underline-offset-2 hover:opacity-70"
                      >
                        Report a problem
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Report a problem</AlertDialogTitle>
                        <AlertDialogDescription>
                          Reports go straight to our safety team. Please only
                          share details relevant to the issue.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <div className="space-y-4 py-2">
                        <div>
                          <label
                            htmlFor="report-reason"
                            className="mb-2 block text-sm font-medium"
                          >
                            Reason
                          </label>
                          <Select
                            value={reportReason}
                            onValueChange={setReportReason}
                          >
                            <SelectTrigger
                              id="report-reason"
                              className="w-full"
                            >
                              <SelectValue placeholder="Choose a reason" />
                            </SelectTrigger>
                            <SelectContent>
                              {REPORT_REASONS.map((reason) => (
                                <SelectItem key={reason} value={reason}>
                                  {reason}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label
                            htmlFor="report-details"
                            className="mb-2 block text-sm font-medium"
                          >
                            Details (optional)
                          </label>
                          <Textarea
                            id="report-details"
                            value={reportDetails}
                            onChange={(event) => setReportDetails(event.target.value)}
                            placeholder="What happened? When?"
                            className="min-h-[100px] resize-y"
                          />
                        </div>
                      </div>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={(event) => {
                            event.preventDefault();
                            void handleReport();
                          }}
                          disabled={reporting}
                          className="cursor-pointer"
                        >
                          {reporting ? (
                            <>
                              <Loader2 className="mr-2 size-4 animate-spin" />
                              Submitting…
                            </>
                          ) : (
                            <>
                              <Flag className="mr-2 size-4" />
                              Submit report
                            </>
                          )}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </p>
              </div>
            </motion.div>
          </motion.div>

          {/* Booking card — pre-launch */}
          <motion.aside
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="lg:pt-2"
          >
            <div className="rounded-2xl border border-border/80 bg-card p-7 lg:sticky lg:top-24">
              <div className="py-6 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#5b7fd4]/10">
                  <Rocket className="size-6 text-[#5b7fd4]" />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">
                  Human tutoring is coming to Zorbi
                </h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
                  Sessions with {tutor.name.split(" ")[0]} can't be booked yet
                  — Zorbi is preparing for launch. Join the waitlist and we'll
                  let you know the moment the marketplace is live.
                </p>
                <Link to="/auth" className="mt-6 inline-block">
                  <Button className="w-full cursor-pointer">
                    Join the Waitlist
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
                <p className="mt-4 text-xs text-muted-foreground">
                  {tutor.name.split(" ")[0]} sets their own rate — planned
                  from ${tutor.hourlyRate}/hr.
                </p>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </PageShell>
  );
}
