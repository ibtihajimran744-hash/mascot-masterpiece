import { ContactShadows, MeshTransmissionMaterial } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";

type Pointer = RefObject<{ x: number; y: number }>;

/** Small friendly smile — a slim white tube bent into a calm, understated arc.
 *  Slightly emissive so it glows softly through the translucent jelly. */
function Smile() {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, -0.04, 0.9),
      new THREE.Vector3(-0.07, -0.1, 0.92),
      new THREE.Vector3(0, -0.115, 0.92),
      new THREE.Vector3(0.07, -0.1, 0.92),
      new THREE.Vector3(0.14, -0.04, 0.9),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.014, 10, false);
  }, []);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color="#ffffff"
        emissive="#ffffff"
        emissiveIntensity={0.4}
        roughness={0.15}
      />
    </mesh>
  );
}

/**
 * Droplet silhouette — a single smooth, sculpted surface. Rounded and full in
 * the lower mass, tapering to a soft apex above, with faint organic
 * asymmetry so the form feels crafted rather than geometric. Abstract and
 * calm — no hair, ears, or limbs.
 */
function buildDropletGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 128, 128);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    // Profile parameter: 0 at the base, 1 at the apex.
    const t = (v.y + 1) / 2;

    // Full rounded base, gentle lower "belly", smooth taper to the apex.
    const base = 0.9 + 0.1 * Math.pow(1 - t, 1.4);
    const belly = 0.04 * Math.exp(-Math.pow((t - 0.1) / 0.13, 2));
    let radius = base + belly;

    // Faint organic surface noise — keeps it soft, never mechanical.
    const noise =
      Math.sin(v.x * 3.8 + 1.7) *
        Math.cos(v.y * 3.1 + 0.6) *
        Math.sin(v.z * 4.6 + 2.2) +
      0.5 * Math.sin(v.y * 5.2 + 3.1);
    radius *= 1 + noise * 0.02;

    // Subtle left-right fullness so the silhouette is unique.
    radius *= 1 + 0.016 * Math.sin(v.x * 2.1);

    v.multiplyScalar(radius);
    position.setXYZ(i, v.x, v.y, v.z);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function Blob({ pointer }: { pointer: Pointer }) {
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(() => buildDropletGeometry(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    const px = pointer.current.x;
    const py = pointer.current.y;

    // Calm, deliberate lean toward the pointer.
    g.rotation.y = THREE.MathUtils.lerp(
      g.rotation.y,
      px * 0.24 + Math.sin(t * 0.26) * 0.1,
      0.04,
    );
    g.rotation.x = THREE.MathUtils.lerp(
      g.rotation.x,
      -py * 0.14 + Math.sin(t * 0.4) * 0.02,
      0.04,
    );
    g.position.y = Math.sin(t * 0.9) * 0.06;

    // Barely-there jelly breathing.
    const breathe = Math.sin(t * 1.3);
    g.scale.set(1.05 + breathe * 0.008, 1 + breathe * 0.014, 0.92 + breathe * 0.008);
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry}>
        <MeshTransmissionMaterial
          samples={8}
          resolution={512}
          transmission={1}
          roughness={0.08}
          thickness={1.1}
          ior={1.33}
          chromaticAberration={0.02}
          anisotropicBlur={0.12}
          distortion={0.12}
          distortionScale={0.38}
          temporalDistortion={0.04}
          attenuationDistance={4.2}
          attenuationColor="#f1f4ff"
          color="#ffffff"
          iridescence={0.4}
          iridescenceIOR={1.35}
          iridescenceThicknessRange={[100, 420]}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Soft inner core — subtle volumetric depth. */}
      <mesh position={[0, -0.18, 0.08]} scale={0.48}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshStandardMaterial
          color="#e6edff"
          emissive="#dce7ff"
          emissiveIntensity={0.22}
          roughness={0.6}
          transparent
          opacity={0.45}
        />
      </mesh>

      {/* Tiny minimalist eyes — calm, slightly above centre */}
      <mesh position={[-0.22, 0.22, 0.83]} scale={[1, 1.15, 0.6]}>
        <sphereGeometry args={[0.055, 32, 32]} />
        <meshStandardMaterial color="#2b2e3b" roughness={0.25} />
      </mesh>
      <mesh position={[0.22, 0.22, 0.83]} scale={[1, 1.15, 0.6]}>
        <sphereGeometry args={[0.055, 32, 32]} />
        <meshStandardMaterial color="#2b2e3b" roughness={0.25} />
      </mesh>

      {/* Single quiet sparkle per eye */}
      <mesh position={[-0.185, 0.26, 0.86]} scale={[0.7, 0.7, 0.5]}>
        <sphereGeometry args={[0.016, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.255, 0.26, 0.86]} scale={[0.7, 0.7, 0.5]}>
        <sphereGeometry args={[0.016, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      <Smile />
    </group>
  );
}

function Scene({ pointer }: { pointer: Pointer }) {
  return (
    <>
      <ambientLight intensity={0.55} />
      {/* Key studio light — crisp, warm-white */}
      <directionalLight position={[4, 6, 5]} intensity={2.2} />
      {/* Cool soft fill from the left */}
      <directionalLight position={[-4, 1, 4]} intensity={0.6} color="#e8eefc" />
      {/* Brand blue rim from behind for depth */}
      <directionalLight position={[-3, 4, -5]} intensity={1.25} color="#9db8ff" />
      <directionalLight position={[3, 2, -4]} intensity={0.45} color="#c6d8ff" />
      {/* Inner glow + iridescent tints */}
      <pointLight position={[0, 0.4, 1.1]} intensity={0.55} color="#ffffff" />
      <pointLight position={[-2.5, 1.2, 2]} intensity={0.4} color="#dbe7ff" />
      <pointLight position={[2.6, -0.4, 1.9]} intensity={0.32} color="#fff1e6" />
      {/* Warm front kiss-light to lift the face */}
      <pointLight position={[0, -0.2, 2.4]} intensity={0.32} color="#ffffff" />
      <Blob pointer={pointer} />
      <ContactShadows
        position={[0, -1.28, 0]}
        opacity={0.22}
        scale={7}
        blur={2.9}
        far={2.8}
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
          <radialGradient id="staticMascotG" cx="0.36" cy="0.28" r="0.95">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.5" stopColor="#f4f7fd" />
            <stop offset="0.85" stopColor="#e3eaf7" />
            <stop offset="1" stopColor="#c9d7ee" />
          </radialGradient>
          <radialGradient id="staticMascotCore" cx="0.45" cy="0.5" r="0.6">
            <stop offset="0" stopColor="#e7eeff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#e7eeff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Soft inner core for depth */}
        <ellipse cx="32" cy="36" rx="15" ry="12" fill="url(#staticMascotCore)" />
        {/* Droplet body */}
        <path
          d="M32 9 C 39.5 9 48 20.5 48 33 A 16 16 0 1 1 16 33 C 16 20.5 24.5 9 32 9 Z"
          fill="url(#staticMascotG)"
        />
        {/* Blue underside glow — a hint of the brand colour */}
        <ellipse cx="32" cy="47.5" rx="14" ry="4.5" fill="#c6d6f6" opacity="0.5" />
        <ellipse cx="24" cy="15" rx="5.5" ry="3" fill="#ffffff" opacity="0.9" />
        {/* Small friendly smile — white with a soft shadow so it reads */}
        <path
          d="M28.6 37.4c2 1.6 4.8 1.6 6.8 0"
          stroke="#9fb4e0"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
          opacity="0.8"
        />
        <path
          d="M28.6 37.4c2 1.6 4.8 1.6 6.8 0"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Tiny minimalist eyes with a quiet sparkle */}
        <ellipse cx="27.2" cy="30.5" rx="1.6" ry="1.9" fill="#2b2e3b" />
        <ellipse cx="36.8" cy="30.5" rx="1.6" ry="1.9" fill="#2b2e3b" />
        <circle cx="27.8" cy="29.7" r="0.55" fill="#ffffff" />
        <circle cx="37.4" cy="29.7" r="0.55" fill="#ffffff" />
      </svg>
    </div>
  );
}

/**
 * The Achievo mascot — an abstract AI entity. A translucent white jelly
 * droplet with a smooth, unique silhouette, tiny minimalist eyes and a small
 * friendly smile. It floats calmly, leans gently toward the pointer, and
 * glows with a subtle blue rim. Falls back to a static SVG when WebGL is
 * unavailable.
 */
export function BlobMascot({ className = "" }: { className?: string }) {
  const pointer = useRef({ x: 0, y: 0 });
  const [webgl] = useState(() => supportsWebGL());

  return (
    <div
      className={`relative ${className}`}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        pointer.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.current.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      }}
      onPointerLeave={() => {
        pointer.current = { x: 0, y: 0 };
      }}
    >
      {webgl ? (
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.5, 6.4], fov: 24 }}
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
      {/* Soft blue-tinted ground glow beneath the mascot */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-1 left-1/2 h-6 w-2/3 -translate-x-1/2 rounded-[100%] bg-[#a9c2ff]/25 blur-2xl"
      />
    </div>
  );
}
