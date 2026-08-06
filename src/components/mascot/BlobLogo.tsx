import { useId } from "react";

/** Small SVG version of the Achievo blob mascot, used as the brand mark. */
export function BlobLogo({ className = "size-8" }: { className?: string }) {
  const gradientId = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={gradientId} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#f2f2f3" />
          <stop offset="1" stopColor="#d9d9dd" />
        </radialGradient>
      </defs>
      <path
        d="M32.8 5.2c6.1-.6 12.2 3 14.6 8.5 2.3 5.3 1.1 11.9-3 16.4-3.9 4.3-10.1 6.4-15.7 5.1-5.7-1.3-9.9-6.5-10.3-12.3-.4-6.1 2.7-12.4 8.1-15.2 1.9-1 4.2-1.8 6.3-2.5z"
        fill={`url(#${gradientId})`}
      />
      <ellipse cx="26" cy="25.5" rx="2.6" ry="3.2" fill="#18181b" />
      <ellipse cx="38.5" cy="25.5" rx="2.6" ry="3.2" fill="#18181b" />
      <circle cx="27.1" cy="24.2" r="0.9" fill="#ffffff" />
      <circle cx="39.6" cy="24.2" r="0.9" fill="#ffffff" />
      <path
        d="M29 34.5c2.4 1.9 4.9 1.9 7 0"
        stroke="#18181b"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
