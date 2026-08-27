import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SchoolMonogram } from "@/components/SchoolMonogram";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Globe,
  MapPin,
  Search,
  Shield,
  Swords,
  Users,
} from "lucide-react";

type Step = "browse" | "configure" | "review" | "sent";

interface Props {
  challengerSchoolId: string;
  onComplete?: () => void;
}

export function ChallengeCreator({ challengerSchoolId, onComplete }: Props) {
  const [step, setStep] = useState<Step>("browse");
  const [selectedSchool, setSelectedSchool] = useState<{
    _id: string;
    name: string;
    city?: string;
    country: string;
    slug?: string;
  } | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("17:00");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [search, setSearch] = useState("");

  const schools = useQuery(api.schoolNetwork.listPublicSchools, {});
  const createChallenge = useMutation(api.schoolNetwork.createChallenge);

  const filteredSchools = useMemo(() => {
    if (!schools) return [];
    return schools.filter((s) => {
      if (s._id === challengerSchoolId) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.city?.toLowerCase().includes(q) ||
          s.country.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [schools, search, challengerSchoolId]);

  const canProceed = () => {
    if (step === "configure") {
      return (
        title.trim() &&
        selectedSchool &&
        startDate &&
        endDate &&
        new Date(`${startDate}T${startTime}`) > new Date() &&
        new Date(`${endDate}T${endTime}`) > new Date(`${startDate}T${startTime}`)
      );
    }
    return true;
  };

  const handleSend = async () => {
    if (!selectedSchool || !startDate || !endDate) return;

    const startAt = new Date(`${startDate}T${startTime}`).getTime();
    const endAt = new Date(`${endDate}T${endTime}`).getTime();

    try {
      await createChallenge({
        opponentSchoolId: selectedSchool._id as any,
        title: title.trim(),
        description: description.trim() || undefined,
        startAt,
        endAt,
        visibility,
      });
      setStep("sent");
      toast.success("Challenge sent successfully!");
    } catch (e: any) {
      toast.error(e.message || "Failed to send challenge");
    }
  };

  if (step === "sent") {
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-emerald-500/10">
          <Check className="size-8 text-emerald-600" />
        </div>
        <h2 className="mt-6 text-2xl font-bold tracking-tight">Challenge sent</h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {selectedSchool?.name} will be notified. They can accept or decline
          from their school dashboard.
        </p>
        <Button className="mt-8 cursor-pointer" onClick={onComplete}>
          Back to dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      {/* Step indicator */}
      <div className="mb-8 flex items-center gap-2 text-sm">
        {(["browse", "configure", "review"] as Step[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${
                step === s
                  ? "bg-[#6c3aef] text-white"
                  : i < ["browse", "configure", "review"].indexOf(step)
                    ? "bg-[#6c3aef]/10 text-[#6c3aef]"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {i + 1}
            </div>
            <span
              className={
                step === s ? "font-medium text-foreground" : "text-muted-foreground"
              }
            >
              {s === "browse" ? "Choose school" : s === "configure" ? "Details" : "Review"}
            </span>
            {i < 2 && <div className="mx-2 h-px w-8 bg-border" />}
          </div>
        ))}
      </div>

      {/* Step: Browse schools */}
      {step === "browse" && (
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            Choose a school to challenge
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Select a verified school with a public profile.
          </p>

          <div className="relative mt-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, city, or country..."
              className="h-11 pl-10"
            />
          </div>

          <div className="mt-4 space-y-2">
            {filteredSchools.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No schools found
              </div>
            ) : (
              filteredSchools.map((school) => (
                <button
                  key={school._id}
                  type="button"
                  onClick={() => {
                    setSelectedSchool(school);
                    setStep("configure");
                  }}
                  className="flex w-full items-center gap-4 rounded-xl border border-border/80 bg-card p-4 text-left transition-all hover:border-[#6c3aef]/30 cursor-pointer"
                >
                  <SchoolMonogram name={school.name} index={0} className="size-10 shrink-0 text-xs" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold">{school.name}</p>
                      <Shield className="size-3.5 shrink-0 text-[#6c3aef]" />
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3" />
                      {school.city ? `${school.city}, ` : ""}
                      {school.country}
                    </p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Step: Configure */}
      {step === "configure" && (
        <div>
          <button
            type="button"
            onClick={() => setStep("browse")}
            className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <ArrowLeft className="size-3.5" />
            Back
          </button>

          <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card p-4">
            <SchoolMonogram
              name={selectedSchool?.name ?? ""}
              index={0}
              className="size-10 shrink-0 text-xs"
            />
            <div>
              <p className="text-sm font-semibold">{selectedSchool?.name}</p>
              <p className="text-xs text-muted-foreground">
                {selectedSchool?.city ? `${selectedSchool.city}, ` : ""}
                {selectedSchool?.country}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="title">Challenge title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Mathematics Showdown 2026"
                maxLength={120}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="desc">Description (optional)</Label>
              <Textarea
                id="desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the challenge..."
                rows={3}
                maxLength={500}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Start date & time</Label>
                <div className="flex gap-2">
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                  />
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>End date & time</Label>
                <div className="flex gap-2">
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    min={startDate || new Date().toISOString().split("T")[0]}
                  />
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Visibility</Label>
              <Select value={visibility} onValueChange={(v) => setVisibility(v as "public" | "private")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public — visible on school profiles</SelectItem>
                  <SelectItem value="private">Private — only visible to both schools</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-8 flex justify-end">
            <Button
              className="cursor-pointer"
              disabled={!canProceed()}
              onClick={() => setStep("review")}
            >
              Review challenge
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step: Review */}
      {step === "review" && (
        <div>
          <button
            type="button"
            onClick={() => setStep("configure")}
            className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <ArrowLeft className="size-3.5" />
            Back
          </button>

          <h2 className="text-xl font-bold tracking-tight">Review your challenge</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Double-check the details before sending.
          </p>

          <div className="mt-6 rounded-2xl border border-border/80 bg-card p-6 space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#6c3aef]/10">
                <Swords className="size-5 text-[#6c3aef]" />
              </div>
              <div>
                <p className="text-lg font-semibold">{title}</p>
                {description && (
                  <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
                )}
              </div>
            </div>

            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Opponent</p>
                <p className="mt-0.5 flex items-center gap-1.5 font-medium">
                  <Shield className="size-3.5 text-[#6c3aef]" />
                  {selectedSchool?.name}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Visibility</p>
                <p className="mt-0.5 flex items-center gap-1.5 font-medium capitalize">
                  <Globe className="size-3.5" />
                  {visibility}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Starts</p>
                <p className="mt-0.5 font-medium">
                  {startDate && startTime && new Date(`${startDate}T${startTime}`).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Ends</p>
                <p className="mt-0.5 font-medium">
                  {endDate && endTime && new Date(`${endDate}T${endTime}`).toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-3">
            <Button variant="outline" className="cursor-pointer" onClick={() => setStep("configure")}>
              Edit
            </Button>
            <Button className="cursor-pointer" onClick={handleSend}>
              <Swords className="mr-2 size-4" />
              Send challenge
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
