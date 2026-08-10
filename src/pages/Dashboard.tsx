import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  LogOut,
  Megaphone,
  Target,
  UserRound,
} from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BlobLogo } from "@/components/mascot/BlobLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { questLabel } from "@/lib/onboarding";
import type { Doc } from "@/convex/_generated/dataModel";

const statusLabel: Record<Doc<"purchases">["status"], string> = {
  demo: "Demo order",
  pending: "Pending",
  paid: "Confirmed",
};

const bookingStatusLabel: Record<Doc<"tutorBookings">["status"], string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

const bookingStatusClass: Record<Doc<"tutorBookings">["status"], string> = {
  requested: "bg-amber-500/10 text-amber-600",
  confirmed: "bg-[#5b7fd4]/10 text-[#4a6fd6]",
  completed: "bg-emerald-500/10 text-emerald-600",
  cancelled: "bg-muted text-muted-foreground",
};

function formatAmount(amount: number, currency: string): string {
  const value = (amount / 100).toLocaleString("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: amount % 100 === 0 ? 0 : 2,
  });
  return value;
}

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const purchases = useQuery(api.purchases.listMyPurchases);
  const bookings = useQuery(api.tutors.listMyBookings);
  const cancelBooking = useMutation(api.tutors.cancelBooking);

  useEffect(() => {
    if (searchParams.get("purchase") === "success") {
      toast.success("Order placed — welcome to your learning library.");
      searchParams.delete("purchase");
      navigate("/dashboard", { replace: true });
    }
  }, [searchParams, navigate]);

  // Onboarding gate — students who haven't completed onboarding are sent
  // to the wizard. A returning user who already completed it never sees
  // the wizard again (onboarding.ts guards XP to a single award).
  if (user && !user.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const handleCancel = async (bookingId: string) => {
    try {
      await cancelBooking({ bookingId: bookingId as Doc<"tutorBookings">["_id"] });
      toast.success("Booking cancelled.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "The booking could not be cancelled.",
      );
    }
  };

  const quickLinks = [
    { icon: UserRound, label: "Find a human tutor", to: "/tutors" },
    { icon: GraduationCap, label: "Tutor workspace", to: "/tutors/workspace" },
    { icon: Megaphone, label: "Affiliate dashboard", to: "/affiliate/dashboard" },
    { icon: BookOpen, label: "Browse the catalog", to: "/catalog" },
  ];

  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow">Dashboard</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">
              My learning
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Welcome back{user?.name ? `, ${user.name}` : ""}. Everything
              you've enrolled in — and your tutoring sessions — in one place.
            </p>
          </div>
          {user?.initialQuest && (
            <div className="flex items-center gap-3 rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/5 px-5 py-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#5b7fd4]/30 bg-background">
                <Target className="size-4 text-[#4a6fd6]" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#4a6fd6]">
                  Active quest
                </p>
                <p className="text-sm font-semibold tracking-tight">
                  {questLabel(user.initialQuest)}
                </p>
              </div>
              <span className="ml-1 rounded-full border border-border/80 bg-background px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                Level {user.level ?? 1} · {user.xp ?? 0} XP
              </span>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            className="cursor-pointer gap-2 self-start"
            onClick={handleSignOut}
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </header>

        {/* Quick links */}
        <div className="flex flex-wrap gap-3">
          {quickLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              <link.icon className="size-4 text-[#5b7fd4]" />
              {link.label}
            </Link>
          ))}
        </div>

        {/* Purchases */}
        <section>
          <h2 className="text-lg font-semibold tracking-tight">
            Enrolled courses & memberships
          </h2>
          {purchases === undefined || purchases === null ? (
            <div className="flex min-h-[24vh] items-center justify-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : purchases.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
              className="mt-4 flex min-h-[28vh] flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-14 text-center"
            >
              <BlobLogo className="size-14" />
              <h3 className="mt-6 text-xl font-semibold tracking-tight">
                Your library is empty
              </h3>
              <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
                Browse the catalog and enroll in your first program — or plan
                for the Zorbi Student subscription at $5/month when we launch.
              </p>
              <Link to="/catalog" className="mt-8">
                <Button className="cursor-pointer">
                  Browse the catalog
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
            </motion.div>
          ) : (
            <div className="mt-4 overflow-hidden rounded-2xl border border-border/80">
              <ul className="divide-y divide-border/70">
                {purchases.map((purchase) => (
                  <li
                    key={purchase._id}
                    className="flex flex-col gap-4 bg-card p-6 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-5">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted">
                        <BookOpen className="size-5 text-muted-foreground" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-base font-semibold tracking-tight">
                            {purchase.productName}
                          </span>
                          <span className="rounded-full border border-border/80 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {statusLabel[purchase.status]}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          {purchase.status === "demo"
                            ? "Placed in demo mode while payments are being connected"
                            : new Date(purchase._creationTime).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                },
                              )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-6 sm:justify-end">
                      <span className="text-base font-semibold tracking-tight">
                        {formatAmount(purchase.amount, purchase.currency)}
                      </span>
                      <Link to={`/catalog/${purchase.productSlug}`}>
                        <Button variant="outline" size="sm" className="cursor-pointer">
                          View
                        </Button>
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Tutoring sessions */}
        <section>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold tracking-tight">
              Tutoring sessions
            </h2>
            <Link
              to="/tutors"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Find a tutor
              <ArrowRight className="size-4" />
            </Link>
          </div>
          {bookings === undefined || bookings === null ? (
            <div className="mt-4 flex min-h-[20vh] items-center justify-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="mt-4 flex min-h-[24vh] flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-14 text-center">
              <CalendarDays className="size-8 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold tracking-tight">
                No tutoring sessions yet
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                Human tutoring is coming to Zorbi. When the marketplace
                launches, you'll be able to book one-on-one sessions with
                verified tutors — AI is instant, but sometimes a person is
                better.
              </p>
              <Link to="/tutors" className="mt-6">
                <Button className="cursor-pointer">
                  Find a Tutor
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="mt-4 overflow-hidden rounded-2xl border border-border/80">
              <ul className="divide-y divide-border/70">
                {bookings.map((booking) => (
                  <li
                    key={booking._id}
                    className="flex flex-col gap-4 bg-card p-6 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-5">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted">
                        <UserRound className="size-5 text-muted-foreground" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-base font-semibold tracking-tight">
                            {booking.tutorName}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${bookingStatusClass[booking.status]}`}
                          >
                            {bookingStatusLabel[booking.status]}
                          </span>
                          {booking.paid && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                              <CheckCircle2 className="size-3" />
                              Paid
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          {booking.subject} · {booking.durationMin} min ·{" "}
                          {new Date(booking.scheduledAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-6 sm:justify-end">
                      <span className="text-base font-semibold tracking-tight">
                        {formatAmount(booking.priceCents, "usd")}
                      </span>
                      {booking.status === "confirmed" && !booking.paid && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                          <Clock className="size-3" />
                          Payment at launch
                        </span>
                      )}
                      {(booking.status === "requested" ||
                        booking.status === "confirmed") && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="cursor-pointer"
                          onClick={() => handleCancel(booking._id)}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
