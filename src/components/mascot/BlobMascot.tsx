import { useEffect, useRef } from "react";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * The Zorbi mascot — a plain white 3D sphere with a smiley face.
 *
 * Rendered as a single inline SVG (no WebGL, no CSS gradients on divs, no
 * Tailwind arbitrary classes) so the sphere body can never fail to appear:
 * the circle has an explicit visible edge, a shaded gradient, and a soft
 * halo so it pops off the white page. It gently floats, and turns to look
 * toward the cursor from anywhere on the page — direction only, it never
 * moves from its spot.
 */
export function BlobMascot({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<SVGSVGElement>(null);
  const pointer = useRef({ x: 0, y: 0 });

  // Track the cursor across the whole website and work out the direction
  // from this mascot's own screen position to it — so it looks at the
  // pointer wherever the mascot appears and wherever the cursor happens
  // to be.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (event: MouseEvent) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = clamp((event.clientX - cx) / (window.innerWidth / 2), -1, 1);
      const ny = clamp((event.clientY - cy) / (window.innerHeight / 2), -1, 1);
      // Skip redundant updates — the easing loop reuses the last value.
      if (
        Math.abs(nx - pointer.current.x) < 0.001 &&
        Math.abs(ny - pointer.current.y) < 0.001
      ) {
        return;
      }
      pointer.current.x = nx;
      pointer.current.y = ny;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // Ease the tilt toward the pointer every frame, with a whisper of idle
  // sway so the face stays alive when the cursor is still.
  // Sign conventions (CSS, +Y points down):
  //   rotateY(+deg)  → face turns RIGHT  → use +x directly
  //   rotateX(-deg)  → face turns DOWN   → use -y so the face looks down
  //                    at a cursor below the mascot
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const eased = { x: 0, y: 0 };
    const tick = (time: number) => {
      // Skip all per-frame work while the tab is hidden.
      if (!document.hidden) {
        const t = time / 1000;
        eased.x += (pointer.current.x - eased.x) * 0.08;
        eased.y += (pointer.current.y - eased.y) * 0.08;
        const tilt = tiltRef.current;
        if (tilt) {
          const ry = eased.x * 16 + Math.sin(t * 0.4) * 2;
          const rx = -eased.y * 14 + Math.sin(t * 0.3) * 1.5;
          tilt.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{ position: "relative", overflow: "visible" }}
    >
      {/* Soft contact shadow — stays on the ground while the sphere floats */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          bottom: "1.5%",
          left: "50%",
          width: "52%",
          height: "6%",
          transform: "translateX(-50%)",
          borderRadius: "100%",
          background: "rgba(30, 41, 59, 0.14)",
          filter: "blur(10px)",
        }}
      />

      {/* Floating layer */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformStyle: "preserve-3d",
          animation: "blob-float 5.5s ease-in-out infinite",
        }}
      >
        {/* Tilting sphere */}
        <svg
          ref={tiltRef}
          viewBox="0 0 200 200"
          role="img"
          aria-label="Zorbi — your AI study companion"
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            transformOrigin: "50% 50%",
            willChange: "transform",
          }}
        >
          <defs>
            <radialGradient id="ach-sphere" cx="33%" cy="30%" r="88%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="30%" stopColor="#f7faff" />
              <stop offset="62%" stopColor="#e9eff9" />
              <stop offset="85%" stopColor="#d6e0f2" />
              <stop offset="100%" stopColor="#c6d4ec" />
            </radialGradient>
            <radialGradient id="ach-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(150, 175, 230, 0.35)" />
              <stop offset="62%" stopColor="rgba(150, 175, 230, 0.12)" />
              <stop offset="100%" stopColor="rgba(150, 175, 230, 0)" />
            </radialGradient>
          </defs>

          {/* Soft ambient glow so the white sphere pops off the page */}
          <circle cx="100" cy="98" r="94" fill="url(#ach-halo)" />

          {/* Sphere body — explicit edge stroke keeps the silhouette visible */}
          <circle
            cx="100"
            cy="100"
            r="78"
            fill="url(#ach-sphere)"
            stroke="rgba(112, 137, 178, 0.55)"
            strokeWidth="2"
          />

          {/* Specular highlights */}
          <ellipse
            cx="71"
            cy="57"
            rx="25"
            ry="13"
            transform="rotate(-24 71 57)"
            fill="rgba(255, 255, 255, 0.95)"
          />
          <ellipse
            cx="137"
            cy="90"
            rx="5"
            ry="9"
            transform="rotate(38 137 90)"
            fill="rgba(255, 255, 255, 0.6)"
          />

          {/* Face — two dot eyes and a small smile */}
          <circle cx="79" cy="99" r="6" fill="#23262f" />
          <circle cx="121" cy="99" r="6" fill="#23262f" />
          <path
            d="M 84 119 Q 100 134 116 119"
            stroke="#23262f"
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>
    </div>
  );
}
