/**
 * Admin page for managing school waitlist applications.
 * Admin-only — guarded by RequireAdmin in the route and requireAdmin on the backend.
 */

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  ExternalLink,
  Filter,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Search,
  School,
  XCircle,
} from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "under_review", label: "Under Review" },
  { value: "contacted", label: "Contacted" },
  { value: "approved", label: "Approved" },
  { value: "pilot", label: "Pilot" },
  { value: "rejected", label: "Rejected" },
];

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-600",
  under_review: "bg-blue-500/10 text-blue-600",
  contacted: "bg-purple-500/10 text-purple-600",
  approved: "bg-emerald-500/10 text-emerald-600",
  pilot: "bg-emerald-500/10 text-emerald-600",
  rejected: "bg-red-500/10 text-red-600",
};

type Application = {
  _id: string;
  referenceId: string;
  schoolName: string;
  schoolType: string;
  city: string;
  country: string;
  numberOfStudents: number;
  contactName: string;
  contactEmail: string;
  contactRole: string;
  contactPhone?: string;
  helpWith: string;
  message?: string;
  website?: string;
  status: string;
  internalNotes?: string;
  statusHistory: { status: string; changedAt: number; note?: string }[];
  createdAt: number;
  updatedAt: number;
};

export default function AdminSchoolWaitlist() {
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [statusNote, setStatusNote] = useState("");

  const applications = useQuery(api.schoolWaitlist.adminListApplications, {
    status: filterStatus === "all" ? undefined : filterStatus,
    search: searchQuery || undefined,
  });

  const stats = useQuery(api.schoolWaitlist.adminStats);
  const updateStatus = useMutation(api.schoolWaitlist.adminUpdateStatus);

  const handleStatusChange = async (
    appId: string,
    newStatus: "pending" | "under_review" | "contacted" | "approved" | "pilot" | "rejected",
  ) => {
    try {
      await updateStatus({
        applicationId: appId as any,
        status: newStatus,
        note: statusNote || undefined,
      });
      toast.success(`Status updated to ${newStatus.replace("_", " ")}`);
      setStatusNote("");
      setSelectedApp(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <div className="border-b bg-muted/30">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4">
          <Link to="/admin">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-1 size-4" />
              Admin
            </Button>
          </Link>
          <h1 className="text-lg font-semibold">School Waitlist Management</h1>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card className="py-4">
              <CardContent className="flex items-center gap-3 px-4">
                <School className="size-5 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-xs text-muted-foreground">Total Applications</p>
                </div>
              </CardContent>
            </Card>
            <Card className="py-4">
              <CardContent className="flex items-center gap-3 px-4">
                <Clock className="size-5 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.pending}</p>
                  <p className="text-xs text-muted-foreground">Pending Review</p>
                </div>
              </CardContent>
            </Card>
            <Card className="py-4">
              <CardContent className="flex items-center gap-3 px-4">
                <CheckCircle className="size-5 text-emerald-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.approved + stats.pilot}</p>
                  <p className="text-xs text-muted-foreground">Approved / Pilot</p>
                </div>
              </CardContent>
            </Card>
            <Card className="py-4">
              <CardContent className="flex items-center gap-3 px-4">
                <School className="size-5 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{stats.totalStudents.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Total Students Reach</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by school, email, contact name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {STATUS_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                variant={filterStatus === opt.value ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterStatus(opt.value)}
                className="whitespace-nowrap"
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Applications Table */}
        {applications === undefined ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : applications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No applications found matching your filters.
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">School</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Contact</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Students</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app) => (
                    <tr key={app._id} className="border-b last:border-b-0 hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-medium">{app.schoolName}</p>
                        <p className="text-xs text-muted-foreground">
                          {app.city}, {app.country}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p>{app.contactName}</p>
                        <p className="text-xs text-muted-foreground">{app.contactEmail}</p>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {app.numberOfStudents.toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_COLORS[app.status] ?? "bg-muted text-muted-foreground"}`}
                        >
                          {app.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                        {new Date(app.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedApp(app);
                            setStatusNote("");
                          }}
                        >
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Review Dialog */}
      {selectedApp && (
        <Dialog open onOpenChange={() => setSelectedApp(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedApp.schoolName}</DialogTitle>
              <DialogDescription>
                Reference: {selectedApp.referenceId} · Applied{" "}
                {new Date(selectedApp.createdAt).toLocaleDateString()}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Info Grid */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">School Type</p>
                  <p className="font-medium">{selectedApp.schoolType}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Students</p>
                  <p className="font-medium">{selectedApp.numberOfStudents.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Location</p>
                  <p className="font-medium">
                    {selectedApp.city}, {selectedApp.country}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Contact</p>
                  <p className="font-medium">
                    {selectedApp.contactName} ({selectedApp.contactRole})
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Email</p>
                  <p className="font-medium">{selectedApp.contactEmail}</p>
                </div>
                {selectedApp.contactPhone && (
                  <div>
                    <p className="text-muted-foreground">Phone</p>
                    <p className="font-medium">{selectedApp.contactPhone}</p>
                  </div>
                )}
                {selectedApp.website && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Website</p>
                    <a
                      href={selectedApp.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                    >
                      {selectedApp.website}
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                )}
              </div>

              <div>
                <p className="text-sm text-muted-foreground">What they want Zorbi for</p>
                <p className="mt-1 text-sm">{selectedApp.helpWith}</p>
              </div>

              {selectedApp.message && (
                <div>
                  <p className="text-sm text-muted-foreground">Message</p>
                  <p className="mt-1 text-sm whitespace-pre-wrap">{selectedApp.message}</p>
                </div>
              )}

              {selectedApp.internalNotes && (
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground font-medium">Internal Notes</p>
                  <p className="mt-1 text-sm">{selectedApp.internalNotes}</p>
                </div>
              )}

              {/* Status History */}
              {selectedApp.statusHistory.length > 1 && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Status History</p>
                  <div className="mt-2 space-y-2">
                    {selectedApp.statusHistory.map((entry, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <span className="shrink-0 text-muted-foreground tabular-nums">
                          {new Date(entry.changedAt).toLocaleDateString()}
                        </span>
                        <span className="font-medium capitalize">
                          {entry.status.replace("_", " ")}
                        </span>
                        {entry.note && (
                          <span className="text-muted-foreground">— {entry.note}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Note Input */}
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  Add a note (optional)
                </p>
                <Textarea
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Internal note about this application..."
                  rows={2}
                />
              </div>

              {/* Status Change Buttons */}
              <div className="flex flex-wrap gap-2">
                {selectedApp.status !== "under_review" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatusChange(selectedApp._id, "under_review")}
                  >
                    Mark Under Review
                  </Button>
                )}
                {selectedApp.status !== "contacted" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatusChange(selectedApp._id, "contacted")}
                  >
                    Mark Contacted
                  </Button>
                )}
                {selectedApp.status !== "approved" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-emerald-500 text-emerald-600 hover:bg-emerald-500/10"
                    onClick={() => handleStatusChange(selectedApp._id, "approved")}
                  >
                    Approve
                  </Button>
                )}
                {selectedApp.status !== "pilot" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-emerald-600 text-emerald-600 hover:bg-emerald-500/10"
                    onClick={() => handleStatusChange(selectedApp._id, "pilot")}
                  >
                    Start Pilot
                  </Button>
                )}
                {selectedApp.status !== "rejected" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-red-500 text-red-600 hover:bg-red-500/10"
                    onClick={() => handleStatusChange(selectedApp._id, "rejected")}
                  >
                    Reject
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
