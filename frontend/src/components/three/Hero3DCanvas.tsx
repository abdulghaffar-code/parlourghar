"use client";

import { useRef, useMemo, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// ─── Mouse tracker ──────────────────────────────────────────────────────────
const mouseState = { x: 0, y: 0 };

function MouseTracker() {
  const { gl } = useThree();
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      mouseState.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseState.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    gl.domElement.addEventListener("mousemove", handler);
    return () => gl.domElement.removeEventListener("mousemove", handler);
  }, [gl]);
  return null;
}

// ─── Stylized Salon Chair built from primitives ────────────────────────────

function SalonChair() {
  const groupRef = useRef<THREE.Group>(null);
  const floatRef = useRef<THREE.Group>(null);
  const animTime = useRef(0);

  useFrame((state, delta) => {
    animTime.current += delta;

    // Gentle floating (independent of mouse)
    if (floatRef.current) {
      floatRef.current.position.y = Math.sin(animTime.current * 0.6) * 0.15;
    }

    // Mouse-driven rotation with smooth lerp
    if (groupRef.current) {
      const targetRotY = mouseState.x * 0.4;
      const targetRotX = mouseState.y * 0.2;
      groupRef.current.rotation.y += (targetRotY - groupRef.current.rotation.y) * 0.04;
      groupRef.current.rotation.x += (targetRotX - groupRef.current.rotation.x) * 0.04;
    }
  });

  // Rose gold metallic material
  const chairMat = useMemo(
    () => ({
      color: "#B76E79",
      metalness: 0.65,
      roughness: 0.2,
      transparent: true,
      opacity: 0.92,
    }),
    []
  );

  const darkMat = useMemo(
    () => ({
      color: "#2C2C2C",
      metalness: 0.4,
      roughness: 0.5,
    }),
    []
  );

  const warmMat = useMemo(
    () => ({
      color: "#F4E1D2",
      metalness: 0.1,
      roughness: 0.6,
    }),
    []
  );

  const glowMat = useMemo(
    () => ({
      color: "#E88292",
      emissive: "#E88292",
      emissiveIntensity: 0.15,
      metalness: 0.3,
      roughness: 0.3,
    }),
    []
  );

  return (
    <group ref={groupRef}>
      <MouseTracker />
      <group ref={floatRef}>
        {/* ── Base plate ── */}
        <mesh position={[0, -0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.9, 1.0, 0.08, 32]} />
          <meshPhysicalMaterial {...darkMat} />
        </mesh>

        {/* ── Decorative ring on base ── */}
        <mesh position={[0, -0.74, 0]}>
          <torusGeometry args={[0.85, 0.035, 16, 48]} />
          <meshPhysicalMaterial {...glowMat} />
        </mesh>

        {/* ── Central pole ── */}
        <mesh position={[0, -0.3, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 1.0, 16]} />
          <meshPhysicalMaterial {...darkMat} />
        </mesh>

        {/* ── Seat cushion ── */}
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.65, 0.7, 0.25, 32]} />
          <meshPhysicalMaterial {...chairMat} />
        </mesh>

        {/* ── Seat top trim ── */}
        <mesh position={[0, 0.32, 0]}>
          <cylinderGeometry args={[0.62, 0.65, 0.04, 32]} />
          <meshPhysicalMaterial {...warmMat} />
        </mesh>

        {/* ── Backrest support pole ── */}
        <mesh position={[0, 0.65, -0.45]}>
          <cylinderGeometry args={[0.04, 0.05, 0.8, 12]} />
          <meshPhysicalMaterial {...darkMat} />
        </mesh>

        {/* ── Backrest cushion ── */}
        <mesh position={[0, 0.95, -0.55]} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[0.6, 0.5, 0.12]} />
          <meshPhysicalMaterial {...chairMat} />
        </mesh>

        {/* ── Backrest top curve ── */}
        <mesh position={[0, 1.18, -0.55]} rotation={[0.2, 0, 0]}>
          <sphereGeometry args={[0.3, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial {...chairMat} />
        </mesh>

        {/* ── Left armrest ── */}
        <group position={[-0.65, 0.35, 0]}>
          {/* armrest pad */}
          <mesh position={[0, 0.08, -0.25]}>
            <boxGeometry args={[0.08, 0.04, 0.2]} />
            <meshPhysicalMaterial {...warmMat} />
          </mesh>
          {/* armrest support */}
          <mesh position={[0, -0.08, -0.25]}>
            <cylinderGeometry args={[0.025, 0.03, 0.2, 8]} />
            <meshPhysicalMaterial {...darkMat} />
          </mesh>
        </group>

        {/* ── Right armrest ── */}
        <group position={[0.65, 0.35, 0]}>
          <mesh position={[0, 0.08, -0.25]}>
            <boxGeometry args={[0.08, 0.04, 0.2]} />
            <meshPhysicalMaterial {...warmMat} />
          </mesh>
          <mesh position={[0, -0.08, -0.25]}>
            <cylinderGeometry args={[0.025, 0.03, 0.2, 8]} />
            <meshPhysicalMaterial {...darkMat} />
          </mesh>
        </group>

        {/* ── Decorative rose gold sphere on top of backrest ── */}
        <mesh position={[0, 1.38, -0.55]}>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshPhysicalMaterial color="#E88292" emissive="#E88292" emissiveIntensity={0.3} metalness={0.8} roughness={0.1} />
        </mesh>

        {/* ── Small glowing orbs around the chair ── */}
        {[-0.5, 0.5].map((x, i) => (
          <mesh key={i} position={[x * 1.1, 0.1, 0.8]}>
            <sphereGeometry args={[0.03, 12, 12]} />
            <meshPhysicalMaterial color="#F4E1D2" emissive="#F4E1D2" emissiveIntensity={0.5} transparent opacity={0.7} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ─── Shimmering octahedron gem ──────────────────────────────────────────────

function FloatingGem({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.3;
      meshRef.current.rotation.y += 0.005;
      meshRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.15) * 0.1;
      meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.3;
    }
    if (glowRef.current && meshRef.current) {
      glowRef.current.rotation.copy(meshRef.current.rotation);
    }
  });

  return (
    <group position={position} scale={0.5}>
      <mesh ref={glowRef} scale={1.8}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#B76E79" transparent opacity={0.08} side={THREE.BackSide} />
      </mesh>
      <mesh ref={meshRef}>
        <octahedronGeometry args={[1, 0]} />
        <meshPhysicalMaterial
          color="#B76E79"
          metalness={0.7}
          roughness={0.15}
          transparent
          opacity={0.9}
          emissive="#E88292"
          emissiveIntensity={0.2}
          envMapIntensity={1.5}
          clearcoat={0.4}
        />
      </mesh>
    </group>
  );
}

// ─── Orbiting rings ─────────────────────────────────────────────────────────

function OrbitalRings() {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (ringRef.current) {
      ringRef.current.rotation.x = Math.sin(Date.now() * 0.0003) * 0.5;
      ringRef.current.rotation.y += 0.01;
      ringRef.current.rotation.z += 0.005;
    }
  });

  return (
    <group position={[0, 0.6, -1.2]} scale={0.6}>
      <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[1.8, 0.02, 16, 48]} />
        <meshPhysicalMaterial color="#E88292" transparent opacity={0.25} emissive="#E88292" emissiveIntensity={0.15} />
      </mesh>
    </group>
  );
}

// ─── Small orbiting particles ──────────────────────────────────────────────

function OrbitingParticles() {
  const count = 30;
  const particlesRef = useRef<THREE.Points>(null);

  useFrame(() => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y += 0.005;
      particlesRef.current.rotation.x = Math.sin(Date.now() * 0.0001) * 0.15;
    }
  });

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 3.0 + Math.random() * 0.8;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 1.5;
      pos[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return pos;
  }, []);

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute args={[positions, 3]} attach="attributes-position" count={count} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.04} color="#F4E1D2" transparent opacity={0.5} sizeAttenuation />
    </points>
  );
}

// ─── Environment glow particles ────────────────────────────────────────────

function BackgroundGlow() {
  const count = 40;
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 2;
    }
    return pos;
  }, []);

  const ref = useRef<THREE.Points>(null);
  useFrame(() => {
    if (ref.current) {
      ref.current.rotation.y += 0.0005;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute args={[positions, 3]} attach="attributes-position" count={count} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.04} color="#B76E79" transparent opacity={0.15} sizeAttenuation blending={THREE.AdditiveBlending} />
    </points>
  );
}

// ─── Exported component ────────────────────────────────────────────────────

interface Hero3DCanvasProps {
  className?: string;
}

export function Hero3DCanvas({ className = "" }: Hero3DCanvasProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <Canvas
        camera={{ position: [0, 0.3, 4.5], fov: 40 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.25} />
        <pointLight position={[4, 5, 4]} intensity={0.5} color="#B76E79" />
        <pointLight position={[-4, -2, 3]} intensity={0.35} color="#E88292" />
        <pointLight position={[0, -4, 2]} intensity={0.25} color="#F4E1D2" />
        <pointLight position={[0, 3, -3]} intensity={0.3} color="#E88292" />

        <SalonChair />
        <FloatingGem position={[2.5, 0.8, 0.5]} />
        <OrbitalRings />
        <OrbitingParticles />
        <BackgroundGlow />
      </Canvas>
    </div>
  );
}
