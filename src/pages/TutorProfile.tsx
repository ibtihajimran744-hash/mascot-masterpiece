import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { getTutor } from "@/lib/tutors";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flag,
  Globe,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Star,
} from "lucide-react";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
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
  const { isAuthenticated } = useAuth();
  const requestBooking = useMutation(api.tutors.requestBooking);
  const reportTutor = useMutation(api.tutors.reportTutor);

  const [subject, setSubject] = useState<string>(tutor?.subjects[0] ?? "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [durationMin, setDurationMin] = useState(60);
  const [notes, setNotes] = useState("");
  const [booking, setBooking] = useState(false);
  const [booked, setBooked] = useState(false);

  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]!);
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);

  const priceCents = useMemo(
    () => (tutor ? Math.round((tutor.hourlyRate * durationMin) / 60) * 100 : 0),
    [tutor, durationMin],
  );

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

  const handleBook = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!date || !time) {
      toast.error("Please pick a date and time for your session.");
      return;
    }
    const scheduledAt = new Date(`${date}T${time}`).getTime();
    if (!Number.isFinite(scheduledAt) || scheduledAt < Date.now()) {
      toast.error("Please pick a date and time in the future.");
      return;
    }
    setBooking(true);
    try {
      await requestBooking({
        tutorId: tutor.id,
        subject,
        scheduledAt,
        durationMin,
        notes,
      });
      setBooked(true);
      toast.success(
        `Session request sent to ${tutor.name.split(" ")[0]} — you'll see it in your dashboard.`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "The booking could not be sent.",
      );
    } finally {
      setBooking(false);
    }
  };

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

          {/* Booking card */}
          <motion.aside
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="lg:pt-2"
          >
            <div className="rounded-2xl border border-border/80 bg-card p-7 lg:sticky lg:top-24">
              {booked ? (
                <div className="py-8 text-center">
                  <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#5b7fd4]/10">
                    <CalendarDays className="size-6 text-[#5b7fd4]" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">
                    Request sent
                  </h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
                    Your session request is in. You can manage it under{" "}
                    <Link
                      to="/dashboard"
                      className="font-medium text-foreground underline underline-offset-2"
                    >
                      My learning
                    </Link>
                    .
                  </p>
                </div>
              ) : !isAuthenticated ? (
                <div className="py-8 text-center">
                  <CalendarDays className="mx-auto size-8 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">
                    Book a session
                  </h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
                    Sign in to request a session with {tutor.name.split(" ")[0]}.
                    Payments and scheduling stay inside Zorbi.
                  </p>
                  <Link
                    to={`/auth?returnTo=/tutors/${tutor.id}`}
                    className="mt-6 inline-block"
                  >
                    <Button className="w-full cursor-pointer">
                      Sign in to book
                    </Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleBook} className="space-y-5">
                  <div>
                    <p className="text-sm font-semibold tracking-tight">
                      Book a session
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {tutor.name}
                      </span>{" "}
                      · {tutor.rating.toFixed(1)}★ · {tutor.reviewCount} reviews
                    </p>
                  </div>

                  <div className="flex items-baseline justify-between rounded-xl border border-border/80 bg-muted/50 px-4 py-3">
                    <span className="text-xs text-muted-foreground">
                      Hourly rate (set by {tutor.name.split(" ")[0]})
                    </span>
                    <span className="text-lg font-bold tracking-tight">
                      ${tutor.hourlyRate}/hr
                    </span>
                  </div>

                  <div>
                    <label htmlFor="book-subject" className="mb-2 block text-sm font-medium">
                      Subject
                    </label>
                    <Select value={subject} onValueChange={setSubject}>
                      <SelectTrigger id="book-subject" className="w-full">
                        <SelectValue placeholder="Choose a subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {tutor.subjects.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="book-date" className="mb-2 block text-sm font-medium">
                        Date
                      </label>
                      <Input
                        id="book-date"
                        type="date"
                        required
                        value={date}
                        onChange={(event) => setDate(event.target.value)}
                        className="h-11"
                      />
                    </div>
                    <div>
                      <label htmlFor="book-time" className="mb-2 block text-sm font-medium">
                        Time
                      </label>
                      <Input
                        id="book-time"
                        type="time"
                        required
                        value={time}
                        onChange={(event) => setTime(event.target.value)}
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-medium">Duration</p>
                    <div className="grid grid-cols-4 gap-2">
                      {[30, 60, 90, 120].map((minutes) => (
                        <button
                          key={minutes}
                          type="button"
                          onClick={() => setDurationMin(minutes)}
                          className={`cursor-pointer rounded-lg border px-2 py-2.5 text-xs font-semibold transition-colors ${
                            durationMin === minutes
                              ? "border-foreground bg-foreground text-background"
                              : "border-border/80 bg-background text-muted-foreground hover:border-foreground/30"
                          }`}
                        >
                          {minutes}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="book-notes" className="mb-2 block text-sm font-medium">
                      What do you want to work on? (optional)
                    </label>
                    <Textarea
                      id="book-notes"
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Topics, your level, exam dates…"
                      className="min-h-[90px] resize-y"
                    />
                  </div>

                  <div className="flex items-center justify-between border-t border-border/70 pt-4 text-sm">
                    <span className="text-muted-foreground">
                      Session total
                    </span>
                    <span className="text-base font-bold tracking-tight">
                      ${(priceCents / 100).toFixed(2)}
                    </span>
                  </div>

                  <Button
                    type="submit"
                    className="w-full cursor-pointer"
                    disabled={booking}
                  >
                    {booking ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Requesting…
                      </>
                    ) : (
                      <>
                        Request booking · ${(priceCents / 100).toFixed(2)}
                      </>
                    )}
                  </Button>

                  <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                    <ShieldCheck className="size-3.5" />
                    Paid & scheduled inside Zorbi — no contact details shared.
                  </p>
                </form>
              )}
            </div>
          </motion.aside>
        </div>
      </div>
    </PageShell>
  );
}
