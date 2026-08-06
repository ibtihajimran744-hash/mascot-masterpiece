import { motion } from "framer-motion";
import { Search, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Input } from "@/components/ui/input";
import { PRODUCTS, type ProductCategory } from "@/lib/catalog";

type CategoryFilter = "all" | ProductCategory;

const categories: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "program", label: "Programs" },
  { value: "membership", label: "Membership" },
];

export default function Catalog() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      if (category !== "all" && product.category !== category) return false;
      if (!q) return true;
      return [
        product.name,
        product.tagline,
        product.description,
        product.level,
        ...product.includes,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [query, category]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-5 pb-24 pt-16 sm:px-8 sm:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
        >
          <p className="eyebrow">Catalog</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Everything Achievo offers.
          </h1>
          <p className="mt-5 max-w-xl text-pretty text-base leading-7 text-muted-foreground">
            Structured learning programs for the subjects that matter, plus the
            Achievo Companion membership that keeps you on track all year.
          </p>
        </motion.div>

        {/* Search + filters */}
        <div className="mt-12 flex flex-col gap-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search programs, subjects, topics…"
              className="h-12 pl-10"
              aria-label="Search the catalog"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setCategory(item.value)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-sm transition-colors duration-200 ${
                  category === item.value
                    ? "border-foreground bg-foreground text-background"
                    : "border-border/80 bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
            <span className="ml-auto hidden text-xs text-muted-foreground sm:block">
              {filtered.length} {filtered.length === 1 ? "result" : "results"}
            </span>
          </div>
        </div>

        {/* Grid */}
        {filtered.length > 0 ? (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
            className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.map((product, index) => (
              <motion.div
                key={product.slug}
                variants={{
                  hidden: { opacity: 0, y: 18 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
                }}
              >
                <ProductCard product={product} index={index} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="mt-16 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-20 text-center">
            <SearchX className="size-8 text-muted-foreground" />
            <h2 className="mt-5 text-lg font-semibold tracking-tight">
              No results for “{query}”
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Try a different search term, or clear the filters to see the full
              catalog.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
              className="mt-6 cursor-pointer text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground"
            >
              Clear search and filters
            </button>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
