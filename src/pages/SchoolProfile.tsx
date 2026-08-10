import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Bell,
  Building2,
  CalendarDays,
  Flame,
  GraduationCap,
  MapPin,
  Medal,
  Megaphone,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { Link, useParams } from "react-router";
import { PageShell } from "@/components/PageShell";
import { SchoolMonogram } from "@/components/SchoolMonogram";
import { Button } from "@/components/ui/button";
import { WaitlistButton } from "@/components/WaitlistButton";
import { SCHOOLS } from "@/lib/data";
import { fadeUp, staggerContainer } from "@/lib/motion";

const statusStyles: Record<string, string> = {
  Live: "bg-emerald-500/10 text-emerald-600",
  Upcoming: "bg-[#7ea2ff]/10 text-[#5b7fd4]",
  Finished: "bg-muted text-muted-foreground",
};

export default function SchoolProfile() {
  const { slug } = useParams<{ slug: string }>();
  const schoolIndex = SCHOOLS.findIndex((school) => school.slug === slug);
  const school = schoolIndex >= 0 ? SCHOOLS[schoolIndex] : undefined;

  if (!school) {
    return (
      <PageShell>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-5 py-32 text-center sm:px-8">
          <Building2 className="size-10 text-muted-foreground" />
          <h1 className="mt-6 text-3xl font-bold tracking-tight">
            School not found
          </h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            This school profile doesn't exist or has been removed. Browse the
            directory to find schools learning with Zorbi.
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

  const stats = [
    { icon: Users, label: "Students", value: school.students.toLocaleString() },
    { icon: GraduationCap, label: "Teachers", value: school.teachers.toLocaleString() },
    { icon: Zap, label: "Total XP", value: school.xp.toLocaleString() },
    { icon: Flame, label: "Avg. streak", value: `${school.avgStreak} days` },
  ];

  return (
    <PageShell>
      {/* Cover */}
      <section className="relative">
        <div
          aria-hidden
          className="h-44 w-full sm:h-56"
          style={{
            background: `linear-gradient(120deg, ${school.gallery[0]}, ${school.gallery[3]})`,
          }}
        />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="relative -mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <SchoolMonogram
                name={school.name}
                index={schoolIndex}
                className="size-24 rounded-2xl border-4 border-background text-2xl shadow-lg"
              />
              <div className="pb-1">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {school.name}
                </h1>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3.5" />
                    {school.city}, {school.country}
                  </span>
                  <span>{school.board}</span>
                  <span>{school.type} school</span>
                  <span>Joined {school.joinedYear}</span>
                </p>
              </div>
            </div>
            <div className="flex gap-2 pb-1">
              <Link to="/contact">
                <Button variant="outline" className="cursor-pointer px-5">
                  Connect with school
                </Button>
              </Link>
              <Link to="/leaderboards">
                <Button className="cursor-pointer px-5">
                  View leaderboard
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats + ranks */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid gap-5 lg:grid-cols-[1fr_auto]"
        >
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map((stat) => (
              <motion.div
                key={stat.label}
                variants={fadeUp}
                className="rounded-2xl border border-border/80 bg-card p-6"
              >
                <stat.icon className="size-5 text-muted-foreground" />
                <p className="mt-4 text-2xl font-bold tracking-tight">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stat.label}
                </p>
              </motion.div>
            ))}
          </div>

          <motion.div
            variants={fadeUp}
            className="grid grid-cols-2 gap-4"
          >
            <div className="rounded-2xl border border-border/80 bg-card p-6 text-center">
              <Trophy className="mx-auto size-5 text-[#c9a227]" />
              <p className="mt-3 text-2xl font-bold tracking-tight">
                #{school.nationalRank}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                National rank
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 text-center">
              <Medal className="mx-auto size-5 text-[#9aa5b5]" />
              <p className="mt-3 text-2xl font-bold tracking-tight">
                #{school.cityRank}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {school.city} rank
              </p>
            </div>
          </motion.div>
        </motion.div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {/* Achievements */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="rounded-2xl border border-border/80 bg-card p-7"
          >
            <motion.h2 variants={fadeUp} className="flex items-center gap-2 text-base font-semibold tracking-tight">
              <Award className="size-4 text-[#7ea2ff]" />
              Achievements
            </motion.h2>
            <ul className="mt-5 space-y-3">
              {school.achievements.map((achievement) => (
                <motion.li
                  key={achievement}
                  variants={fadeUp}
                  className="flex items-start gap-3 rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-sm"
                >
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-[#7ea2ff]" />
                  {achievement}
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* Competitions + announcements */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="flex flex-col gap-6"
          >
            <motion.div
              variants={fadeUp}
              className="rounded-2xl border border-border/80 bg-card p-7"
            >
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <CalendarDays className="size-4 text-[#7ea2ff]" />
                Competitions
              </h2>
              <ul className="mt-5 space-y-3">
                {school.competitions.map((competition) => (
                  <li
                    key={competition.name}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-medium">{competition.name}</span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        statusStyles[competition.status]
                      }`}
                    >
                      {competition.status}
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                to="/competitions"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground"
              >
                All competitions
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>

            <motion.div
              variants={fadeUp}
              className="rounded-2xl border border-border/80 bg-card p-7"
            >
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <Megaphone className="size-4 text-[#7ea2ff]" />
                Announcements
              </h2>
              <ul className="mt-5 space-y-3">
                {school.announcements.map((announcement) => (
                  <li
                    key={announcement}
                    className="flex items-start gap-3 text-sm leading-6 text-muted-foreground"
                  >
                    <Bell className="mt-1 size-3.5 shrink-0" />
                    {announcement}
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.div>

          {/* Featured students */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="rounded-2xl border border-border/80 bg-card p-7"
          >
            <motion.h2 variants={fadeUp} className="text-base font-semibold tracking-tight">
              Featured students
            </motion.h2>
            <p className="mt-1 text-xs text-muted-foreground">
              The school's top contributors this month
            </p>
            <ul className="mt-5 space-y-3">
              {school.featuredStudents.map((student) => (
                <motion.li
                  key={student.name}
                  variants={fadeUp}
                  className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/30 px-4 py-3"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e3eaf7] to-[#c9d8f0] text-[11px] font-bold">
                    {student.name
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold tracking-tight">
                      {student.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Level {student.level}
                    </p>
                  </div>
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    {student.xp.toLocaleString()} XP
                  </span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* About + gallery */}
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="lg:col-span-2"
          >
            <div className="rounded-2xl border border-border/80 bg-card p-7">
              <h2 className="text-base font-semibold tracking-tight">
                About {school.name}
              </h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                {school.description}
              </p>
            </div>
          </motion.div>
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="rounded-2xl border border-border/80 bg-card p-7"
          >
            <h2 className="text-base font-semibold tracking-tight">School gallery</h2>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {school.gallery.map((color, index) => (
                <div
                  key={`${color}-${index}`}
                  className="aspect-square rounded-lg transition-transform duration-300 hover:scale-[1.03]"
                  style={{ background: color }}
                  aria-hidden
                />
              ))}
            </div>
          </motion.div>
        </div>

        {/* CTA */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="mt-10 flex flex-col items-center gap-5 rounded-2xl border border-border/80 bg-card p-10 text-center"
        >
          <h2 className="max-w-xl text-balance text-2xl font-bold tracking-tight">
            Is {school.name} your school? Take the lead.
          </h2>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            Every student profile is owned by the student. Join the waitlist,
            and when Zorbi launches you'll earn XP and represent your school
            on the national board.
          </p>
          <WaitlistButton
            label="Join your school"
            showArrow
            source="school-profile"
            className="cursor-pointer px-7"
          />
        </motion.div>
      </section>
    </PageShell>
  );
}
