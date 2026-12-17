'use client';

/**
 * Sky Steps flagship decoration: floating stars, the pulsing portal, fog, and
 * the bounded look-ahead camera. Purely presentational; gameplay stays in
 * GamePlayer.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GameObject } from '../../types/game';
import { CAMERA } from '../../lib/constants/game';
import { playerPositionForObject } from '../../lib/player/objectPlacement';

// Per-frame scratch vectors; useFrame callbacks run one at a time.
const SCRATCH_FOLLOW_OFFSET = new THREE.Vector3(...CAMERA.FOLLOW_OFFSET);
const SCRATCH_CAMERA_TARGET = new THREE.Vector3();

// The top plane is also the collision surface. Keep every layer beneath it
// and inside its footprint so that the visible edges match each jump.
export function SkyStepBase({ width, depth }: { width: number; depth: number }) {
  return (
    <group scale={[width, 1, depth]}>
      <mesh position={[0, -0.105, 0]}>
        <boxGeometry args={[1, 0.2, 1]} />
        <meshStandardMaterial color="#62dafa" />
      </mesh>
      <mesh position={[0, -0.34, 0]}>
        <boxGeometry args={[0.99, 0.28, 0.96]} />
        <meshStandardMaterial color="#4864ee" />
      </mesh>
      <mesh position={[0, -0.56, 0]}>
        <boxGeometry args={[0.95, 0.16, 0.84]} />
        <meshStandardMaterial color="#574bbd" />
      </mesh>
      {[-0.45, 0.45].map((x) => (
        <mesh position={[x, -0.33, 0]} key={x}>
          <boxGeometry args={[0.025, 0.3, 0.98]} />
          <meshStandardMaterial color="#ffd83e" />
        </mesh>
      ))}
    </group>
  );
}

function DistantIsland({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <group position={[x, y, -9]} scale={size}>
      <mesh position={[0, -1.7, 0]}>
        <cylinderGeometry args={[2.1, 0.18, 3, 7]} />
        <meshStandardMaterial color="#93629c" flatShading />
      </mesh>
      <mesh>
        <cylinderGeometry args={[2, 2.15, 0.42, 7]} />
        <meshStandardMaterial color="#8bcd52" flatShading />
      </mesh>
      {[-0.72, 0.58].map((offset) => (
        <group key={offset} position={[offset, 0.18, 0]} scale={offset < 0 ? 1 : 0.72}>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.14, 0.18, 0.7, 6]} />
            <meshStandardMaterial color="#8f5739" />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <coneGeometry args={[0.86, 2, 7]} />
            <meshStandardMaterial color="#17a777" flatShading />
          </mesh>
          <mesh position={[0, 2.05, 0]}>
            <coneGeometry args={[0.64, 1.78, 7]} />
            <meshStandardMaterial color="#4ec76e" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Purely visual Sky Steps decoration; no child here is registered with the runtime. */
export function SkyStepsWorldPresentation({
  objects,
  legacyGround,
  reducedMotion,
  collectedStarNames,
}: {
  objects: GameObject[];
  legacyGround: boolean;
  reducedMotion: boolean;
  collectedStarNames: string[];
}) {
  const stars = objects.filter((object) => object.type === 'collectible' && /star/i.test(object.name) && !collectedStarNames.includes(object.name));
  const portal = objects.find((object) => /sky portal/i.test(object.name));
  return (
    <>
      <fog attach="fog" args={['#bae6fd', 12, 32]} />
      <DistantIsland x={-4} y={1} size={0.76} />
      <DistantIsland x={8} y={-1} size={1.35} />
      <DistantIsland x={19} y={2} size={0.8} />
      <DistantIsland x={31} y={1} size={1.2} />
      <DistantIsland x={44} y={5} size={0.85} />
      {!reducedMotion && stars.map((star) => (
        <SkyStepsStarDecoration key={star.id} position={playerPositionForObject(star, legacyGround)} />
      ))}
      {!reducedMotion && portal && (
        <SkyStepsPortalDecoration position={playerPositionForObject(portal, legacyGround)} />
      )}
    </>
  );
}

function SkyStepsStarDecoration({ position }: { position: [number, number, number] }) {
  const visualRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!visualRef.current) return;
    visualRef.current.position.y = 0.11 * Math.sin(state.clock.elapsedTime * 2.4);
    visualRef.current.rotation.y = state.clock.elapsedTime * 1.7;
  });
  return (
    <group position={position} renderOrder={2}>
      <group ref={visualRef}>
        <mesh scale={0.27}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#facc15" emissive="#f59e0b" emissiveIntensity={1.5} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

function SkyStepsPortalDecoration({ position }: { position: [number, number, number] }) {
  const visualRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!visualRef.current) return;
    const pulse = 1 + 0.08 * Math.sin(state.clock.elapsedTime * 2);
    visualRef.current.rotation.y = state.clock.elapsedTime * 0.45;
    visualRef.current.scale.setScalar(pulse);
  });
  return (
    <group position={position} renderOrder={2}>
      <group ref={visualRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.58, 0.06, 10, 32]} />
          <meshStandardMaterial color="#a855f7" emissive="#7e22ce" emissiveIntensity={1.7} roughness={0.22} />
        </mesh>
      </group>
    </group>
  );
}

export function SkyStepsCameraPresentation({
  camera,
  portalX,
  characterPositionRef,
  characterVelocityRef,
  landingBumpRef,
  won,
  reducedMotion,
}: {
  camera: THREE.Camera;
  portalX?: number;
  characterPositionRef: React.MutableRefObject<THREE.Vector3 | null>;
  characterVelocityRef: React.MutableRefObject<{ x: number; z: number }>;
  landingBumpRef: React.MutableRefObject<number>;
  won: boolean;
  reducedMotion: boolean;
}) {
  const wasWonRef = useRef(false);
  const winEmphasisRef = useRef(0);
  useFrame((_, delta) => {
    const characterPosition = characterPositionRef.current;
    if (!characterPosition) return;
    const velocity = characterVelocityRef.current;
    const lookAhead = reducedMotion ? 0 : THREE.MathUtils.clamp(velocity.x * 0.16, -0.65, 0.65);
    if (!reducedMotion && landingBumpRef.current > 0) landingBumpRef.current = Math.max(0, landingBumpRef.current - delta * 3.5);
    if (!reducedMotion && won && !wasWonRef.current) winEmphasisRef.current = 1;
    wasWonRef.current = won;
    if (!reducedMotion && winEmphasisRef.current > 0) winEmphasisRef.current = Math.max(0, winEmphasisRef.current - delta * 1.8);
    const landingLift = reducedMotion ? 0 : landingBumpRef.current * 0.13;
    const winLift = reducedMotion ? 0 : winEmphasisRef.current * 0.28;
    const target = SCRATCH_CAMERA_TARGET.copy(SCRATCH_FOLLOW_OFFSET).add(characterPosition);
    // Frame the next landing and star even before the player starts moving.
    // Ease the offset back to centre as they reach the last platform.
    const routeOffset = portalX == null ? 0 : THREE.MathUtils.clamp(portalX - characterPosition.x, -4.4, 4.4);
    target.x += routeOffset + lookAhead;
    target.y += landingLift + winLift;
    camera.position.lerp(target, Math.min(1, delta * CAMERA.FOLLOW_LERP_SPEED));
    camera.lookAt(characterPosition.x + routeOffset + lookAhead * 0.65, characterPosition.y + 1.3 + winLift * 0.3, characterPosition.z);
  });
  return null;
}
