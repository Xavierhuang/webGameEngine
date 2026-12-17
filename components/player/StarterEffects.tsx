'use client';

import { useFrame } from '@react-three/fiber';
import { useRef, useEffect, type RefObject } from 'react';
import * as THREE from 'three';
import type { RuntimeWorld } from '@/lib/runtime/interpreter';
import type { PlatformSurface } from '@/lib/player/platformerWorld';
import type { TurboRun } from '@/lib/player/turboRun';
import type { ParticleController } from './ParticleField';

export function StarterEffects({ player, velocity, surfaces, race, particles, world, still }: {
  player: RefObject<THREE.Vector3 | null>;
  velocity: RefObject<{x: number; z: number}>;
  surfaces: PlatformSurface[];
  race?: TurboRun;
  particles: RefObject<ParticleController | null>;
  world: RuntimeWorld;
  still: boolean;
}) {
  const shadow = useRef<THREE.Mesh>(null);
  const aim = useRef(new THREE.Vector3());
  const target = useRef(new THREE.Vector3());
  const ready = useRef(false);
  const finish = useRef(0);
  const trail = useRef<string | null>(null);

  useEffect(() => {
    const controller = particles.current;
    return () => {
      controller?.remove('race-dust');
      controller?.remove('win-left');
      controller?.remove('win-right');
    };
  }, [particles]);

  useFrame(({ camera }, delta) => {
    const p = player.current;
    if (!p) return;
    const outcome = world.gameOutcome().state;
    const v = velocity.current;
    const speed = Math.hypot(v.x, v.z);
    const moving = world.started && outcome === 'playing' && speed > .05;
    let ground = -Infinity;
    for (const s of surfaces) {
      if (p.x >= s.minX && p.x <= s.maxX && p.z >= s.minZ && p.z <= s.maxZ
        && p.y >= s.topY - .1) ground = Math.max(ground, s.topY);
    }
    if (shadow.current) {
      shadow.current.visible = Number.isFinite(ground);
      if (shadow.current.visible) {
        shadow.current.position.set(p.x, ground + .052, p.z);
        shadow.current.scale.setScalar(Math.max(.25, 1 - (p.y - ground) * .19));
      }
    }
    const controller = particles.current;
    if (!still && outcome === 'won') {
      if (!finish.current) {
        controller?.burst('win-left', 'confetti', [p.x - 2, p.y + 1.5, p.z]);
        controller?.burst('win-right', 'confetti', [p.x + 2, p.y + 1.5, p.z]);
      }
      finish.current = Math.min(1, finish.current + delta * .8);
    }
    if (race && controller) {
      const preset = !still && moving && p.y - ground < .15 ? race.remaining > 0 ? 'magic' : 'smoke' : null;
      if (preset !== trail.current) {
        controller.setTrail('race-dust', preset);
        controller.setSize('race-dust', preset === 'magic' ? .95 : .34);
        controller.setAmount('race-dust', preset === 'magic' ? 1 : .46);
        trail.current = preset;
      }
      if (preset) controller.updatePosition('race-dust', [p.x - v.x / speed * .48, p.y + .09, p.z - v.z / speed * .48]);
    }

    const cinematic = still ? 0 : finish.current;
    const lead = still || !moving ? 0 : THREE.MathUtils.clamp(v.x * .24, -1.65, 1.65);
    const focus = aim.current;
    target.current.set(p.x + lead, p.y + .55, p.z * .72);
    focus.lerp(target.current, ready.current && !still ? 1 - Math.exp(-9 * delta) : 1);
    target.current.set(focus.x + cinematic * 1.8, focus.y + (race ? 4.8 : 4.1) - cinematic,
      focus.z + (race ? 7.3 : 8.4) - cinematic * 2.6);
    camera.position.copy(target.current);
    camera.lookAt(focus);
    ready.current = true;
  });

  return <mesh ref={shadow} visible={false} rotation={[-Math.PI / 2, 0, 0]} raycast={() => {}}>
    <circleGeometry args={[.51, 24]} />
    <meshBasicMaterial color="#10072b" transparent opacity={.29} depthWrite={false} />
  </mesh>;
}
