import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Building2,
  CalendarDays,
  ExternalLink,
  Globe,
  MapPin,
  Shield,
  Share2,
  Trophy,
  Users,
} from "lucide-react";
import { Link, useParams } from "react-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { PageShell } from "@/components/PageShell";
import { SchoolMonogram } from "@/components/SchoolMonogram";
import { Button } from "@/components/ui/button";
import { WaitlistButton } from "@/components/WaitlistButton";
import { toast } from "sonner";

export default function SchoolProfile() {
  const { slug } = useParams<{ slug: string }>();
  const profile = useQuery(api.schoolNetwork.getPublicSchoolProfile, {
    slug: slug ?? "",
  });

  if (profile === undefined) {
    return (
      <PageShell>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-5 py-32 text-center sm:px-8">
          <div className="size-8 animate-spin rounded-full border-2 border-muted border-t-foreground" />
        </div>
      </PageShell>
    );
  }

  if (!profile) {
    return (
      <PageShell>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-5 py-32 text-center sm:px-8">
          <Building2 className="size-10 text-muted-foreground" />
          <h1 className="mt-6 text-3xl font-bold tracking-tight">
            School not found
          </h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            This school profile doesn't exist, hasn't been verified, or isn't
            publicly visible yet.
          </p>
          <Link to="/schools" className="mt-8">
            <Button className="cursor-pointer px-7">
              Back to directory
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </Link>
        </div>
      </PageShell>
    );
  }

  const handleShare = async () => {
    const url = `https://zorbi.site/schools/${profile.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: profile.name, url });
      } catch {
        // User cancelled
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    }
  };

  const stats = [
    { label: "Challenge Points", value: profile.totalChallengePoints.toLocaleString() },
    { label: "Challenges Won", value: profile.challengesWon.toString() },
    { label: "Challenges Completed", value: profile.challengesCompleted.toString() },
    { label: "Students", value: profile.participatingStudents.toString() },
  ];

  return (
    <PageShell>
      {/* Header */}
      <section className="relative">
        <div
          aria-hidden
          className="h-44 w-full bg-gradient-to-r from-[#6c3aef]/5 to-[#6c3aef]/10 sm:h-56"
        />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="relative -mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <SchoolMonogram
                name={profile.name}
                index={0}
                className="size-24 rounded-2xl border-4 border-background text-2xl shadow-lg"
              />
              <div className="pb-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                    {profile.name}
                  </h1>
                  <Shield className="size-5 text-[#6c3aef]" />
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3.5" />
                    {profile.city ? `${profile.city}, ` : ""}
                    {profile.country}
                  </span>
                  {profile.board && <span>{profile.board}</span>}
                  {profile.type && <span>{profile.type}</span>}
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-3.5" />
                    Member since {new Date(profile.memberSince).getFullYear()}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex gap-2 pb-1">
              <Button
                variant="outline"
                className="cursor-pointer px-5"
                onClick={handleShare}
              >
                <Share2 className="mr-1.5 size-3.5" />
                Share
              </Button>
              <Link to="/contact">
                <Button className="cursor-pointer px-5">
                  Challenge this school
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-border/80 bg-card p-6"
            >
              <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {/* Achievements */}
          <div className="rounded-2xl border border-border/80 bg-card p-7">
            <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
              <Award className="size-4 text-[#6c3aef]" />
              Achievements
            </h2>
            {profile.achievements.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {profile.achievements.map((achievement) => (
                  <li
                    key={achievement.label}
                    className="flex items-start gap-3 rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-sm"
                  >
                    <Award className="mt-0.5 size-4 shrink-0 text-[#6c3aef]" />
                    <div>
                      <span className="font-medium">{achievement.label}</span>
                      {achievement.description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {achievement.description}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">
                No achievements yet.
              </p>
            )}
          </div>

          {/* Recent Results */}
          <div className="rounded-2xl border border-border/80 bg-card p-7 lg:col-span-2">
            <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
              <Trophy className="size-4 text-[#6c3aef]" />
              Recent Challenge Results
            </h2>
            {profile.recentResults.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {profile.recentResults.map((result) => (
                  <li
                    key={result._id}
                    className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{result.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {result.completedAt
                          ? new Date(result.completedAt).toLocaleDateString()
                          : "Recently"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        result.result === "draw"
                          ? "bg-muted text-muted-foreground"
                          : "bg-[#6c3aef]/10 text-[#6c3aef]"
                      }`}
                    >
                      {result.result === "challenger_won" || result.result === "opponent_won"
                        ? "Completed"
                        : result.result === "draw"
                          ? "Draw"
                          : "Completed"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">
                No completed challenges yet.
              </p>
            )}
          </div>
        </div>

        {/* Active Challenge */}
        {profile.activeChallenge && (
          <div className="mt-10 rounded-2xl border border-[#6c3aef]/20 bg-[#6c3aef]/5 p-7">
            <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
              <Trophy className="size-4 text-[#6c3aef]" />
              Active Challenge
            </h2>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-lg font-semibold">{profile.activeChallenge.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {profile.activeChallenge.challengerScore} - {profile.activeChallenge.opponentScore}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">
                  Ends {new Date(profile.activeChallenge.endAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* About */}
        {profile.description && (
          <div className="mt-10 rounded-2xl border border-border/80 bg-card p-7">
            <h2 className="text-base font-semibold tracking-tight">
              About {profile.name}
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              {profile.description}
            </p>
          </div>
        )}

        {/* Website */}
        {profile.website && (
          <div className="mt-6">
            <a
              href={profile.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6c3aef] hover:underline"
            >
              <Globe className="size-3.5" />
              {profile.website}
              <ExternalLink className="size-3" />
            </a>
          </div>
        )}

        {/* CTA */}
        <div className="mt-10 flex flex-col items-center gap-5 rounded-2xl border border-border/80 bg-card p-10 text-center">
          <h2 className="max-w-xl text-balance text-2xl font-bold tracking-tight">
            Is {profile.name} your school?
          </h2>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            Bring Zorbi to your institution and join the School Network.
            Challenge other schools, track engagement, and build your academic
            reputation.
          </p>
          <WaitlistButton
            label="Bring Zorbi to your school"
            showArrow
            source="school-profile"
            className="cursor-pointer px-7"
          />
        </div>
      </section>
    </PageShell>
  );
}
