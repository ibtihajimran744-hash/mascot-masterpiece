import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BadgeDollarSign,
  Copy,
  Link2,
  MousePointerClick,
  School,
  UserPlus,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { formatCommissionRate } from "@/lib/plans";

export interface AffiliateEventView {
  _creationTime: number;
  kind: "click" | "signup" | "conversion";
  refCode: string;
  revenueCents?: number;
  commissionCents?: number;
  status?: "pending" | "paid";
  customerKind?: "student" | "school";
}

export interface AffiliateStatsView {
  clicks: number;
  signups: number;
  convertedStudents: number;
  convertedSchools: number;
  revenueCents: number;
  commissionCents: number;
  pendingCents: number;
  paidCents: number;
}

export interface AffiliateDataView {
  link: string;
  stats: AffiliateStatsView;
  events: AffiliateEventView[];
}

function formatCents(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}

const EVENT_LABEL: Record<AffiliateEventView["kind"], string> = {
  click: "Link click",
  signup: "New signup",
  conversion: "Qualifying purchase",
};

export function AffiliateStats({ data }: { data: AffiliateDataView }) {
  const [copied, setCopied] = useState(false);
  const referralUrl = `${window.location.origin}${data.link}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopied(true);
      toast.success("Referral link copied to clipboard.");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Could not copy the link — please copy it manually.");
    }
  };

  const statCards = [
    {
      icon: MousePointerClick,
      label: "Total clicks",
      value: data.stats.clicks.toLocaleString(),
    },
    {
      icon: UserPlus,
      label: "Signups",
      value: data.stats.signups.toLocaleString(),
    },
    {
      icon: Users,
      label: "Converted users",
      value: data.stats.convertedStudents.toLocaleString(),
    },
    {
      icon: School,
      label: "Converted schools",
      value: data.stats.convertedSchools.toLocaleString(),
    },
    {
      icon: BadgeDollarSign,
      label: "Total revenue generated",
      value: formatCents(data.stats.revenueCents),
    },
    {
      icon: BadgeDollarSign,
      label: "Commission earned",
      value: formatCents(data.stats.commissionCents),
    },
    {
      icon: BadgeDollarSign,
      label: "Pending commission",
      value: formatCents(data.stats.pendingCents),
    },
    {
      icon: BadgeDollarSign,
      label: "Paid commission",
      value: formatCents(data.stats.paidCents),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Referral link */}
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold tracking-tight">
              <Link2 className="size-4 text-[#5b7fd4]" />
              Your unique referral link
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Share it anywhere — Zorbi tracks clicks, signups and commissions
              automatically.
            </p>
          </div>
          <span className="rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-3 py-1 text-[11px] font-semibold text-[#4a6fd6]">
            Earn {formatCommissionRate()} per qualifying purchase
          </span>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <code className="flex-1 truncate rounded-xl border border-border/80 bg-muted/60 px-4 py-3 text-sm text-foreground">
            {referralUrl}
          </code>
          <Button
            type="button"
            variant="outline"
            className="cursor-pointer"
            onClick={copyLink}
          >
            {copied ? (
              <>
                <ArrowRight className="mr-2 size-4 rotate-0" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="mr-2 size-4" />
                Copy link
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-border/80 bg-card p-5"
          >
            <stat.icon className="size-4 text-[#5b7fd4]" />
            <p className="mt-3 text-xl font-bold tracking-tight">{stat.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* History */}
      <div className="overflow-hidden rounded-2xl border border-border/80">
        <div className="border-b border-border/70 bg-card px-6 py-4">
          <h3 className="text-sm font-semibold tracking-tight">
            Referral history
          </h3>
        </div>
        {data.events.length === 0 ? (
          <div className="bg-card px-6 py-12 text-center">
            <p className="text-sm font-medium">No activity yet</p>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Share your referral link to start earning. Clicks are recorded
              the moment someone opens it.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/70 bg-card">
            {data.events.slice(0, 50).map((event) => (
              <li
                key={event._creationTime + event.kind}
                className="flex flex-col gap-2 px-6 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-muted text-[11px] font-semibold text-muted-foreground">
                    {event.kind === "click"
                      ? "↗"
                      : event.kind === "signup"
                        ? "+"
                        : "$"}
                  </span>
                  <div>
                    <p className="font-medium tracking-tight">
                      {EVENT_LABEL[event.kind]}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      ref:{event.refCode} ·{" "}
                      {new Date(event._creationTime).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs sm:justify-end">
                  {event.kind === "conversion" && (
                    <>
                      <span className="rounded-full border border-border/80 px-2.5 py-0.5 font-medium text-muted-foreground">
                        {event.customerKind === "school" ? "School" : "Student"}
                      </span>
                      <span className="font-semibold text-foreground">
                        +{formatCents(event.commissionCents ?? 0)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          event.status === "paid"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-amber-500/10 text-amber-600"
                        }`}
                      >
                        {event.status === "paid" ? "Paid" : "Pending"}
                      </span>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-xs leading-5 text-muted-foreground">
        Commission is earned only on qualifying purchases made through your
        referral link. Pending commissions become payable once payments
        confirm. This is a referral program — not an investment, MLM or
        multi-level scheme.{" "}
        <Link
          to="/pricing"
          className="font-medium text-foreground underline underline-offset-2 hover:opacity-70"
        >
          Learn more
        </Link>
      </p>
    </div>
  );
}
