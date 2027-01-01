// The Jarl's body (data/body.ts): his muscles melted into one skin, the bones each point of it
// follows, and its paint.
import { mix } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';

import { clamp } from '../../shared/maths/clamp';
import { ease } from '../shape/ease';
import { ARM, BENDS, BODY, BOX, CELL, FOOT, JOINED } from './data/body';
import type { Flesh } from './data/body';
import { AO, HIDE, RIB, SUIT } from './data/paint';
import { HIDDEN } from './data/wear';
import { carve, mass, melt, net } from './field';
import type { Field } from './field';
import { BIND, across, onArm } from './rest';
import type { Hold, Tailor, Tint } from './skin';
import { OUT } from './data/rest';

/** A piece of the hanging arm where the sculpted one is. */
const carried = (m: Flesh): Flesh =>
  'at' in m
    ? { ...m, at: onArm(m.at) }
    : {
        ...m,
        a: onArm(m.a),
        b: onArm(m.b),
        ...(m.flat && { flat: [turn(BIND.rot[J.ARM_R], m.flat[0]), m.flat[1]] as [Vec3, number] }),
      };

/** His trunk, his neck and his legs, by |x|. */
export const trunk = mass(BODY);
const arm = mass(ARM.map(carried));
const foot = mass(FOOT);

/** His whole right side's distance, the left's too by |x|. */
export const body: Field = (px, y, z) => {
  const x = Math.abs(px);
  let d = trunk(x, y, z);
  if (y < 0.3) {
    d = carve(melt(d, foot(x, y, z), 0.05), y, 0.015);
  }
  return y > 1 ? melt(d, arm(x, y, z), JOINED) : d;
};

const share = (v: number, [from, to]: number[]) => ease((v - from) / (to - from));
const [SHOULDER, ELBOW, WRIST] = [J.ARM_R, J.FOREARM_R, J.HAND_R].map(j => BIND.pos[j]);
/** The way down the sculpted arm. */
const DOWN: Vec3 = [Math.sin(OUT), -Math.cos(OUT), 0];
const down = (p: Vec3, from: Vec3) => (p[0] - from[0]) * DOWN[0] + (p[1] - from[1]) * DOWN[1];

/** The two bones a point of his right side follows. */
const right = (p: Vec3): Hold => {
  const [x, y, z] = p;
  if (y > 1) {
    const own = ease(0.5 + (trunk(x, y, z) - arm(x, y, z)) / (2 * BENDS.own));
    const w = share(down(p, SHOULDER), BENDS.shoulder) * own;
    if (w > 0) {
      if (w < 1) {
        return [J.CHEST, J.ARM_R, w];
      }
      const e = share(down(p, ELBOW), BENDS.elbow);
      return e < 1
        ? [J.ARM_R, J.FOREARM_R, e]
        : [J.FOREARM_R, J.HAND_R, share(down(p, WRIST), BENDS.wrist)];
    }
  }
  if (y > BENDS.head[0]) {
    return [J.NECK, J.HEAD, share(y, BENDS.head)];
  }
  if (y > BENDS.neck[0]) {
    return [J.CHEST, J.NECK, share(y, BENDS.neck) * ease((0.3 - x) / 0.12)];
  }
  if (y > BENDS.chest[0]) {
    return [J.SPINE, J.CHEST, share(y, BENDS.chest)];
  }
  if (y > BENDS.spine[0]) {
    return [J.PELVIS, J.SPINE, share(y, BENDS.spine)];
  }
  const h = share(y, BENDS.hip) * ease(x / 0.05 + Math.max(0, 1.16 - y) / 0.05);
  if (h < 1) {
    return [J.PELVIS, J.THIGH_R, h];
  }
  const k = share(y, BENDS.knee);
  if (k < 1) {
    return [J.THIGH_R, J.SHIN_R, k];
  }
  const a = share(y, BENDS.ankle);
  return a < 1 ? [J.SHIN_R, J.FOOT_R, a] : [J.FOOT_R, J.TOE_R, share(z, BENDS.toes)];
};
/** The two bones a point of him, as he is sculpted, follows. */
export const holdOf = (p: Vec3): Hold => {
  const [a, b, w] = right([Math.abs(p[0]), p[1], p[2]]);
  return p[0] < 0 ? [across(a), across(b), w] : [a, b, w];
};

/** How dark the hollow at `p` is (1: open). */
export const open = (f: Field, p: Vec3, n: Vec3, out = AO.out) =>
  AO.dark + (1 - AO.dark) * clamp(f(p[0] + n[0] * out, p[1] + n[1] * out, p[2] + n[2] * out) / out);

/** Whether his hide is bare at `p`: his arms and his neck; the rest is in the suit. */
export const bare = (p: Vec3): boolean => {
  const [a, b, w] = holdOf(p);
  const j = w > 0.5 ? b : a;
  return (j >= J.ARM_L && j < J.THIGH_L && j !== J.CLAVICLE_R) || j === J.NECK || j === J.HEAD;
};

const paint = (p: Vec3, n: Vec3): Tint => {
  const lit = open(body, p, n);
  // The suit's ribs go round him.
  const c = bare(p) ? HIDE : mix(SUIT, RIB, 0.5 + 0.5 * Math.sin(p[1] * 105));
  return [mix([0, 0, 0], c, lit), -1];
};

/** Whether the plates hide him at `p` whatever he does: no skin is made there. */
const hidden = ([x, y, z]: Vec3): boolean => {
  const ahead = Math.abs(Math.atan2(x, 0.02 - z));
  return HIDDEN.some(
    ([y0, y1, a, back]) => y > y0 && y < y1 && (ahead < a || ahead > Math.PI - back),
  );
};

/** His skin at the level of detail `lod` onto `t`. */
export const flesh = (t: Tailor, lod: number) => {
  const m = net(body, ...BOX, CELL[lod]);
  t.flesh(m, holdOf, paint, hidden);
  return m;
};
