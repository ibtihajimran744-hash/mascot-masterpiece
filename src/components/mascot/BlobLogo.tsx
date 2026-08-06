import { useId } from "react";

/** Clean cloud mark derived from the Achievo mascot, used as the brand logo. */
export function BlobLogo({ className = "size-8" }: { className?: string }) {
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const bodyId = `${baseId}b`;
  const glowId = `${baseId}g`;

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={bodyId} cx="0.35" cy="0.26" r="0.95">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#f4f7fd" />
          <stop offset="0.85" stopColor="#e3eaf7" />
          <stop offset="1" stopColor="#ccd9ee" />
        </radialGradient>
        <radialGradient id={glowId} cx="0.5" cy="0.75" r="0.6">
          <stop offset="0" stopColor="#9db8ff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#9db8ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="47" rx="16" ry="7" fill={`url(#${glowId})`} />
      <g fill={`url(#${bodyId})`}>
        <ellipse cx="32" cy="33" rx="20" ry="17" />
        <circle cx="32" cy="15" r="10" />
        <circle cx="21" cy="23" r="8" />
        <circle cx="43" cy="23" r="8" />
        <circle cx="13.5" cy="33" r="6" />
        <circle cx="50.5" cy="33" r="5.5" />
      </g>
      <ellipse cx="24" cy="14" rx="5.5" ry="3" fill="#ffffff" opacity="0.9" />
    </svg>
  );
}
