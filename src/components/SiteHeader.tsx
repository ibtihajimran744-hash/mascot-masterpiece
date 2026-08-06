import { ChevronDown, Menu } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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

function AuthButtons({ compact = false }: { compact?: boolean }) {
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
      <Link to="/auth" className={compact ? "w-full" : "hidden sm:block"}>
        <Button
          variant="ghost"
          size="sm"
          className="cursor-pointer text-muted-foreground hover:text-foreground"
        >
          Sign in
        </Button>
      </Link>
      <Link to="/auth" className={compact ? "w-full" : ""}>
        <Button size="sm" className="w-full cursor-pointer sm:w-auto">
          Get started
        </Button>
      </Link>
    </>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm transition-colors ${
      isActive
        ? "font-medium text-foreground"
        : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <BlobLogo className="size-8" />
          <span className="text-[17px] font-semibold tracking-tight">
            Achievo
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-7 lg:flex">
          {primaryNav.map((item) => (
            <NavLink key={item.to} to={item.to} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground outline-none data-[state=open]:text-foreground">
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

        <div className="hidden items-center gap-2 lg:flex">
          <AuthButtons />
        </div>

        {/* Mobile menu */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="cursor-pointer lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent className="flex w-[300px] flex-col gap-0 p-0">
            <SheetHeader className="border-b border-border/70 px-5 py-4 text-left">
              <SheetTitle className="flex items-center gap-2.5">
                <BlobLogo className="size-7" />
                <span className="text-[15px] font-semibold tracking-tight">
                  Achievo
                </span>
              </SheetTitle>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
              {[...primaryNav, ...companyNav].map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm transition-colors ${
                      isActive
                        ? "bg-muted font-medium text-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-border/70 pt-4">
                <AuthButtons compact />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
