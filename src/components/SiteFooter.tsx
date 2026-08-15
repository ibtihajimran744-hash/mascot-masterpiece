import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { BlobLogo } from "./mascot/BlobLogo";

const columns = [
  {
    heading: "Product",
    links: [
      { label: "Features", to: "/features" },
      { label: "AI Tutor", to: "/tutor" },
      { label: "Tutors", to: "/tutors" },
      { label: "Pricing", to: "/pricing" },
      { label: "Catalog", to: "/catalog" },
    ],
  },
  {
    heading: "Explore",
    links: [
      { label: "Leaderboards", to: "/leaderboards" },
      { label: "Schools", to: "/schools" },
      { label: "Competitions", to: "/competitions" },
      { label: "Blog", to: "/blog" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About", to: "/about" },
      { label: "Affiliate", to: "/affiliate" },
      { label: "Contact", to: "/contact" },
      { label: "My learning", to: "/dashboard" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy", to: "/contact" },
      { label: "Terms", to: "/contact" },
    ],
  },
];

export function SiteFooter() {
  const [email, setEmail] = useState("");

  const handleSubscribe = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;
    toast.success("You're on the list — study tips are on their way.");
    setEmail("");
  };

  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <BlobLogo className="size-8" />
              <span className="text-[16px] font-semibold tracking-tight">
                Zorbi
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">
              Your friendly AI companion that guides, motivates, and helps
              students learn smarter — every step of the way.
            </p>
            <form
              onSubmit={handleSubscribe}
              className="mt-6 flex max-w-sm items-center gap-2"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Get study tips in your inbox"
                className="h-10 w-full rounded-lg border border-border/80 bg-card px-3.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground/40"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                <ArrowRight className="size-4" />
              </button>
            </form>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.map((column) => (
              <div key={column.heading}>
                <p className="eyebrow">{column.heading}</p>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Zorbi. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
            <p>Making learning engaging, personalized, and rewarding.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
