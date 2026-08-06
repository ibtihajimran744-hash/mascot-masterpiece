import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Loader2, LogOut } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { BlobLogo } from "@/components/mascot/BlobLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import type { Doc } from "@/convex/_generated/dataModel";

const statusLabel: Record<Doc<"purchases">["status"], string> = {
  demo: "Demo order",
  pending: "Pending",
  paid: "Confirmed",
};

function formatAmount(amount: number, currency: string): string {
  const value = (amount / 100).toLocaleString("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: amount % 100 === 0 ? 0 : 2,
  });
  return value;
}

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const purchases = useQuery(api.purchases.listMyPurchases);

  useEffect(() => {
    if (searchParams.get("purchase") === "success") {
      toast.success("Order placed — welcome to your learning library.");
      searchParams.delete("purchase");
      navigate("/dashboard", { replace: true });
    }
  }, [searchParams, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow">Dashboard</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">
              My learning
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Welcome back{user?.name ? `, ${user.name}` : ""}. Everything
              you've enrolled in, in one place.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="cursor-pointer gap-2 self-start"
            onClick={handleSignOut}
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </header>

        {purchases === undefined || purchases === null ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : purchases.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="flex min-h-[45vh] flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-20 text-center"
          >
            <BlobLogo className="size-14" />
            <h2 className="mt-6 text-xl font-semibold tracking-tight">
              Your library is empty
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              Browse the catalog and enroll in your first program — or start the
              Achievo Companion membership.
            </p>
            <Link to="/catalog" className="mt-8">
              <Button className="cursor-pointer">
                Browse the catalog
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>
          </motion.div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border/80">
            <ul className="divide-y divide-border/70">
              {purchases.map((purchase, index) => (
                <li
                  key={purchase._id}
                  className="flex flex-col gap-4 bg-card p-6 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-5">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted">
                      <BookOpen className="size-5 text-muted-foreground" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-base font-semibold tracking-tight">
                          {purchase.productName}
                        </span>
                        <span className="rounded-full border border-border/80 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {statusLabel[purchase.status]}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {purchase.status === "demo"
                          ? "Placed in demo mode while payments are being connected"
                          : new Date(purchase._creationTime).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              },
                            )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-6 sm:justify-end">
                    <span className="text-base font-semibold tracking-tight">
                      {formatAmount(purchase.amount, purchase.currency)}
                    </span>
                    <Link to={`/catalog/${purchase.productSlug}`}>
                      <Button variant="outline" size="sm" className="cursor-pointer">
                        View
                      </Button>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}
