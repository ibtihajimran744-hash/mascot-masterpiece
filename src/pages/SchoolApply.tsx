/**
 * School waitlist application form — public page.
 * Schools submit their info to join the Zorbi pilot program.
 */

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { School, CheckCircle2 } from "lucide-react";
import { Link } from "react-router";
import { SiteHeader } from "@/components/SiteHeader";

const SCHOOL_TYPES = [
  "Private",
  "Public",
  "Charter",
  "International",
  "Religious",
  "Montessori",
  "Other",
];

const HELP_OPTIONS = [
  "Student engagement & motivation",
  "Academic tracking & analytics",
  "Teacher productivity tools",
  "Quiz & assessment management",
  "School-wide competition system",
  "Parent communication",
  "Other",
];

export default function SchoolApply() {
  const apply = useMutation(api.schoolWaitlist.apply);
  const [submitted, setSubmitted] = useState(false);
  const [referenceId, setReferenceId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    schoolName: "",
    schoolType: "Private",
    city: "",
    country: "",
    website: "",
    numberOfStudents: "",
    contactName: "",
    contactRole: "Principal",
    contactEmail: "",
    contactPhone: "",
    helpWith: "Student engagement & motivation",
    message: "",
  });

  const update = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!form.schoolName.trim()) return setError("Please enter your school name.");
    if (!form.city.trim()) return setError("Please enter the city.");
    if (!form.country.trim()) return setError("Please enter the country.");
    if (!form.numberOfStudents || parseInt(form.numberOfStudents) < 1) {
      return setError("Please enter the number of students.");
    }
    if (!form.contactName.trim()) return setError("Please enter the contact person's name.");
    if (!form.contactEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) {
      return setError("Please enter a valid email address.");
    }

    setLoading(true);
    try {
      const result = await apply({
        schoolName: form.schoolName,
        schoolType: form.schoolType,
        city: form.city,
        country: form.country,
        website: form.website || undefined,
        numberOfStudents: parseInt(form.numberOfStudents),
        contactName: form.contactName,
        contactRole: form.contactRole,
        contactEmail: form.contactEmail,
        contactPhone: form.contactPhone || undefined,
        helpWith: form.helpWith,
        message: form.message || undefined,
      });

      if (result.status === "already_applied") {
        setReferenceId(result.referenceId);
        setSubmitted(true);
        return;
      }

      setReferenceId(result.referenceId);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main className="mx-auto max-w-xl px-4 py-24 text-center">
          <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-emerald-500/10">
            <CheckCircle2 className="size-8 text-emerald-500" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">You're on the Zorbi School Waitlist</h1>
          <p className="mt-3 text-muted-foreground">
            Your application has been received. We'll review it and get back to you.
          </p>
          <div className="mt-6 rounded-lg border bg-muted/30 p-4">
            <p className="text-xs text-muted-foreground">Your reference ID</p>
            <p className="mt-1 font-mono text-lg font-bold tracking-wider">{referenceId}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Save this ID to check your application status.
            </p>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link to="/school-waitlist/status">
              <Button variant="outline" className="w-full sm:w-auto">
                Check Application Status
              </Button>
            </Link>
            <Link to="/">
              <Button className="w-full sm:w-auto">Back to Home</Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-primary/10">
            <School className="size-7 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Bring Zorbi to Your School</h1>
          <p className="mt-3 text-muted-foreground">
            Apply to join the Zorbi pilot program. We'll review your application and reach out
            with next steps.
          </p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* School Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  School Information
                </h3>
                <div>
                  <Label htmlFor="schoolName">School / Institute Name *</Label>
                  <Input
                    id="schoolName"
                    value={form.schoolName}
                    onChange={(e) => update("schoolName", e.target.value)}
                    placeholder="e.g. Beacon Academy"
                    className="mt-1"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="schoolType">School Type *</Label>
                    <select
                      id="schoolType"
                      value={form.schoolType}
                      onChange={(e) => update("schoolType", e.target.value)}
                      className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {SCHOOL_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="numberOfStudents">Number of Students *</Label>
                    <Input
                      id="numberOfStudents"
                      type="number"
                      min="1"
                      value={form.numberOfStudents}
                      onChange={(e) => update("numberOfStudents", e.target.value)}
                      placeholder="e.g. 500"
                      className="mt-1"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={form.city}
                      onChange={(e) => update("city", e.target.value)}
                      placeholder="e.g. Lahore"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="country">Country *</Label>
                    <Input
                      id="country"
                      value={form.country}
                      onChange={(e) => update("country", e.target.value)}
                      placeholder="e.g. Pakistan"
                      className="mt-1"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="website">Website (optional)</Label>
                  <Input
                    id="website"
                    type="url"
                    value={form.website}
                    onChange={(e) => update("website", e.target.value)}
                    placeholder="https://..."
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Contact Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Contact Person
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="contactName">Full Name *</Label>
                    <Input
                      id="contactName"
                      value={form.contactName}
                      onChange={(e) => update("contactName", e.target.value)}
                      placeholder="e.g. Ahmed Khan"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="contactRole">Role *</Label>
                    <select
                      id="contactRole"
                      value={form.contactRole}
                      onChange={(e) => update("contactRole", e.target.value)}
                      className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Principal">Principal</option>
                      <option value="Vice Principal">Vice Principal</option>
                      <option value="IT Director">IT Director</option>
                      <option value="Head of Department">Head of Department</option>
                      <option value="Teacher">Teacher</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="contactEmail">Official Email *</Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      value={form.contactEmail}
                      onChange={(e) => update("contactEmail", e.target.value)}
                      placeholder="name@school.edu"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="contactPhone">Phone (optional)</Label>
                    <Input
                      id="contactPhone"
                      type="tel"
                      value={form.contactPhone}
                      onChange={(e) => update("contactPhone", e.target.value)}
                      placeholder="+92 300 1234567"
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* What they need */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  How Can Zorbi Help?
                </h3>
                <div>
                  <Label htmlFor="helpWith">Primary Interest *</Label>
                  <select
                    id="helpWith"
                    value={form.helpWith}
                    onChange={(e) => update("helpWith", e.target.value)}
                    className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {HELP_OPTIONS.map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="message">Additional Message (optional)</Label>
                  <Textarea
                    id="message"
                    value={form.message}
                    onChange={(e) => update("message", e.target.value)}
                    placeholder="Tell us more about your school's needs..."
                    rows={4}
                    className="mt-1"
                  />
                </div>
              </div>

              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}

              <div className="rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">
                Submitting this form does not create a school account. Your application will be
                reviewed by the Zorbi team, and we'll reach out with next steps.
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Submitting..." : "Submit Application"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-6 text-center">
          <Link
            to="/school-waitlist/status"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Already applied? Check your status →
          </Link>
        </div>
      </main>
    </div>
  );
}
