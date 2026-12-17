'use client';

import { catalogModelUrl } from '../../lib/models/catalogUrls';
import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

function applyDragonMaterial(material: THREE.Material) {
  if (!(material instanceof THREE.MeshStandardMaterial)) return material;

  // Preserve the baked paint on the eyes, horns, scales and wing membranes.
  if (material.name === 'Dragon Red Metal') {
    material.metalness = 0.4;
    material.roughness = 0.3;
  }

  material.needsUpdate = true;
  return material;
}

export function RedMetalDragon({ autoRotate = true }: { autoRotate?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const reduceMotion = useRef(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { reduceMotion.current = preference.matches; };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);
  const { scene } = useGLTF(catalogModelUrl('/models/red-metal-dragon.glb'));
  const dragonScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);

    clone.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      object.castShadow = true;
      object.receiveShadow = true;
      object.material = Array.isArray(object.material)
        ? object.material.map((material) => applyDragonMaterial(material.clone()))
        : applyDragonMaterial(object.material.clone());
    });

    return clone;
  }, [scene]);

  useFrame((_, delta) => {
    if (autoRotate && !reduceMotion.current && group.current) group.current.rotation.y += delta * 0.18;
  });

  return (
    <group ref={group} position={[0, -0.344, 0]} rotation={[0, 0.66, 0]}>
      <primitive object={dragonScene} />
    </group>
  );
}

useGLTF.preload(catalogModelUrl('/models/red-metal-dragon.glb'));
