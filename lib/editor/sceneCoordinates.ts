import type { GameObject } from '../../types/game';
import { designPosition, legacyPlayerPosition } from '../player/objectPlacement';

type Point = { x: number; y: number; z: number };

// Templates use world units. Only the original project format uses a 2D
// canvas with its origin at the top left. Keep both conversions together.
export function editorPosition(object: GameObject, legacy: boolean) {
  return legacy ? legacyPlayerPosition(object) : designPosition(object);
}

export function storedPosition({ x, y, z }: Point, legacy: boolean): Point {
  if (legacy) return { x: Math.round((x + 5) * 100), y: Math.round((3 - y) * 100), z };
  return { x, y, z };
}

// Offset copies by the same distance in either coordinate system. Depth
// is expressed in world units in both formats.
export function duplicatePosition(object: GameObject, legacy: boolean): Point {
  const [x, y, z] = editorPosition(object, legacy);
  return storedPosition({ x: x + 1, y, z: z + 0.5 }, legacy);
}

// Find an open spot near the starting character instead of stacking all
// new models on it. Leave backgrounds and audio out of the occupancy test.
export function placementFor(objects: readonly GameObject[], legacy: boolean, kind: 'character' | 'collectible' | 'obstacle'): Point {
  const visible = objects.filter(o => o.type !== 'platform' && o.type !== 'sound');
  const start = visible.find(o => o.type === 'character');
  const [x, y, z] = start ? editorPosition(start, legacy) : [0, 0, 0];
  const occupied = visible.map(o => editorPosition(o, legacy));
  const spacing = kind === 'character' ? 2.65 : 1.6;
  const candidates = [0, 1, -1, 2, -2];
  for (const row of [0, 1, -1, 2, -2]) {
    for (const column of candidates) {
      const px = x + column * spacing;
      const pz = z + row * spacing;
      if (occupied.every(([ox,,oz]) => Math.hypot(px - ox, pz - oz) >= spacing * .88)) {
        return storedPosition({ x: px, y: y + (kind === 'collectible' ? .8 : 0), z: pz }, legacy);
      }
    }
  }
  return storedPosition({ x: x + spacing * 3, y, z }, legacy);
}
