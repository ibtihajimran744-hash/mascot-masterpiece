import { ContactShadows, MeshTransmissionMaterial } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Pointer = RefObject<{ x: number; y: number }>;

/** Gentle smile — a soft white tube bent into a calm arc. It is slightly
 *  emissive so it glows softly through the translucent jelly, like a smile
 *  carved into the material itself. */
function Smile() {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, -0.09, 0.92),
      new THREE.Vector3(-0.1, -0.16, 0.95),
      new THREE.Vector3(0, -0.185, 0.96),
      new THREE.Vector3(0.1, -0.16, 0.95),
      new THREE.Vector3(0.2, -0.09, 0.92),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.02, 12, false);
  }, []);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color="#ffffff"
        emissive="#ffffff"
        emissiveIntensity={0.5}
        roughness={0.15}
      />
    </mesh>
  );
}

/**
 * Cloud silhouette — a softly squashed main body with rounded lobes merged
 * into a single mesh, then given a subtle organic displacement so the shape
 * feels handcrafted rather than geometric.
 */
function buildCloudGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (
    radius: number,
    x: number,
    y: number,
    z: number,
    segments: number,
  ) => {
    const sphere = new THREE.SphereGeometry(radius, segments, segments);
    sphere.translate(x, y, z);
    parts.push(sphere.toNonIndexed());
  };

  add(1, 0, 0, 0, 80); // main body
  add(0.6, 0, 0.72, 0.05, 56); // top crown
  add(0.46, -0.74, 0.3, 0.05, 48); // left cheek
  add(0.44, 0.76, 0.34, -0.05, 48); // right cheek
  add(0.36, -0.44, 0.88, 0.02, 40); // upper-left
  add(0.34, 0.5, 0.84, 0.03, 40); // upper-right
  add(0.32, -0.98, -0.08, 0.08, 40); // lower-left
  add(0.3, 0.97, 0.02, -0.06, 40); // lower-right

  const merged = mergeGeometries(parts);
  if (!merged) throw new Error("Failed to build cloud geometry");

  // Organic radial displacement — gives the silhouette sculpted, soft volume.
  const position = merged.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const n =
      Math.sin(v.x * 4.2 + 1.6) *
      Math.cos(v.y * 3.4 + 0.5) *
      Math.sin(v.z * 5.3 + 2.2);
    v.multiplyScalar(1 + n * 0.028);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  position.needsUpdate = true;
  merged.computeVertexNormals();
  return merged;
}

function Blob({ pointer }: { pointer: Pointer }) {
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(() => buildCloudGeometry(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    const px = pointer.current.x;
    const py = pointer.current.y;

    g.rotation.y = THREE.MathUtils.lerp(
      g.rotation.y,
      px * 0.32 + Math.sin(t * 0.28) * 0.16,
      0.05,
    );
    g.rotation.x = THREE.MathUtils.lerp(
      g.rotation.x,
      -py * 0.2 + Math.sin(t * 0.42) * 0.03,
      0.05,
    );
    // A gentle head tilt for personality.
    g.rotation.z = THREE.MathUtils.lerp(
      g.rotation.z,
      Math.sin(t * 0.6) * 0.025,
      0.04,
    );
    g.position.y = Math.sin(t * 1.0) * 0.075;

    // Marshmallow "breathe" — a soft, jelly-like squash and stretch.
    const breathe = Math.sin(t * 1.5);
    g.scale.set(1.06 + breathe * 0.014, 1 + breathe * 0.024, 0.9 + breathe * 0.012);
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry}>
        <MeshTransmissionMaterial
          samples={8}
          resolution={512}
          transmission={1}
          roughness={0.08}
          thickness={1.05}
          ior={1.33}
          chromaticAberration={0.025}
          anisotropicBlur={0.12}
          distortion={0.14}
          distortionScale={0.4}
          temporalDistortion={0.05}
          attenuationDistance={4.2}
          attenuationColor="#eef2ff"
          color="#ffffff"
          iridescence={0.45}
          iridescenceIOR={1.35}
          iridescenceThicknessRange={[100, 420]}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Soft inner core — gives the jelly real volumetric depth. */}
      <mesh position={[0, -0.06, 0.05]} scale={0.55}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshStandardMaterial
          color="#e3ecff"
          emissive="#dbe7ff"
          emissiveIntensity={0.25}
          roughness={0.6}
          transparent
          opacity={0.5}
        />
      </mesh>

      {/* Eyes — round, softly dark, placed low and close for a friendly face */}
      <mesh position={[-0.27, 0.14, 0.94]} scale={[1, 1.22, 0.65]}>
        <sphereGeometry args={[0.08, 32, 32]} />
        <meshStandardMaterial color="#2b2e3b" roughness={0.25} />
      </mesh>
      <mesh position={[0.27, 0.14, 0.94]} scale={[1, 1.22, 0.65]}>
        <sphereGeometry args={[0.08, 32, 32]} />
        <meshStandardMaterial color="#2b2e3b" roughness={0.25} />
      </mesh>

      {/* Eye sparkles — one bright, one tiny, for a lively gaze */}
      <mesh position={[-0.215, 0.2, 1.01]} scale={[0.8, 0.8, 0.5]}>
        <sphereGeometry args={[0.026, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.325, 0.2, 1.01]} scale={[0.8, 0.8, 0.5]}>
        <sphereGeometry args={[0.026, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.31, 0.1, 0.99]} scale={[0.5, 0.5, 0.4]}>
        <sphereGeometry args={[0.011, 12, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.225, 0.1, 0.99]} scale={[0.5, 0.5, 0.4]}>
        <sphereGeometry args={[0.011, 12, 12]} />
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
      <directionalLight position={[4, 6, 5]} intensity={2.3} />
      {/* Cool soft fill from the left */}
      <directionalLight position={[-4, 1, 4]} intensity={0.6} color="#e8eefc" />
      {/* Brand blue rim from behind for depth */}
      <directionalLight position={[-3, 4, -5]} intensity={1.3} color="#9db8ff" />
      <directionalLight position={[3, 2, -4]} intensity={0.5} color="#c6d8ff" />
      {/* Inner glow + iridescent tints */}
      <pointLight position={[0, 0.4, 1.1]} intensity={0.6} color="#ffffff" />
      <pointLight position={[-2.5, 1.2, 2]} intensity={0.42} color="#dbe7ff" />
      <pointLight position={[2.6, -0.4, 1.9]} intensity={0.34} color="#fff1e6" />
      {/* Warm front kiss-light to lift the face */}
      <pointLight position={[0, -0.2, 2.4]} intensity={0.35} color="#ffffff" />
      <Blob pointer={pointer} />
      <ContactShadows
        position={[0, -1.28, 0]}
        opacity={0.22}
        scale={7.5}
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
          <radialGradient id="staticMascotG" cx="0.35" cy="0.26" r="0.95">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.5" stopColor="#f4f7fd" />
            <stop offset="0.85" stopColor="#e3eaf7" />
            <stop offset="1" stopColor="#c9d7ee" />
          </radialGradient>
          <radialGradient id="staticMascotCore" cx="0.45" cy="0.42" r="0.7">
            <stop offset="0" stopColor="#e7eeff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#e7eeff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Soft inner core for depth */}
        <ellipse cx="32" cy="36" rx="16" ry="14" fill="url(#staticMascotCore)" />
        <g fill="url(#staticMascotG)">
          <ellipse cx="32" cy="34" rx="20.5" ry="18" />
          <circle cx="32" cy="15" r="10.5" />
          <circle cx="20.5" cy="23" r="8.5" />
          <circle cx="43.5" cy="23" r="8" />
          <circle cx="12.5" cy="33" r="6.5" />
          <circle cx="51.5" cy="33" r="6" />
        </g>
        {/* Blue underside glow — a hint of the brand colour */}
        <ellipse cx="32" cy="48" rx="15" ry="5" fill="#c6d6f6" opacity="0.55" />
        <ellipse cx="24" cy="13" rx="6" ry="3.5" fill="#ffffff" opacity="0.9" />
        {/* Soft shadow under the smile so the white reads on the white body */}
        <path
          d="M28.4 39.6c2.3 2 5 2 7.2 0"
          stroke="#9fb4e0"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
          opacity="0.8"
        />
        <path
          d="M28.4 39.6c2.3 2 5 2 7.2 0"
          stroke="#ffffff"
          strokeWidth="1.7"
          strokeLinecap="round"
          fill="none"
        />
        {/* Friendly eyes with bright highlights */}
        <ellipse cx="25" cy="30" rx="2.2" ry="2.8" fill="#2b2e3b" />
        <ellipse cx="38.5" cy="30" rx="2.2" ry="2.8" fill="#2b2e3b" />
        <circle cx="25.8" cy="28.8" r="0.9" fill="#ffffff" />
        <circle cx="39.3" cy="28.8" r="0.9" fill="#ffffff" />
        <circle cx="24.2" cy="31.2" r="0.35" fill="#ffffff" opacity="0.9" />
        <circle cx="37.7" cy="31.2" r="0.35" fill="#ffffff" opacity="0.9" />
      </svg>
    </div>
  );
}

/**
 * The floating Achievo mascot — a translucent white jelly cloud with a soft
 * white smile, round friendly eyes and a gentle bob. Leans toward the
 * pointer and glows with a subtle blue rim. Falls back to a static SVG when
 * WebGL is unavailable.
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
