'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PlatformSurface } from '@/lib/player/platformerWorld';

type Piece = [number, number, number, number, number, number, string, number?];
type Shape = 'block' | 'light' | 'beacon' | 'round' | 'spire' | 'drift';

function Batch({ kind, pieces, still }: { kind: Shape; pieces: Piece[]; still: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    pieces.forEach(([x, y, z, w, h, d, color, yaw], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = yaw ?? 0;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tint.set(color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [pieces]);

  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh || still) return;
    if (kind === 'drift') {
      mesh.position.x = Math.sin(clock.elapsedTime * .26) * 1.4;
      mesh.position.y = Math.sin(clock.elapsedTime * .72) * .22;
    }
    if (kind === 'beacon') {
      (mesh.material as THREE.MeshBasicMaterial).color.setScalar(.74 + .26 * Math.sin(clock.elapsedTime * 3));
    }
  });

  return <instancedMesh ref={ref} args={[undefined, undefined, pieces.length]} raycast={() => {}}>
    {kind === 'round' || kind === 'drift' ? <icosahedronGeometry args={[.5, 1]} />
      : kind === 'spire' ? <coneGeometry args={[.5, 1, 8]} /> : <boxGeometry />}
    {kind === 'light' || kind === 'beacon' ? <meshBasicMaterial toneMapped={false} />
      : <meshStandardMaterial roughness={.83} flatShading />}
  </instancedMesh>;
}

// Scenery has no collision or click targets. Group by geometry and shader so
// even the whole skyline and its lights add only a handful of draw calls.
function buildScenery(theme: string, surfaces: PlatformSurface[]) {
  const groups: Record<Shape, Piece[]> = { block: [], light: [], beacon: [], round: [], spire: [], drift: [] };
  const { block, light, beacon, round, spire, drift } = groups;
  const race = theme === 'racing', park = theme === 'pet', castle = theme === 'story';
  const sky = theme === 'platformer';
  const colors = ['#ff688a', '#ffb633', '#ffed69', '#43e2af', '#5aaaff', '#ae87ff'];
  const cyan = '#52edff', pink = '#ff58af';
  const paths = surfaces.slice(0, 32).sort((a, b) => a.minX - b.minX);
  if (!paths.length) return groups;
  const start = paths[0];
  const horizon = Math.min(...paths.map(p => p.minZ)) - 3;

  if (race) {
    for (let i = 0; i < 34; i++) {
      const x = start.minX - 14 + i * 2.5;
      const y = start.topY + 1 + (i * 17 % 13) * .42;
      const z = horizon - (i % 3) * 2.2;
      const glass = [cyan, pink, '#748aff', '#ffa978'][i % 4];
      block.push([x, y - 8, z, 2.3, 16, 2, ['#222458', '#342978', '#193664'][i % 3]],
        [x, y + .25, z, 1.35, .5, 1.26, '#272457']);
      light.push([x, y, z, 2.32, .065, 2.02, glass]);
      if (i % 3 === 0) {
        block.push([x, y + .94, z, .075, 1.3, .075, '#50388d']);
        beacon.push([x, y + 1.62, z, .14, .14, .14, pink]);
      }
      for (let row = 0; row < 11; row++) for (let c = -2; c <= 2; c++) {
        if ((row * 13 + i * 3 + c * c) % 5 < 2) continue;
        light.push([x + c * .39, y - .45 - row * .55, z + 1.01, .21, .25, .035,
          (row + c) % 3 ? glass : '#a7acff']);
      }
    }
  } else {
    for (let i = 0; i < 18; i++) {
      const x = start.minX - 12 + i * 4.4;
      const top = start.topY + (i * 7 % 5) * .85;
      const z = horizon - i % 3 * 2;
      if (park || castle) {
        round.push([x, top - 5, z - 5, 15, 12, 9, park ? '#40ba97' : '#8084d2']);
        if (castle) {
          block.push([x, top - 4, z, 2, 9, 2, '#c1c9ff'], [x, top + .54, z, 2.25, .32, 2.25, '#9482ce']);
          spire.push([x, top + 2, z, 2.65, 3, 2.65, i % 2 ? '#7046be' : '#536add']);
          light.push([x, top - .35, z + 1.01, .36, .88, .08, '#ffdf89']);
          block.push([x, top + 3.7, z, .065, 1, .065, '#915249'], [x + .47, top + 4, z, .9, .42, .06, '#f44271']);
        } else {
          block.push([x, top - 2, z, .57, 4, .57, '#925838']);
          round.push([x, top + .35, z, 3.6, 3.4, 3.6, i % 2 ? '#48c270' : '#a5d845'],
            [x + .86, top + .3, z + .65, 1.9, 2, 1.9, '#66d24a']);
        }
      }
      const y = top + (park || castle ? 4.5 : .6);
      drift.push([x, y, z - 3, 5, 1.4, 2.4, '#eefaff'], [x - .55, y + .48, z - 3, 2.8, 1.9, 2.7, '#ffffff']);
      if (!castle && !park) {
        drift.push([x + 1, y + 2.1, z - 1, 1.42, 1.76, 1.42, colors[i % colors.length]],
          [x + 1, y + 1.17, z - 1, .44, .32, .44, '#f9af57']);
      }
    }
  }

  paths.forEach((p, index) => {
    if (sky) return; // Sky Steps already has layered island bases.
    const matches = (s?: PlatformSurface) => s && s.topY === p.topY && s.minZ === p.minZ && s.maxZ === p.maxZ;
    const prev = paths[index - 1], next = paths[index + 1];
    const left = matches(prev) && prev.maxX > p.minX ? (prev.maxX + p.minX) / 2 : p.minX;
    const right = matches(next) && next.minX < p.maxX ? (next.minX + p.maxX) / 2 : p.maxX;
    const w = right - left, d = p.maxZ - p.minZ;
    if (w < 1 || d < 1 || w > 60 || d > 60) return;
    const x = (left + right) / 2, z = (p.minZ + p.maxZ) / 2, y = p.topY;
    const accent = race ? cyan : park ? '#8bd84e' : castle ? '#ffe09c' : colors[index % 6];
    block.push([x, y - .28, z, w, .54, d, race ? '#121937' : park ? '#87573a' : castle ? '#635382' : '#7852c5']);
    light.push([x, y - .14, p.maxZ + .01, w, .085, .035, accent]);
    if (race) {
      block.push([x, y - .015, z, w, .05, d, '#283350']);
      for (let a = left + .8; a < right - .5; a += 1.65) {
        for (const sign of [-1, 1]) light.push([a, y + .017, z + sign * d / 6, .9, .012, .06, '#c3daff']);
      }
      for (const edge of [p.minZ, p.maxZ]) {
        const back = edge === p.minZ;
        const color = back ? pink : cyan;
        const offset = back ? .18 : -.18;
        light.push([x, y + .025, edge + offset, w, .018, .095, color]);
        block.push([x, y + .17, edge, w, .28, .1, '#293456']);
        beacon.push([x, y + .34, edge, w, .055, .11, color]);
        for (let a = left + .25; a < right; a += 1) {
          light.push([a, y + .021, edge + offset * 2, .46, .014, .14, '#e2eeff']);
          block.push([a, y + .18, edge, .08, .45, .16, '#54608d']);
        }
      }
      for (let a = left + 1; a < right; a += 5) {
        block.push([a, y + 1.26, p.minZ, .1, 2.52, .1, '#555f93'],
          [a, y + 2.55, p.minZ + .38, .14, .12, .88, '#6b80ac']);
        light.push([a, y + 2.48, p.minZ + .54, .18, .05, .65, '#affaff']);
      }
      if (index === 0 || index === paths.length - 1) {
        const line = index === 0 ? x - 1.25 : right - 1.15;
        for (let c = 0; c < 2; c++) for (let j = 0; j < 18; j++) {
          light.push([line + c * .31, y + .021, p.minZ + (j + .5) * d / 18, .31, .012, d / 18, (j + c) % 2 ? '#eefffe' : '#10182b']);
        }
      }
      for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
        light.push([x + .5 + j * .36, y + .035, z + side * .22, .12, .012, .56, cyan, -side * .58]);
      }
    } else if (castle) {
      for (let a = left + .47; a < right - .35; a += .97) {
        for (let b = p.minZ + .45; b < p.maxZ; b += .9) {
          block.push([a, y + .003, b, .93, .01, .84, (Math.floor(a + b) % 2) ? '#b5acdb' : '#cec6ef']);
        }
      }
      block.push([x, y + .02, z, w, .012, 1.65, '#bd276d']);
      for (const edge of [-.74, .74]) light.push([x, y + .032, z + edge, w, .01, .075, accent]);
      for (let a = left + .3; a < right; a += .9) block.push([a, y + .2, p.minZ, .55, .65, .48, '#9285bd']);
    } else if (park) {
      for (let j = 0; j < 36; j++) {
        const a = left + w * (j + .5) / 36, b = j % 2 ? p.minZ + .42 : p.maxZ - .42;
        round.push([a, y + .08, b, .38, .35 + .1 * (j % 3), .36, '#54b83e']);
        if (j % 3 === 0) round.push([a, y + .27, b, .22, .2, .22, colors[(j / 3) % 3]]);
        block.push([a, y + .009, z + Math.sin(j * 22) * d * .35, .17, .02, .06, '#b7ed60', j]);
      }
      for (let a = left + .2; a < right; a += .8) block.push([a, y + .36, p.minZ, .18, .78, .14, '#fff2cd']);
      block.push([x, y + .52, p.minZ, w, .14, .12, '#ffddae']);
    } else {
      for (let j = 0; j < 6; j++) {
        light.push([x, y - .15 - j * .066, p.maxZ + .04, w, .066, .07, colors[j]]);
        round.push([left + w * (j + .5) / 6, y + .09, p.minZ + .25, .56, .48, .56, colors[j]]);
      }
      for (const edge of [p.minZ + .54, p.maxZ - .54]) light.push([x, y + .013, edge, w, .018, .09, '#fff8ef']);
    }
  });
  return groups;
}

export function WorldScenery({ theme, surfaces, still }: {
  theme: string; surfaces: PlatformSurface[]; still: boolean;
}) {
  const groups = useMemo(() => buildScenery(theme, surfaces), [theme, surfaces]);
  return <>{(Object.keys(groups) as Shape[]).map(kind => groups[kind].length > 0 &&
    <Batch key={kind} kind={kind} pieces={groups[kind]} still={still} />)}</>;
}
