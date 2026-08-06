import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "react-router";
import { BlobLogo } from "./mascot/BlobLogo";

export function SiteHeader() {
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <BlobLogo className="size-8" />
          <span className="text-[17px] font-semibold tracking-tight">
            Achievo
          </span>
        </Link>

        <nav className="hidden items-center gap-9 md:flex">
          <Link
            to="/catalog"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Catalog
          </Link>
          <Link
            to="/catalog/achievo-companion"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Membership
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <Link to="/dashboard">
              <Button variant="outline" size="sm" className="cursor-pointer">
                My learning
              </Button>
            </Link>
          ) : (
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
                <Button size="sm" className="cursor-pointer">
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
