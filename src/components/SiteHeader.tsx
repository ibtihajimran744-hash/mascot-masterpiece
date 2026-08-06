import { ChevronDown } from "lucide-react";
import { Link, NavLink } from "react-router";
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
  { label: "Leaderboards", to: "/leaderboards" },
  { label: "Schools", to: "/schools" },
  { label: "Pricing", to: "/pricing" },
];

const companyNav = [
  { label: "About", to: "/about", description: "Our mission and story" },
  { label: "Blog", to: "/blog", description: "Study tips and product updates" },
  { label: "Contact", to: "/contact", description: "Sales, support and FAQs" },
];

function AuthButtons() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return (
      <Link to="/dashboard">
        <Button variant="outline" size="sm" className="cursor-pointer">
          My learning
        </Button>
      </Link>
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
            Achievo
          </span>
        </Link>

        {/* Top navigation — always on the top bar at every screen width.
            On very small screens it scrolls horizontally instead of hiding
            behind a side drawer. */}
        <nav className="flex min-w-0 flex-1 items-center justify-start gap-0.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none] lg:justify-center [&::-webkit-scrollbar]:hidden">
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
        </div>
      </div>
    </header>
  );
}
