import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { BlobLogo } from "./mascot/BlobLogo";

const primaryNav = [
  { label: "Features", to: "/features" },
  { label: "AI Tutor", to: "/tutor" },
  { label: "Tutors", to: "/tutors" },
  { label: "Leaderboards", to: "/leaderboards" },
  { label: "Schools", to: "/schools" },
  { label: "Pricing", to: "/pricing" },
];

const companyNav = [
  { label: "About", to: "/about", description: "Our mission and story" },
  { label: "Affiliate", to: "/affiliate", description: "Share Zorbi, earn 30%" },
  { label: "Blog", to: "/blog", description: "Study tips and product updates" },
  { label: "Contact", to: "/contact", description: "Sales, support and FAQs" },
];

function AuthButtons({ stacked = false }: { stacked?: boolean }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return (
      <Link to="/dashboard" className={stacked ? "w-full" : ""}>
        <Button
          variant="outline"
          size="sm"
          className="w-full cursor-pointer sm:w-auto"
        >
          My learning
        </Button>
      </Link>
    );
  }
  if (stacked) {
    return (
      <>
        <Link to="/auth" className="w-full">
          <Button
            variant="ghost"
            size="sm"
            className="w-full cursor-pointer text-muted-foreground hover:text-foreground"
          >
            Sign in
          </Button>
        </Link>
        <Link to="/auth" className="w-full">
          <Button size="sm" className="w-full cursor-pointer">
            Get started
          </Button>
        </Link>
      </>
    );
  }
  return (
    <>
      <Link to="/auth" className="hidden sm:block">
        <Button
          variant="ghost"
          size="sm"
          className="cursor-pointer text-muted-foreground hover:text-foreground"
        >
          Sign in
        </Button>
      </Link>
      <Link to="/auth">
        <Button size="sm" className="w-full cursor-pointer sm:w-auto">
          Get started
        </Button>
      </Link>
    </>
  );
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Close the mobile menu on Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm transition-colors ${
      isActive
        ? "font-medium text-foreground"
        : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <BlobLogo className="size-8" />
          <span className="text-[17px] font-semibold tracking-tight">
            Zorbi
          </span>
        </Link>

        {/* Top navigation — shown on md+ screens. */}
        <nav className="hidden min-w-0 flex-1 items-center justify-start gap-0.5 md:flex lg:justify-center">
          {primaryNav.map((item) => (
            <NavLink key={item.to} to={item.to} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground data-[state=open]:text-foreground">
              Company
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {companyNav.map((item) => (
                <DropdownMenuItem key={item.to} asChild>
                  <Link to={item.to} className="flex flex-col items-start gap-0.5">
                    <span className="text-sm font-medium">{item.label}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {item.description}
                    </span>
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <AuthButtons />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="cursor-pointer md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile menu — drops down from the top bar instead of a side drawer. */}
      {menuOpen && (
        <div className="border-t border-border/70 bg-background/95 backdrop-blur-md md:hidden">
          <nav className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
            <div className="flex flex-col gap-0.5">
              {primaryNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-2.5 text-[15px] transition-colors ${
                      isActive
                        ? "bg-muted font-medium text-foreground"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>

            <div className="mt-3 border-t border-border/70 pt-3">
              <p className="eyebrow px-3 pb-2">Company</p>
              <div className="flex flex-col gap-0.5">
                {companyNav.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `rounded-md px-3 py-2.5 text-[15px] transition-colors ${
                        isActive
                          ? "bg-muted font-medium text-foreground"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2 border-t border-border/70 pt-4">
              <AuthButtons stacked />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
