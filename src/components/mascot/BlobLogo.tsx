import { useId } from "react";

/** The Achievo mark — a minimal abstract jelly droplet, distilled from the
 *  mascot. No face, no details; just a clean, iconic silhouette. */
export function BlobLogo({ className = "size-8" }: { className?: string }) {
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const bodyId = `${baseId}b`;
  const glowId = `${baseId}g`;

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={bodyId} cx="0.36" cy="0.28" r="0.95">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#f4f7fd" />
          <stop offset="0.85" stopColor="#e3eaf7" />
          <stop offset="1" stopColor="#c9d7ee" />
        </radialGradient>
        <radialGradient id={glowId} cx="0.5" cy="0.85" r="0.55">
          <stop offset="0" stopColor="#9db8ff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#9db8ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="49" rx="14" ry="6" fill={`url(#${glowId})`} />
      <path
        d="M32 9 C 39.5 9 48 20.5 48 33 A 16 16 0 1 1 16 33 C 16 20.5 24.5 9 32 9 Z"
        fill={`url(#${bodyId})`}
      />
      <ellipse cx="24" cy="15" rx="5.5" ry="3" fill="#ffffff" opacity="0.9" />
    </svg>
  );
}
