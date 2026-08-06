import { ContactShadows, MeshTransmissionMaterial } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";

type Pointer = RefObject<{ x: number; y: number }>;

/** Small smiling arc, modelled as a tube along a gentle curve. */
function Smile() {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.17, -0.11, 0.9),
      new THREE.Vector3(-0.08, -0.18, 0.92),
      new THREE.Vector3(0, -0.2, 0.92),
      new THREE.Vector3(0.08, -0.18, 0.92),
      new THREE.Vector3(0.17, -0.11, 0.9),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.017, 10, false);
  }, []);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color="#151516" roughness={0.35} />
    </mesh>
  );
}

/**
 * The Achievo mascot — a frosted-glass "jelly" blob with a minimal face.
 * Organic, slightly asymmetrical silhouette, soft studio lighting, subtle
 * iridescent tints and a gentle float.
 */
function Blob({ pointer }: { pointer: Pointer }) {
  const group = useRef<THREE.Group>(null);

  // Slightly displace the sphere so the silhouette feels organic rather
  // than perfectly round, while staying symmetric overall.
  const geometry = useMemo(() => {
    const geo = new THREE.SphereGeometry(1, 144, 144);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n =
        Math.sin(v.x * 4.3 + 1.7) *
        Math.cos(v.y * 3.6 + 0.4) *
        Math.sin(v.z * 5.1 + 2.1);
      const r = 1 + n * 0.03;
      v.multiplyScalar(r);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    const px = pointer.current.x;
    const py = pointer.current.y;
    g.rotation.y = THREE.MathUtils.lerp(
      g.rotation.y,
      px * 0.3 + Math.sin(t * 0.32) * 0.18,
      0.05,
    );
    g.rotation.x = THREE.MathUtils.lerp(
      g.rotation.x,
      -py * 0.2 + Math.sin(t * 0.5) * 0.03,
      0.05,
    );
    g.position.y = Math.sin(t * 1.05) * 0.075;
  });

  return (
    <group ref={group} scale={[1, 1.05, 0.95]}>
      <mesh geometry={geometry}>
        <MeshTransmissionMaterial
          samples={6}
          resolution={512}
          transmission={1}
          roughness={0.08}
          thickness={0.6}
          ior={1.35}
          chromaticAberration={0.02}
          anisotropicBlur={0.12}
          distortion={0.15}
          distortionScale={0.4}
          temporalDistortion={0.05}
          attenuationDistance={4}
          attenuationColor="#ffffff"
          color="#ffffff"
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>
      {/* Eyes — sunk just under the surface for the "jelly" look */}
      <mesh position={[-0.31, 0.17, 0.88]} scale={[1, 1.35, 0.7]}>
        <sphereGeometry args={[0.09, 32, 32]} />
        <meshStandardMaterial color="#151516" roughness={0.35} />
      </mesh>
      <mesh position={[0.31, 0.17, 0.88]} scale={[1, 1.35, 0.7]}>
        <sphereGeometry args={[0.09, 32, 32]} />
        <meshStandardMaterial color="#151516" roughness={0.35} />
      </mesh>
      {/* Eye highlights */}
      <mesh position={[-0.26, 0.22, 0.95]} scale={[0.8, 0.8, 0.6]}>
        <sphereGeometry args={[0.024, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.35, 0.22, 0.95]} scale={[0.8, 0.8, 0.6]}>
        <sphereGeometry args={[0.024, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <Smile />
    </group>
  );
}

function Scene({ pointer }: { pointer: Pointer }) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 5]} intensity={1.7} />
      <directionalLight position={[-5, 2, 3]} intensity={0.5} color="#e8ecff" />
      {/* Soft inner glow for subsurface light */}
      <pointLight position={[0, 0.4, 0.8]} intensity={1.1} color="#ffffff" />
      {/* Faint iridescent tints */}
      <pointLight position={[-2.5, 1, 2]} intensity={0.35} color="#dbe7ff" />
      <pointLight position={[2.6, -0.5, 1.8]} intensity={0.3} color="#ffe9ef" />
      {/* Rim light */}
      <pointLight position={[-3, 3, -4]} intensity={0.7} color="#ffffff" />
      <Blob pointer={pointer} />
      <ContactShadows
        position={[0, -1.32, 0]}
        opacity={0.26}
        scale={7}
        blur={2.8}
        far={2.6}
        color="#0a0a0a"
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
      <svg viewBox="0 0 64 64" className="h-full max-h-[340px] w-auto">
        <defs>
          <radialGradient id="staticMascotG" cx="0.34" cy="0.28" r="0.85">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.55" stopColor="#f2f2f3" />
            <stop offset="1" stopColor="#d9d9dd" />
          </radialGradient>
        </defs>
        <path
          d="M32.8 5.2c6.1-.6 12.2 3 14.6 8.5 2.3 5.3 1.1 11.9-3 16.4-3.9 4.3-10.1 6.4-15.7 5.1-5.7-1.3-9.9-6.5-10.3-12.3-.4-6.1 2.7-12.4 8.1-15.2 1.9-1 4.2-1.8 6.3-2.5z"
          fill="url(#staticMascotG)"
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
    </div>
  );
}

/**
 * The floating Achievo mascot. Renders a real-time frosted-glass blob in the
 * hero, gently bobbing and leaning toward the pointer. Falls back to a
 * static SVG when WebGL is not available.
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
          camera={{ position: [0, 0.55, 6.4], fov: 24 }}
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
      {/* Soft ground glow beneath the mascot */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-1 left-1/2 h-5 w-2/3 -translate-x-1/2 rounded-[100%] bg-foreground/10 blur-xl"
      />
    </div>
  );
}
