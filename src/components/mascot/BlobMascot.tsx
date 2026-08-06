import { useEffect, useRef } from "react";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * The Achievo mascot — a plain white 3D sphere with a smiley face.
 *
 * Built with pure CSS/SVG (no WebGL) so the sphere body always renders:
 * a glossy radial-gradient sphere with a soft specular highlight, two dot
 * eyes and a small smile. It gently floats, and turns to look toward the
 * cursor from anywhere on the page — direction only, it never moves.
 */
export function BlobMascot({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });

  // Track the cursor across the whole website and work out the direction
  // from this mascot's own screen position to it — so it looks at the
  // pointer wherever the mascot appears and wherever the cursor happens
  // to be.
  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      pointer.current.x = clamp(dx / (window.innerWidth / 2), -1, 1);
      pointer.current.y = clamp(dy / (window.innerHeight / 2), -1, 1);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // Ease the tilt toward the pointer every frame, with a whisper of idle
  // sway so the face stays alive when the cursor is still.
  useEffect(() => {
    let raf = 0;
    const eased = { x: 0, y: 0 };
    const tick = (time: number) => {
      const t = time / 1000;
      eased.x += (pointer.current.x - eased.x) * 0.08;
      eased.y += (pointer.current.y - eased.y) * 0.08;
      const tilt = tiltRef.current;
      if (tilt) {
        const ry = eased.x * 16 + Math.sin(t * 0.4) * 2;
        const rx = eased.y * 14 + Math.sin(t * 0.3) * 1.5;
        tilt.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={wrapRef}
      className={`relative h-full w-full [perspective:900px] ${className}`}
    >
      <div className="absolute inset-0 flex items-center justify-center pb-[7%]">
        <div
          className="relative aspect-square h-[66%] max-h-[420px] [transform-style:preserve-3d]"
          style={{ animation: "blob-float 5.5s ease-in-out infinite" }}
        >
          <div
            ref={tiltRef}
            className="h-full w-full [transform-style:preserve-3d] will-change-transform"
          >
            {/* Glossy white sphere body — the gradient guarantees a visible
                silhouette even on a near-white page */}
            <div
              className="absolute inset-0 rounded-full shadow-[inset_-16px_-20px_40px_rgba(70,90,130,0.18),inset_10px_12px_30px_rgba(255,255,255,0.95)]"
              style={{
                background:
                  "radial-gradient(circle at 33% 27%, #ffffff 0%, #fdfeff 22%, #f1f5fb 56%, #dce5f1 100%)",
              }}
            />
            {/* Soft specular highlight */}
            <div className="absolute left-[15%] top-[9%] h-[26%] w-[40%] rounded-full bg-white/95 blur-lg" />

            {/* Face — two dot eyes and a small smile */}
            <div className="absolute inset-0">
              <span className="absolute left-[42%] top-[40%] size-[4.2%] -translate-x-1/2 rounded-full bg-[#23262f]" />
              <span className="absolute left-[58%] top-[40%] size-[4.2%] -translate-x-1/2 rounded-full bg-[#23262f]" />
              <svg
                viewBox="0 0 100 60"
                className="absolute left-1/2 top-[52%] h-[9%] w-[34%] -translate-x-1/2 overflow-visible"
                fill="none"
                aria-hidden
              >
                <path
                  d="M14 14c14 13 58 13 72 0"
                  stroke="#23262f"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Soft ground shadow */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[1%] left-1/2 h-4 w-[52%] -translate-x-1/2 rounded-[100%] bg-slate-900/15 blur-xl"
      />
    </div>
  );
}
