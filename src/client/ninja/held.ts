// The ninja's weapon in his hand (the user, 2026-11-30), in the gun's grip as the hand holds it:
// the yumi upright, drawn as he holds FIRE, an arrow on its string while one is nocked; the
// blowgun along the look; a kunai point forward; a shuriken lying in the fingers.
import { CHARGE_TICKS } from '../../shared/constants';
import type { PlayerState } from '../../shared/types';
import { place } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { blowgun, kunai, shuriken, yumi } from './arms';
import type { Lod } from './arms';

/**
 * The yumi's frame in a hand along `axes`: a bow is held upright whatever the hand's roll (the gun
 * hangs muzzle down at rest), facing where the hand points over the ground, or its up when it
 * points at the ground.
 */
const upright = ([, u, f]: [Vec3, Vec3, Vec3]): [Vec3, Vec3, Vec3] => {
  const level = Math.hypot(f[0], f[2]) > 0.3 ? f : u;
  const n = Math.hypot(level[0], level[2]) || 1;
  const h: Vec3 = [level[0] / n, 0, level[2] / n];
  return [[-h[2], 0, h[0]], [0, 1, 0], h];
};

/**
 * Appends the weapon of `kind` (the gun's kinds: 0 the yumi, 2 the blowgun, 3 the kunai; 4 the
 * shuriken, the pistol's slot) held at `at` along `axes` [right, up, forward], as `p` has it.
 */
export const heldNinja = (
  out: Out,
  at: Vec3,
  axes: [Vec3, Vec3, Vec3],
  kind: number,
  p?: PlayerState,
  /** 2 in the own hand, 1 or 0 in another's (soldier.ts). */
  lod: Lod = 2,
) => {
  if (kind == 0) {
    // Drawn with the charge, an arrow on the string while one is nocked.
    const draw = Math.min(1, (p?.charge ?? 0) / CHARGE_TICKS);
    place(out, yumi(lod, draw, !!p?.mag), at, upright(axes), [0, 0, 0], 1);
  } else if (kind == 2) {
    place(out, blowgun(lod), at, axes, [0, 0.01, 0], 1);
  } else if (kind == 3) {
    place(out, kunai(lod), at, axes, [0, 0.005, 0], 1);
  } else if (kind == 4 && (p?.sideMag ?? 1) > 0) {
    // Between the thumb and the fingers, its face toward the look.
    place(out, shuriken(lod), at, axes, [0, 0.03, 0.05], 1);
  }
};
