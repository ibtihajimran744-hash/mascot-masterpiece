/**
 * School waitlist status checker — public page.
 * Schools look up their application status by reference ID.
 */

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { School, Search, Clock, CheckCircle2, XCircle, MessageCircle, Beaker } from "lucide-react";
import { Link } from "react-router";
import { SiteHeader } from "@/components/SiteHeader";

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; icon: React.ReactNode; description: string }
> = {
  pending: {
    label: "Pending",
    color: "text-yellow-600 bg-yellow-500/10",
    icon: <Clock className="size-5" />,
    description: "Your application has been received and is waiting to be reviewed.",
  },
  under_review: {
    label: "Under Review",
    color: "text-blue-600 bg-blue-500/10",
    icon: <Search className="size-5" />,
    description: "Our team is reviewing your application. We'll be in touch soon.",
  },
  contacted: {
    label: "Contacted",
    color: "text-purple-600 bg-purple-500/10",
    icon: <MessageCircle className="size-5" />,
    description: "We've reached out to your contact email with next steps.",
  },
  approved: {
    label: "Approved",
    color: "text-emerald-600 bg-emerald-500/10",
    icon: <CheckCircle2 className="size-5" />,
    description: "Congratulations! Your school has been approved for the Zorbi pilot.",
  },
  pilot: {
    label: "Pilot",
    color: "text-emerald-600 bg-emerald-500/10",
    icon: <Beaker className="size-5" />,
    description: "Your school is actively running the Zorbi pilot program.",
  },
  rejected: {
    label: "Not Selected",
    color: "text-red-600 bg-red-500/10",
    icon: <XCircle className="size-5" />,
    description: "Unfortunately, we're unable to proceed with your application at this time.",
  },
};

export default function SchoolWaitlistStatus() {
  const [referenceInput, setReferenceInput] = useState("");
  const [activeRef, setActiveRef] = useState("");

  const statusData = useQuery(
    api.schoolWaitlist.getStatus,
    activeRef ? { referenceId: activeRef } : "skip",
  );

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = referenceInput.trim().toUpperCase();
    if (trimmed.length >= 5) {
      setActiveRef(trimmed);
    }
  };

  const config = statusData ? STATUS_CONFIG[statusData.status] ?? STATUS_CONFIG.pending : null;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-4 py-16">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-primary/10">
            <School className="size-7 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">School Waitlist Status</h1>
          <p className="mt-3 text-muted-foreground">
            Enter your reference ID to check your application status.
          </p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleLookup} className="space-y-4">
              <div>
                <Label htmlFor="referenceId">Reference ID</Label>
                <Input
                  id="referenceId"
                  value={referenceInput}
                  onChange={(e) => setReferenceInput(e.target.value)}
                  placeholder="e.g. ZW-2026-A1B2C"
                  className="mt-1 font-mono"
                />
              </div>
              <Button type="submit" className="w-full" disabled={referenceInput.trim().length < 5}>
                Check Status
              </Button>
            </form>

            {activeRef && statusData === null && (
              <div className="mt-6 rounded-lg border p-4 text-center">
                <p className="text-sm text-muted-foreground">
                  No application found for reference <span className="font-mono font-bold">{activeRef}</span>.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Please check your reference ID and try again.
                </p>
              </div>
            )}

            {activeRef && statusData === undefined && (
              <div className="mt-6 text-center text-sm text-muted-foreground">Loading...</div>
            )}

            {statusData && config && (
              <div className="mt-6 space-y-4">
                <div className={`rounded-lg border p-4 ${config.color}`}>
                  <div className="flex items-center gap-3">
                    {config.icon}
                    <div>
                      <p className="font-semibold">{config.label}</p>
                      <p className="mt-0.5 text-sm opacity-80">{config.description}</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-muted-foreground">School</p>
                      <p className="font-medium">{statusData.schoolName}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Reference ID</p>
                      <p className="font-mono font-medium">{statusData.referenceId}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Submitted</p>
                      <p className="font-medium">
                        {new Date(statusData.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Last Updated</p>
                      <p className="font-medium">
                        {new Date(statusData.updatedAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-6 text-center">
          <Link
            to="/school-apply"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Haven't applied yet? Submit an application →
          </Link>
        </div>
      </main>
    </div>
  );
}
