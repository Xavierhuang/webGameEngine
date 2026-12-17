import type { PlatformSurface, PlayerPoint } from './platformerWorld';

export interface Checkpoint {
  position: PlayerPoint;
  pickups: string[];
  elapsed: number;
}

export const isTurboStar = (name: string) => /^Turbo Star (One|Two)$/.test(name);

export function raceTime(seconds: number) {
  const tenths = Math.floor(seconds * 10);
  return [Math.floor(tenths / 600), Math.floor(tenths / 10) % 60]
    .map(n => String(n).padStart(2, '0')).join(':') + '.' + tenths % 10;
}

/** One run belongs to one mounted player. No project or script data is modified. */
export class TurboRun {
  elapsed = 0;
  speed = 0;
  x = 0;
  z = 0;
  remaining = 0;
  started = false;
  checkpoint?: Checkpoint;
  private pickups = new Set<string>();

  constructor(readonly resume?: Checkpoint) {
    if (resume) {
      this.checkpoint = resume;
      this.elapsed = resume.elapsed;
      this.pickups = new Set(resume.pickups);
    }
  }

  collect(name: string, position: PlayerPoint, surfaces: PlatformSurface[]) {
    if (!isTurboStar(name) || this.pickups.has(name)) return;
    this.pickups.add(name);
    this.remaining = 1.65;
    const ground = surfaces.find(s => position.x >= s.minX && position.x <= s.maxX
      && position.z >= s.minZ && position.z <= s.maxZ
      && position.y >= s.topY - .1 && position.y < s.topY + 1.5);
    if (ground) this.checkpoint = {
      position: { x: position.x, y: ground.topY, z: position.z },
      pickups: [...this.pickups],
      elapsed: this.elapsed,
    };
  }

  /** Accelerate along the track, leaving lateral steering sensitivity unchanged. */
  step(dx: number, dz: number, delta: number) {
    if (dx || dz) this.started = true;
    if (this.started) this.elapsed += delta;
    const travel = dx * (1 + .65 * Math.min(1, this.remaining / .4));
    this.speed = delta > 0 ? Math.hypot(travel, dz) / delta : 0;
    this.remaining = Math.max(0, this.remaining - delta);
    return travel;
  }
}
