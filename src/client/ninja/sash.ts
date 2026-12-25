// What the ninja wears on his belt (BELT, armor/regions/legs.ts; the user, 2026-12-25, on the archer
// of the Dictator's scene, in place of the sash, the quilted tabard and the wide skirt of 2026-11-24):
// the throwing blades hung on it on the right hip (blades(), rigid on the pelvis), and the cloth that
// hangs from under it (drape(), drawn each frame): a plain tabard with a rounded end down the middle
// of the front (cloth/tabard.ts), and a leather-edged panel on each hip, a pouch on the right one's
// (cloth/panels.ts). On the own body and the others'.
import { SHINE, STRIDE, capsule, dress, place, smooth, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, rest, solve, turn } from '../rig';
import type { Quat } from '../rig';
import { settle } from './cloth/hang';
import { panels } from './cloth/panels';
import { tabard } from './cloth/tabard';
import type { Out } from '../verts';
import {
  FAR_SIDES,
  GRIP_SIDES,
  KUNAI,
  LEAF,
  LEAF_SIDES,
  LEAF_STEEL,
  RING_SIDES,
  RING_STEEL,
  SASH_Y,
  WRAP,
  TUCK_LEAN,
  TUCK_UP,
  TUCK_LEAF,
  TUCK_GRIP,
  TUCK_RING,
} from './data/sash';

const steel = (v: number[]) => {
  for (let i = 0; i < v.length; i += STRIDE) {
    v[i + 8] = SHINE;
  }
  return v;
};
/** A blade, its grip and its ring: close up, then lighter for a runner further off. */
const made = [[LEAF_SIDES, GRIP_SIDES, RING_SIDES, 3], FAR_SIDES].map(([leaf, grip, ring, cap]) => [
  steel(dress(smooth(LEAF, leaf), LEAF_STEEL)),
  dress(capsule(1, [1, 1], grip, [0, 0]), WRAP),
  steel(dress(capsule(0, [1], ring, [cap, cap]), RING_STEEL)),
]);

/** The pelvis' height at rest. */
const PELVIS_Y = solve(rest()).pos[J.PELVIS][1];

/** Appends the blades for build b's pelvis at `at` turned by `q`; lighter if not `fine`. */
export const blades = (out: Out, at: Vec3, q: Quat, b: number, fine = true) => {
  const [blade, grip, ring] = made[+!fine];
  const deep = KUNAI.deep[b];
  for (const a of KUNAI.a) {
    const [sn, cs] = [Math.sin(a), Math.cos(a)];
    // Out of the waist there, down the body leaning a little back, and across.
    const n = unit([sn * deep, 0, -cs * KUNAI.wide]);
    const down = turn(q, unit([TUCK_LEAN * cs, -1, TUCK_LEAN * sn]));
    const outw = turn(q, n);
    const across = turn(q, [-n[2], 0, n[0]]);
    const k = turn(q, [
      KUNAI.wide * sn + n[0] * KUNAI.off,
      SASH_Y - PELVIS_Y + TUCK_UP,
      -deep * cs + n[2] * KUNAI.off,
    ]);
    const c: Vec3 = [at[0] + k[0], at[1] + k[1], at[2] + k[2]];
    const f = [across, outw, down];
    const [lw, lt] = TUCK_LEAF;
    const [rb, rw, rt] = TUCK_RING;
    place(out, blade, c, f, [0, 0, 0], [lw, lt, KUNAI.blade]);
    place(out, grip, c, f, [0, 0, -KUNAI.grip], [TUCK_GRIP, TUCK_GRIP, KUNAI.grip]);
    place(out, ring, c, f, [0, 0, -KUNAI.grip - rb], [rw, rt, rw]);
  }
};

/**
 * Appends the tabard and the side panels hung from the belt of the build `b` posed as `s`, at the clock
 * `t` (s) of a runner going at `speed` (m/s), the tabard in `color` when given (his player's, in
 * deathmatch); at the level of detail `lod` (0 far).
 */
export const drape = (
  out: Out,
  s: { pos: Vec3[]; rot: Quat[] },
  b: number,
  t: number,
  speed: number,
  color: number[] | undefined,
  lod: number,
) => {
  settle(s, b, t, speed);
  const [at, level] = [s.pos[J.PELVIS], lod > 2 ? 0 : lod ? 1 : 2];
  tabard(out, at, b, color, level);
  panels(out, at, b, level);
};
