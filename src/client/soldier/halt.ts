// A melee victim as the one who struck him draws him (melee/ HOLD; the user, 2026-12-22, after a
// Cyberpunk 2077 reference): his pose held still at the impact, moved only with him, then thrown
// back hard by his recoil (stance.ts, the jolt's path with SMOTE's strength). Drawn only.
import type { Vec3 } from '../mesh';
import type { PlayerState } from '../../shared/types';
import type { Runner } from './types';
import { SMOTE } from './data/animate';

/** Takes the blow the tracer has for him, if any: holds his last drawn pose from now. */
export const smite = (r: Runner, p: PlayerState, got: { way: [number, number]; hold: number }) => {
  if (!r.s) {
    return;
  }
  r.halt = { left: got.hold, way: got.way, s: r.s, at: [p.x, p.y, p.z] };
};

/** His hold `dt` seconds on: once it is over, his recoil (the flinch along its way). */
export const haltOn = (r: Runner, dt: number) => {
  const h = r.halt;
  if (!h) {
    return;
  }
  h.left -= dt;
  if (h.left <= 0) {
    r.halt = undefined;
    [r.flinch, r.jolt, r.joltTo, r.joltK] = [1, h.way, h.way, SMOTE];
  }
};

/**
 * The skeleton to draw him with: `s`, or through his hold the one held at the impact, moved with
 * him from where it was (a copy: the gaze turns its head in place after).
 */
export const halted = (r: Runner, s: NonNullable<Runner['s']>, p: PlayerState) => {
  const h = r.halt;
  if (!h) {
    return s;
  }
  const d = [p.x - h.at[0], p.y - h.at[1], p.z - h.at[2]];
  return {
    pos: h.s.pos.map(v => [v[0] + d[0], v[1] + d[1], v[2] + d[2]] as Vec3),
    rot: h.s.rot.slice(),
  };
};
