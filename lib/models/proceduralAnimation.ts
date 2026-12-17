/**
 * Procedural per-part animation for models that ship no animation clips.
 *
 * Pure maths, no THREE import, so it can be unit-tested in node.
 *
 * Catalog models expose pivots at the shoulders, hips, wings and axles.
 * Imported models can still use the general humanoid name matching.
 */

export type AnimationState = 'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'stop' | 'none';

export type PartKind = 'head' | 'armLeft' | 'armRight' | 'legLeft' | 'legRight' | 'torso'
  | 'pawA' | 'pawB' | 'wingLeft' | 'wingRight' | 'butterflyLeft' | 'butterflyRight' | 'tail' | 'wheel' | 'propeller' | 'other';

export interface PartTransform {
  /** Radians, added to the part's rest rotation. */
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  /** World-units offset added to the part's rest position (used for bob). */
  offsetY: number;
}

export const REST: PartTransform = { rotationX: 0, rotationY: 0, rotationZ: 0, offsetY: 0 };

/** A short close and a slower open. Stagger neighboring actors by instance. */
export function blinkWeight(seconds: number, seed: number) {
  const phase = (seconds + seed * .731) % (3.2 + (seed % 5) * .31);
  if (phase > .19) return 0;
  const amount = phase < .07 ? phase / .07 : (.19 - phase) / .12;
  return amount * amount * (3 - 2 * amount);
}

/**
 * Classify a node by name. Deliberately forgiving — matches `ArmLeft`,
 * `arm_left`, `LeftArm`, `l_arm` and similar, because uploaded models don't
 * follow the starters' convention.
 */
export function classifyPart(name: string, catalogJoint = false): PartKind {
  if (catalogJoint) {
    // Each diagonal pair of paws swings together.
    if (name === 'LegFrontLeft' || name === 'LegBackRight') return 'pawA';
    if (name === 'LegFrontRight' || name === 'LegBackLeft') return 'pawB';
    if (name === 'ButterflyWingLeft') return 'butterflyLeft';
    if (name === 'ButterflyWingRight') return 'butterflyRight';
    if (name === 'WingLeft') return 'wingLeft';
    if (name === 'WingRight') return 'wingRight';
    if (name === 'Tail') return 'tail';
    if (name.startsWith('Tire')) return 'wheel';
    if (name === 'Propeller') return 'propeller';
  }

  const n = (name || '').toLowerCase().replace(/[_\-.\s]/g, '');
  if (!n) return 'other';

  // Left is the default side, so only "right" needs detecting.
  const isRight = n.includes('right') || /(^|[^a-z])r($|[^a-z])/.test(n);

  // Check limbs before head: "forearm" contains neither, but "headband" would
  // otherwise beat a more specific limb match.
  if (n.includes('arm') || n.includes('hand') || n.includes('glove')) {
    return isRight ? 'armRight' : 'armLeft';
  }
  if (n.includes('leg') || n.includes('foot') || n.includes('boot') || n.includes('shoe') || n.includes('thigh')) {
    return isRight ? 'legRight' : 'legLeft';
  }
  if (n.includes('head') || n.includes('skull')) return 'head';
  if (n.includes('torso') || n.includes('chest') || n.includes('body') || n.includes('spine')) return 'torso';
  return 'other';
}

/** Cycle speed and swing amplitude per state. */
const GAIT: Record<string, { speed: number; swing: number; bob: number }> = {
  idle: { speed: 1.6, swing: 0.06, bob: 0.012 },
  walk: { speed: 5.0, swing: 0.5, bob: 0.03 },
  run: { speed: 9.0, swing: 0.85, bob: 0.06 },
};

/**
 * Rotation offset for one part at time `t` (seconds).
 *
 * Arms and legs swing in antiphase — left arm forward with right leg — which is
 * what reads as walking. Jump and fall are poses rather than cycles.
 */
export function partTransform(
  part: PartKind,
  state: AnimationState | string,
  t: number
): PartTransform {
  if (!state || state === 'stop' || state === 'none') return REST;

  if (state === 'jump') {
    // Arms up, legs tucked — a held pose, not a cycle.
    switch (part) {
      case 'head': return { ...REST, rotationX: -.18 };
      case 'pawA': return { ...REST, rotationZ: .35 };
      case 'pawB': return { ...REST, rotationZ: -.35 };
      case 'tail': return { ...REST, rotationZ: -.28 };
      case 'armLeft':
      case 'armRight':
        return { ...REST, rotationX: -2.0 };
      case 'legLeft':
      case 'legRight':
        return { ...REST, rotationX: 0.6 };
      case 'torso':
        return { ...REST, offsetY: 0.04 };
      default:
        return REST;
    }
  }

  if (state === 'fall') {
    switch (part) {
      case 'head': return { ...REST, rotationX: .2 };
      case 'wingLeft': return { ...REST, rotationZ: -.48 };
      case 'wingRight': return { ...REST, rotationZ: .48 };
      case 'armLeft':
        return { ...REST, rotationX: -1.2, rotationZ: -0.5 };
      case 'armRight':
        return { ...REST, rotationX: -1.2, rotationZ: 0.5 };
      case 'legLeft':
        return { ...REST, rotationX: -0.35 };
      case 'legRight':
        return { ...REST, rotationX: 0.35 };
      default:
        return REST;
    }
  }

  const gait = GAIT[state] ?? GAIT.idle;
  const phase = t * gait.speed;
  const swing = Math.sin(phase) * gait.swing;

  switch (part) {
    case 'pawA':
    case 'pawB':
      return { ...REST, rotationZ: swing * (part === 'pawA' ? .72 : -.72) };
    case 'tail':
      return { ...REST, rotationY: Math.sin(phase * 1.3) * .22 };
    case 'butterflyLeft':
    case 'butterflyRight':
      return { ...REST, rotationY: (.3 + .3 * Math.sin(phase * 2.2)) * (part === 'butterflyLeft' ? -1 : 1) };
    case 'wingLeft':
    case 'wingRight':
      return { ...REST, rotationZ: Math.sin(phase * 1.5) * (part === 'wingLeft' ? -.24 : .24) };
    case 'wheel':
      return state === 'walk' || state === 'run' ? { ...REST, rotationZ: -phase } : REST;
    case 'propeller':
      return { ...REST, rotationX: phase * 2 };
    // Limbs swing about X (forward/back). Left and right are opposed, and arms
    // oppose the leg on the same side.
    case 'armLeft':
      return { ...REST, rotationX: swing };
    case 'armRight':
      return { ...REST, rotationX: -swing };
    case 'legLeft':
      return { ...REST, rotationX: -swing };
    case 'legRight':
      return { ...REST, rotationX: swing };
    case 'head':
      // A small counter-bob so the head doesn't feel welded on.
      return {
        rotationZ: Math.sin(phase * .5) * (state === 'idle' ? .045 : gait.swing * .12),
        rotationY: state === 'idle' ? .13 * Math.sin(phase * .64) : 0,
        rotationX: .035 * Math.sin(phase * 2),
        offsetY: Math.abs(Math.sin(phase)) * gait.bob * .8,
      };
    case 'torso':
      // Two bobs per stride — the body rises on each footfall.
      return { ...REST, offsetY: Math.abs(Math.sin(phase)) * gait.bob };
    default:
      return REST;
  }
}

/** Whether a state should drive procedural motion at all. */
export function isAnimating(state: AnimationState | string | null | undefined): boolean {
  return Boolean(state) && state !== 'stop' && state !== 'none';
}
