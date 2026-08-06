import { Link } from "react-router";
import { BlobLogo } from "./mascot/BlobLogo";

const columns = [
  {
    heading: "Product",
    links: [
      { label: "Catalog", to: "/catalog" },
      { label: "Achievo Companion", to: "/catalog/achievo-companion" },
      { label: "My learning", to: "/dashboard" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About", to: "/" },
      { label: "Contact", to: "/" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy", to: "/" },
      { label: "Terms", to: "/" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <BlobLogo className="size-7" />
              <span className="text-[15px] font-semibold tracking-tight">
                Achievo
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">
              Your friendly AI companion that guides, motivates, and helps
              students learn smarter every step of the way.
            </p>
          </div>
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
        <div className="mt-14 flex flex-col gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Achievo. All rights reserved.</p>
          <p>Made for students who take learning seriously.</p>
        </div>
      </div>
    </footer>
  );
}
