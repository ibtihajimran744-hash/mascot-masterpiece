import { BlobLogo } from "@/components/mascot/BlobLogo";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, School } from "lucide-react";
import { Link } from "react-router";

/**
 * School admin destination after login/onboarding. The full school admin
 * portal (classes, teachers, curriculum, pulse) is the next piece of the
 * Zorbi Academic OS — until it lands, this page gives admins a real place
 * to land with a clear next step instead of a 404.
 */
export default function SchoolAdmin() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <div className="w-full max-w-md text-center">
        <BlobLogo className="mx-auto size-16" />
        <span className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-[#5b7fd4]/30 bg-[#5b7fd4]/10 px-3.5 py-1.5 text-xs font-semibold text-[#4a6fd6]">
          <School className="size-3.5" />
          School admin
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
          Your school&apos;s Zorbi portal is on its way
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
          We&apos;re putting the finishing touches on the school dashboard —
          classes, teachers, lessons, quizzes and your school&apos;s Academic
          Pulse will all live here. Your account and school are saved; nothing
          needs to be redone.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link to="/catalog" className="block">
            <Button className="w-full cursor-pointer sm:w-auto">
              Explore Zorbi
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </Link>
          <Link to="/contact" className="block">
            <Button variant="outline" className="w-full cursor-pointer sm:w-auto">
              Contact the team
            </Button>
          </Link>
        </div>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#4a6fd6] transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-4" />
          Back to home
        </Link>
      </div>
    </main>
  );
}
