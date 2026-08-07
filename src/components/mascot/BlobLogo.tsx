import { useId } from "react";

/** The Zorbi mark — a smiling white sphere, distilled from the mascot. */
export function BlobLogo({ className = "size-8" }: { className?: string }) {
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const bodyId = `${baseId}b`;

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={bodyId} cx="0.36" cy="0.3" r="0.95">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.7" stopColor="#f7f9fc" />
          <stop offset="1" stopColor="#e6ebf3" />
        </radialGradient>
      </defs>
      <circle
        cx="32"
        cy="33"
        r="20"
        fill={`url(#${bodyId})`}
        stroke="rgba(112, 137, 178, 0.5)"
        strokeWidth="1.5"
      />
      {/* Two dot eyes */}
      <circle cx="26.5" cy="32" r="2.6" fill="#23262f" />
      <circle cx="37.5" cy="32" r="2.6" fill="#23262f" />
      {/* Small smile */}
      <path
        d="M 28 37.5 Q 32 41.5 36 37.5"
        stroke="#23262f"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Specular highlight */}
      <ellipse cx="25" cy="21" rx="5" ry="2.5" fill="#ffffff" opacity="0.9" />
    </svg>
  );
}
