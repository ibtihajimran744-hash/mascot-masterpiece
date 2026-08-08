import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  GraduationCap,
  Hourglass,
  Link2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TUTORS, getTutor } from "@/lib/tutors";
import { fadeUp, staggerContainer } from "@/lib/motion";
import type { Doc } from "@/convex/_generated/dataModel";

type Booking = Doc<"tutorBookings">;

const statusLabel: Record<Booking["status"], string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

const statusClass: Record<Booking["status"], string> = {
  requested: "bg-amber-500/10 text-amber-600",
  confirmed: "bg-[#5b7fd4]/10 text-[#4a6fd6]",
  completed: "bg-emerald-500/10 text-emerald-600",
  cancelled: "bg-muted text-muted-foreground",
};

function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}

export default function TutorWorkspace() {
  const workspace = useQuery(api.tutors.myTutorWorkspace);
  const linkTutorProfile = useMutation(api.tutors.linkTutorProfile);
  const confirmBooking = useMutation(api.tutors.confirmBooking);
  const declineBooking = useMutation(api.tutors.declineBooking);
  const completeBooking = useMutation(api.tutors.completeBooking);

  const [linkTarget, setLinkTarget] = useState<string>("");
  const [linking, setLinking] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const application = workspace?.application ?? null;
  const bookings = workspace?.bookings ?? [];

  const sorted = useMemo(() => {
    return [...bookings].sort((a, b) => {
      const rank = (b: Booking) =>
        b.status === "requested" || b.status === "confirmed" ? 0 : 1;
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      return a.scheduledAt - b.scheduledAt;
    });
  }, [bookings]);

  const stats = useMemo(() => {
    return {
      requested: bookings.filter((b) => b.status === "requested").length,
      upcoming: bookings.filter(
        (b) => b.status === "confirmed" && b.scheduledAt >= Date.now(),
      ).length,
      completed: bookings.filter((b) => b.status === "completed").length,
      earned: bookings
        .filter((b) => b.status === "completed")
        .reduce((sum, b) => sum + b.priceCents, 0),
    };
  }, [bookings]);

  const linkedTutor = application?.tutorId
    ? getTutor(application.tutorId)
    : undefined;

  const handleLink = async () => {
    if (!linkTarget) {
      toast.error("Please pick a marketplace profile to link.");
      return;
    }
    setLinking(true);
    try {
      await linkTutorProfile({ tutorId: linkTarget });
      toast.success("Profile linked — your workspace is ready.");
      setLinkTarget("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "The profile could not be linked.",
      );
    } finally {
      setLinking(false);
    }
  };

  const handleAction = async (
    action: "confirm" | "decline" | "complete",
    bookingId: Booking["_id"],
  ) => {
    setBusy(`${action}:${bookingId}`);
    try {
      if (action === "confirm") await confirmBooking({ bookingId });
      if (action === "decline") await declineBooking({ bookingId });
      if (action === "complete") await completeBooking({ bookingId });
      toast.success(
        action === "confirm"
          ? "Session confirmed — the student can now pay."
          : action === "decline"
            ? "Session declined."
            : "Session marked as completed.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Something went wrong — try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <PageShell>
      <PageHero
        eyebrow="Tutor workspace"
        title="Your sessions, your schedule, your earnings."
        description="Review booking requests, confirm sessions, and track what you've earned — all in one place. Students pay through Zorbi, so you never handle money directly."
      />

      {/* Application status */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
          {workspace === undefined ? (
            <div className="flex min-h-[24vh] items-center justify-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : !application ? (
            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-dashed border-border bg-background px-8 py-16 text-center"
            >
              <GraduationCap className="size-9 text-muted-foreground" />
              <h2 className="mt-5 text-xl font-semibold tracking-tight">
                You haven't applied yet
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
                Apply to become a tutor — tell us what you teach, set your own
                rate, and we'll review your application. Once you're in, this
                workspace is where you manage sessions.
              </p>
              <Link to="/tutors#become-tutor" className="mt-8">
                <Button className="cursor-pointer">
                  Apply to be a tutor
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
            </motion.div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
              {/* Application card */}
              <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className="rounded-2xl border border-border/80 bg-background p-7"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="eyebrow">Application</p>
                    <h2 className="mt-2 text-lg font-semibold tracking-tight">
                      {application.name}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                      application.status === "pending"
                        ? "bg-amber-500/10 text-amber-600"
                        : application.status === "approved"
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {application.status === "pending" ? (
                      <Hourglass className="size-3" />
                    ) : application.status === "approved" ? (
                      <BadgeCheck className="size-3" />
                    ) : (
                      <XCircle className="size-3" />
                    )}
                    {application.status === "pending"
                      ? "Under review"
                      : application.status === "approved"
                        ? "Approved"
                        : "Not approved"}
                  </span>
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {application.subjects.map((s) => (
                    <span
                      key={s}
                      className="rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div className="rounded-xl border border-border/80 bg-muted/40 p-4">
                    <dt className="text-xs text-muted-foreground">Your rate</dt>
                    <dd className="mt-1 text-lg font-bold tracking-tight">
                      {formatMoney(application.desiredRateCents)}
                      <span className="text-xs font-medium text-muted-foreground">
                        /hr
                      </span>
                    </dd>
                  </div>
                  <div className="rounded-xl border border-border/80 bg-muted/40 p-4">
                    <dt className="text-xs text-muted-foreground">Linked profile</dt>
                    <dd className="mt-1 text-sm font-semibold tracking-tight">
                      {linkedTutor ? linkedTutor.name : "Not linked yet"}
                    </dd>
                  </div>
                </dl>
                {application.bio && (
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {application.bio}
                  </p>
                )}
                {application.status === "pending" && (
                  <p className="mt-5 flex items-start gap-2.5 rounded-xl border border-border/80 bg-muted/40 p-4 text-xs leading-5 text-muted-foreground">
                    <Clock className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
                    Your application is with our review team. You'll be able to
                    manage sessions once it's approved.
                  </p>
                )}
                {application.status === "rejected" && (
                  <p className="mt-5 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-xs leading-5 text-destructive">
                    <XCircle className="mt-0.5 size-4 shrink-0" />
                    Thanks for applying — your application wasn't approved this
                    time. You're welcome to re-apply with more detail.
                  </p>
                )}
              </motion.div>

              {/* Demo profile linking */}
              <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className="rounded-2xl border border-border/80 bg-background p-7"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
                    <Link2 className="size-4 text-[#5b7fd4]" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold tracking-tight">
                      {linkedTutor ? "Manage your public profile" : "Link your marketplace profile"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {linkedTutor
                        ? `${linkedTutor.name} · ${formatMoney(linkedTutor.hourlyRate * 100)}/hr · ${linkedTutor.subjects.join(", ")}`
                        : "Choose the public profile your students book."}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="link-profile"
                    className="mb-2 block text-sm font-medium"
                  >
                    Marketplace profile
                  </label>
                  <Select value={linkTarget} onValueChange={setLinkTarget}>
                    <SelectTrigger id="link-profile" className="w-full">
                      <SelectValue
                        placeholder={
                          linkedTutor
                            ? "Switch profile…"
                            : "Pick a tutor profile"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {TUTORS.map((tutor) => (
                        <SelectItem key={tutor.id} value={tutor.id}>
                          {tutor.name} · {formatMoney(tutor.hourlyRate * 100)}/hr
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  className="mt-4 w-full cursor-pointer"
                  onClick={handleLink}
                  disabled={linking || !linkTarget}
                >
                  {linking ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Linking…
                    </>
                  ) : linkedTutor ? (
                    "Switch profile"
                  ) : (
                    "Link profile"
                  )}
                </Button>

                <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                  <Sparkles className="mt-0.5 size-3.5 shrink-0 text-[#5b7fd4]" />
                  In production the Zorbi team links your public profile when
                  your application is approved. This demo lets you link one
                  right away so you can try the full flow.
                </p>
              </motion.div>
            </div>
          )}
        </div>
      </section>

      {/* Sessions */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        {!application ? null : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
          >
            <motion.div variants={fadeUp}>
              <SectionHeading
                eyebrow="Sessions"
                title="Booking requests and upcoming sessions."
                description={
                  linkedTutor
                    ? `Every booking against your ${linkedTutor.name.split(" ")[0]} profile, newest first.`
                    : "Link a marketplace profile above to start receiving session requests."
                }
              />
            </motion.div>

            {/* Stats */}
            <motion.div
              variants={fadeUp}
              className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4"
            >
              {[
                { label: "Awaiting your reply", value: stats.requested },
                { label: "Upcoming sessions", value: stats.upcoming },
                { label: "Completed", value: stats.completed },
                { label: "Earned", value: formatMoney(stats.earned) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-border/80 bg-card p-5"
                >
                  <p className="text-2xl font-bold tracking-tight">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {stat.label}
                  </p>
                </div>
              ))}
            </motion.div>

            {/* Booking list */}
            <motion.div variants={fadeUp} className="mt-8">
              {sorted.length === 0 ? (
                <div className="flex min-h-[24vh] flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-14 text-center">
                  <Wallet className="size-8 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">
                    No sessions yet
                  </h3>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                    When students request a session with your profile, it'll
                    appear here — confirm it and they can pay through Zorbi.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-border/80">
                  <ul className="divide-y divide-border/70">
                    {sorted.map((booking) => {
                      const busyKey = `${booking._id}`;
                      return (
                        <li
                          key={booking._id}
                          className="flex flex-col gap-4 bg-card p-6 lg:flex-row lg:items-center lg:justify-between"
                        >
                          <div className="flex items-start gap-5">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted">
                              <Star className="size-5 text-[#5b7fd4]" />
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="text-base font-semibold tracking-tight">
                                  {booking.subject}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusClass[booking.status]}`}
                                >
                                  {statusLabel[booking.status]}
                                </span>
                                {booking.paid && (
                                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                                    Paid
                                  </span>
                                )}
                              </div>
                              <p className="mt-1.5 text-xs text-muted-foreground">
                                {booking.durationMin} min ·{" "}
                                {new Date(booking.scheduledAt).toLocaleString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                    hour: "numeric",
                                    minute: "2-digit",
                                  },
                                )}
                              </p>
                              {booking.notes && (
                                <p className="mt-1.5 max-w-md text-xs leading-5 text-muted-foreground">
                                  “{booking.notes}”
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-5 lg:justify-end">
                            <span className="text-base font-semibold tracking-tight">
                              {formatMoney(booking.priceCents)}
                            </span>
                            {booking.status === "requested" && (
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="cursor-pointer"
                                  disabled={busy !== null}
                                  onClick={() =>
                                    handleAction("decline", booking._id)
                                  }
                                >
                                  {busy === `decline:${busyKey}` ? (
                                    <Loader2 className="size-4 animate-spin" />
                                  ) : (
                                    "Decline"
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  className="cursor-pointer"
                                  disabled={busy !== null}
                                  onClick={() =>
                                    handleAction("confirm", booking._id)
                                  }
                                >
                                  {busy === `confirm:${busyKey}` ? (
                                    <Loader2 className="size-4 animate-spin" />
                                  ) : (
                                    <>
                                      <CheckCircle2 className="mr-1.5 size-4" />
                                      Confirm
                                    </>
                                  )}
                                </Button>
                              </div>
                            )}
                            {booking.status === "confirmed" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="cursor-pointer"
                                disabled={busy !== null}
                                onClick={() => handleAction("complete", booking._id)}
                              >
                                {busy === `complete:${busyKey}` ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  "Mark complete"
                                )}
                              </Button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </motion.div>

            <motion.p
              variants={fadeUp}
              className="mt-8 flex items-start gap-2.5 text-xs leading-5 text-muted-foreground"
            >
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#5b7fd4]" />
              Sessions are confirmed here, paid by the student inside Zorbi, and
              marked complete when the session is done. Tutors never see or
              handle student payment details.
            </motion.p>
          </motion.div>
        )}
      </section>
    </PageShell>
  );
}
