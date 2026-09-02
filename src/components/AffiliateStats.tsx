import { Button } from "@/components/ui/button";
import {
  BadgeDollarSign,
  Check,
  Clock3,
  Copy,
  Link2,
  MousePointerClick,
  School,
  UserPlus,
  Users,
  type LucideIcon,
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

/*
 * Backend amounts must be stored in minor PKR units:
 * PKR 5,000 = 500,000 paisa.
 *
 * The existing field names remain "Cents" so this component
 * remains compatible with the current backend response.
 */
function formatPKR(amountMinor: number | undefined): string {
  const safeAmount = Math.max(0, Number(amountMinor ?? 0));
  const rupees = safeAmount / 100;

  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    currencyDisplay: "code",
    maximumFractionDigits: 0,
  }).format(rupees);
}

function buildReferralUrl(link: string): string {
  if (/^https?:\/\//i.test(link)) {
    return link;
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://zorbi.site";

  const normalizedPath = link.startsWith("/") ? link : `/${link}`;

  try {
    return new URL(normalizedPath, origin).toString();
  } catch {
    return `${origin}${normalizedPath}`;
  }
}

const EVENT_META: Record<
  AffiliateEventView["kind"],
  { label: string; icon: LucideIcon }
> = {
  click: {
    label: "Referral link click",
    icon: MousePointerClick,
  },
  signup: {
    label: "New signup",
    icon: UserPlus,
  },
  conversion: {
    label: "Qualifying purchase",
    icon: BadgeDollarSign,
  },
};

export function AffiliateStats({
  data,
}: {
  data: AffiliateDataView;
}) {
  const [copied, setCopied] = useState(false);

  const referralUrl = buildReferralUrl(data.link);
  const commissionRate = formatCommissionRate();

  const copyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(referralUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = referralUrl;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }

      setCopied(true);
      toast.success("Referral link copied.");

      window.setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      toast.error("Could not copy the link. Please copy it manually.");
    }
  };

  const statCards: Array<{
    icon: LucideIcon;
    label: string;
    value: string;
  }> = [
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
      label: "Converted students",
      value: data.stats.convertedStudents.toLocaleString(),
    },
    {
      icon: School,
      label: "Converted schools",
      value: data.stats.convertedSchools.toLocaleString(),
    },
    {
      icon: BadgeDollarSign,
      label: "Revenue generated",
      value: formatPKR(data.stats.revenueCents),
    },
    {
      icon: BadgeDollarSign,
      label: "Commission earned",
      value: formatPKR(data.stats.commissionCents),
    },
    {
      icon: Clock3,
      label: "Pending commission",
      value: formatPKR(data.stats.pendingCents),
    },
    {
      icon: Check,
      label: "Paid commission",
      value: formatPKR(data.stats.paidCents),
    },
  ];

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-border/80 bg-card p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold tracking-tight">
              <Link2 className="size-4 text-[#5b7fd4]" />
              Your referral link
            </p>

            <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
              Share this link with students, parents, teachers, and school
              decision-makers. Zorbi records referrals and qualifying
              conversions automatically.
            </p>
          </div>

          <span className="w-fit rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-3 py-1.5 text-xs font-semibold text-[#4a6fd6]">
            {commissionRate} on qualifying purchases
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <code className="min-w-0 flex-1 truncate rounded-xl border border-border/80 bg-muted/60 px-4 py-3 text-sm text-foreground">
            {referralUrl}
          </code>

          <Button
            type="button"
            variant="outline"
            className="cursor-pointer shrink-0"
            onClick={copyLink}
            aria-label={copied ? "Referral link copied" : "Copy referral link"}
          >
            {copied ? (
              <>
                <Check className="mr-2 size-4" />
                Copied
              </>
            ) : (
              <>
                <Copy className="mr-2 size-4" />
                Copy link
              </>
            )}
          </Button>
        </div>
      </section>

      <section
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        aria-label="Affiliate statistics"
      >
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-border/80 bg-card p-5"
            >
              <Icon className="size-4 text-[#5b7fd4]" />
              <p className="mt-3 text-xl font-bold tracking-tight">
                {stat.value}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {stat.label}
              </p>
            </div>
          );
        })}
      </section>

      <section className="overflow-hidden rounded-2xl border border-border/80">
        <div className="border-b border-border/70 bg-card px-6 py-4">
          <h2 className="text-sm font-semibold tracking-tight">
            Referral history
          </h2>
        </div>

        {data.events.length === 0 ? (
          <div className="bg-card px-6 py-14 text-center">
            <Link2 className="mx-auto size-5 text-muted-foreground" />

            <p className="mt-4 text-sm font-medium">No referral activity yet</p>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Share your referral link with someone who can introduce Zorbi to
              a school or join as a student.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/70 bg-card">
            {data.events.slice(0, 50).map((event) => {
              const eventMeta = EVENT_META[event.kind];
              const EventIcon = eventMeta.icon;
              const eventDate = new Date(event._creationTime);

              const dateLabel = Number.isNaN(eventDate.getTime())
                ? "Recently"
                : eventDate.toLocaleDateString("en-PK", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });

              return (
                <li
                  key={`${event._creationTime}-${event.kind}-${event.refCode}`}
                  className="flex flex-col gap-3 px-6 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-muted text-muted-foreground">
                      <EventIcon className="size-4" />
                    </span>

                    <div className="min-w-0">
                      <p className="truncate font-medium tracking-tight">
                        {eventMeta.label}
                      </p>

                      <p className="truncate text-xs text-muted-foreground">
                        Ref: {event.refCode} · {dateLabel}
                      </p>
                    </div>
                  </div>

                  {event.kind === "conversion" && (
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:justify-end">
                      <span className="rounded-full border border-border/80 px-2.5 py-1 font-medium text-muted-foreground">
                        {event.customerKind === "school"
                          ? "School"
                          : "Student"}
                      </span>

                      <span className="font-semibold text-foreground">
                        +{formatPKR(event.commissionCents)}
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-1 font-semibold ${
                          event.status === "paid"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-amber-500/10 text-amber-600"
                        }`}
                      >
                        {event.status === "paid" ? "Paid" : "Pending"}
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="text-xs leading-5 text-muted-foreground">
        Commissions are paid only for verified qualifying purchases attributed
        to your referral link. Earnings are not guaranteed, and this program
        is not an investment, MLM, or multi-level scheme.{" "}
        <Link
          to="/pricing"
          className="font-medium text-foreground underline underline-offset-2 hover:opacity-70"
        >
          View pricing
        </Link>
      </p>
    </div>
  );
}