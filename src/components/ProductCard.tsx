import { formatPrice, type Product } from "@/lib/catalog";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";

export function ProductCard({
  product,
  index,
}: {
  product: Product;
  index: number;
}) {
  return (
    <Link
      to={`/catalog/${product.slug}`}
      className="group flex flex-col rounded-2xl border border-border/80 bg-card p-6 transition-colors duration-300 hover:border-foreground/25 sm:p-7"
    >
      <div className="flex items-baseline justify-between">
        <span className="eyebrow">
          {product.category === "membership"
            ? "Membership"
            : `Program ${String(index + 1).padStart(2, "0")}`}
        </span>
        <ArrowUpRight className="size-4 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
      </div>
      <h3 className="mt-8 text-xl font-semibold tracking-tight sm:text-2xl">
        {product.name}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">
        {product.tagline}
      </p>
      <div className="mt-8 flex items-center justify-between border-t border-border/70 pt-5">
        <span className="text-lg font-semibold tracking-tight">
          {formatPrice(product)}
        </span>
        <span className="text-xs text-muted-foreground">
          {product.durationLabel}
        </span>
      </div>
    </Link>
  );
}
