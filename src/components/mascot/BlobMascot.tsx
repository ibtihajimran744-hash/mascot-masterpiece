import { ContactShadows } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";

type Pointer = RefObject<{ x: number; y: number }>;

/** A small smiling mouth — a thin arc resting on the sphere's surface. */
function Smile() {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.13, -0.05, 1.0),
      new THREE.Vector3(-0.06, -0.1, 1.02),
      new THREE.Vector3(0, -0.115, 1.02),
      new THREE.Vector3(0.06, -0.1, 1.02),
      new THREE.Vector3(0.13, -0.05, 1.0),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.018, 8, false);
  }, []);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color="#33384a" roughness={0.4} />
    </mesh>
  );
}

/** A plain white sphere with a smiley face. Nothing more. */
function Blob({ pointer }: { pointer: Pointer }) {
  const group = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    const px = pointer.current.x;
    const py = pointer.current.y;

    // Look toward the cursor — direction only, it never moves toward it.
    // The pointer is normalized to the viewport, so the face tracks the
    // cursor anywhere on the page, with a whisper of idle sway.
    //
    // Sign notes (three.js, right-handed): positive rotation.y turns the
    // front face toward +X (screen right); positive rotation.x tips the
    // front face toward -Y (screen down). px/py are positive when the
    // cursor is to the right/below the mascot, so both axes map directly.
    g.rotation.y = THREE.MathUtils.lerp(
      g.rotation.y,
      px * 0.45 + Math.sin(t * 0.4) * 0.04,
      0.06,
    );
    g.rotation.x = THREE.MathUtils.lerp(
      g.rotation.x,
      py * 0.32 + Math.sin(t * 0.3) * 0.02,
      0.06,
    );
    // Gentle idle float — the mascot hovers, it never chases the cursor.
    g.position.y = Math.sin(t * 1.1) * 0.05;
  });

  return (
    <group ref={group}>
      {/* The plain white sphere. A whisper of cool tint plus a glossy
          clearcoat keeps the body readable against the white page while
          staying clean and premium. */}
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshPhysicalMaterial
          color="#f4f7fc"
          roughness={0.22}
          metalness={0}
          clearcoat={0.7}
          clearcoatRoughness={0.3}
        />
      </mesh>

      {/* Two dot eyes — resting on the surface (z = 1) */}
      <mesh position={[-0.22, 0.25, 1.0]}>
        <sphereGeometry args={[0.055, 24, 24]} />
        <meshStandardMaterial color="#1c1e26" roughness={0.3} />
      </mesh>
      <mesh position={[0.22, 0.25, 1.0]}>
        <sphereGeometry args={[0.055, 24, 24]} />
        <meshStandardMaterial color="#1c1e26" roughness={0.3} />
      </mesh>

      <Smile />
    </group>
  );
}

function Scene({ pointer }: { pointer: Pointer }) {
  return (
    <>
      {/* Studio lighting — a bright key, a soft cool fill, and a cool rim
          from behind so the white sphere keeps a clearly visible, glossy
          3D silhouette against the white page. */}
      <ambientLight intensity={0.32} />
      <directionalLight position={[4, 6, 5]} intensity={2.6} />
      <directionalLight position={[-4, 2, 3]} intensity={0.55} color="#eef2f9" />
      <directionalLight position={[-3, 1, -6]} intensity={1.1} color="#c9d8f2" />
      <Blob pointer={pointer} />
      <ContactShadows
        position={[0, -1.28, 0]}
        opacity={0.18}
        scale={6}
        blur={2.6}
        far={2.6}
        color="#1c2b52"
      />
    </>
  );
}

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

/** Static SVG stand-in shown when WebGL is unavailable. */
function StaticMascot() {
  return (
    <div className="flex h-full w-full items-end justify-center pb-4">
      <svg viewBox="0 0 64 64" className="h-full max-h-[360px] w-auto">
        <defs>
          <radialGradient id="staticMascotG" cx="0.36" cy="0.3" r="0.95">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.7" stopColor="#f7f9fc" />
            <stop offset="1" stopColor="#e6ebf3" />
          </radialGradient>
        </defs>
        {/* Plain sphere */}
        <circle cx="32" cy="33" r="20" fill="url(#staticMascotG)" />
        <ellipse cx="25" cy="21" rx="5" ry="2.5" fill="#ffffff" opacity="0.9" />
        {/* Smile */}
        <path
          d="M27.8 40.5c2 1.7 6.4 1.7 8.4 0"
          stroke="#33384a"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
        {/* Two dot eyes */}
        <circle cx="26.8" cy="32.5" r="2.2" fill="#1c1e26" />
        <circle cx="37.2" cy="32.5" r="2.2" fill="#1c1e26" />
      </svg>
    </div>
  );
}

/**
 * The Achievo mascot — a plain white sphere with a smiley face on it.
 * Two dot eyes, a small smile, and nothing else.
 */
export function BlobMascot({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [webgl] = useState(() => supportsWebGL());

  // Track the cursor across the whole website and work out the direction
  // from this mascot's own screen position to it — so it looks at the
  // pointer wherever the mascot appears (hero, footer CTA, tutor, about)
  // and from wherever on the page the cursor happens to be.
  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      pointer.current.x = THREE.MathUtils.clamp(
        dx / (window.innerWidth / 2),
        -1,
        1,
      );
      pointer.current.y = THREE.MathUtils.clamp(
        dy / (window.innerHeight / 2),
        -1,
        1,
      );
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      {webgl ? (
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.5, 6.2], fov: 24 }}
          gl={{ antialias: true, alpha: true }}
          style={{ background: "transparent" }}
        >
          <Suspense fallback={null}>
            <Scene pointer={pointer} />
          </Suspense>
        </Canvas>
      ) : (
        <StaticMascot />
      )}
      {/* Soft ground shadow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-1 left-1/2 h-5 w-2/3 -translate-x-1/2 rounded-[100%] bg-slate-900/10 blur-xl"
      />
    </div>
  );
}
