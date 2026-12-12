// The xenomorph's foot: its long metatarsal on the foot joint down to the rounded knuckle at the
// ground, and its forefoot on the toe joint, out of that knuckle along the floor (data/foot.ts).
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { SINEW } from './body';
import { CLAW, CLAW_TIP } from './data/body';
import { CHITIN_X, SIDES } from './data/common';
import {
  FLOOR,
  FLOOR_TILT,
  FOOT_CORNERS,
  FOOT_ENDS,
  FOOT_FAR,
  FOOT_RINGS,
  KNUCKLE,
  KNUCKLE_RADII,
  META_DOWN,
  META_RIDGES,
  NAIL_DARK,
  RIDGE_AT,
  STOOD,
  NAIL_BACK,
  TOES_X,
  TOE_FAN,
  TOE_JOINTS,
  TOE_NAIL,
  TOE_SIDES,
} from './data/foot';
import { FOOT_TIP, META_CORD, META_R, META_SPREAD, TOES } from './data/limbs';
import { facets, skin } from '../shape/sweep';
import { on, smooth } from './common';
import { rounded } from './limbs';
import { shankBow } from './shank';

const [x, y, z] = FOOT_TIP;
/** The floor's height `f` ahead of the ball, on the level toe joint. */
const floorAt = (f: number) => -FLOOR + FLOOR_TILT * f;
/** A point along the foot on its joint, k from the ankle (0) to the ball (1), bowed as the segment. */
export const along = (k: number, up = 0, side = 0): Vec3 => [
  x * k + side,
  // Bowed back as the ankle's arch is (shankBow()), so the two run on as one line.
  y * k + shankBow(z * k) + up,
  z * k,
];

/**
 * Its foot on a foot joint (the user, 2026-11-15: an arched sole, tendons and toes): the bone out
 * of the ankle's arch (ankle.ts), bowing up along its top into an arch, then straight down into the
 * rounded knuckle over the ball (FOOT_TIP; the thirteenth pass), its dome the heel resting over the
 * floor. Three tendons lie along the instep from the ankle down to the knuckle; a cord behind. The
 * pose stands it near upright (prowl() in soldier.ts): a third segment to the leg.
 */
export const metatarsal = (out: Out, at: Vec3, q: Quat, lod: number) => {
  const soft = rounded(lod);
  const n = SIDES[2][lod];
  const [s, c] = [Math.sin(STOOD), Math.cos(STOOD)];
  /** A point [up, ahead] of the ball as the standing toes see it (STOOD), on the foot joint. */
  const stood = ([u, f]: number[]): Vec3 => [x, y + u * s + f * c, z + u * c - f * s];
  soft(
    out,
    at,
    q,
    [
      [0, shankBow(-0.065) - 0.012, -0.065],
      along(0.2),
      along(0.5),
      along(0.8),
      ...KNUCKLE.map(stood),
    ],
    // From inside the ankle's arch (ankleOf() in ankle.ts: the eleventh pass), lean (the user,
    // 2026-11-17), narrower across on the eighth pass, the cord behind giving its depth, then the
    // knuckle (the thirteenth pass).
    [...META_DOWN.map(r => r * META_R), ...KNUCKLE_RADII],
    n,
    CHITIN_X,
  );
  // The cord behind the standing metatarsal (META_CORD, the eighth pass), down into the knuckle.
  soft(
    out,
    at,
    q,
    [
      [0, -0.034, 0.004],
      // Along the bone's back, its bow followed (the fourteenth pass: off the slimmer bone it hung).
      along(0.5, -0.75 * META_DOWN[2] * META_R),
      along(0.85, -0.7 * META_DOWN[3] * META_R),
    ],
    META_CORD,
    SIDES[1][lod],
    CHITIN_X,
  );
  if (!lod) {
    return;
  }
  /** How high over the bone's middle its skin is, `side` out from it, where it is `r` thick. */
  const lie = (r: number, side: number) => Math.sqrt(Math.max(r * r - side * side, 0)) + 0.001;
  for (const [t] of TOES) {
    const w = t * META_SPREAD;
    soft(
      out,
      at,
      q,
      [
        // Out of the ankle's arch's front (ankle.ts), lying on it, not bridging its corner.
        along(0.13, lie(META_DOWN[1] * META_R, w * 0.5 * META_R) - 0.004, w * 0.5 * META_R),
        // On the bone's round, not over its corner: a tendon out at the side lies lower.
        along(0.35, lie(META_DOWN[1] * META_R, w * 0.8 * META_R), w * 0.8 * META_R),
        along(0.7, lie(META_DOWN[2] * META_R, w * 1.4 * META_R), w * 1.4 * META_R),
        // Sinking into the knuckle's front (the thirteenth pass: it crossed the joint in the air).
        along(0.86, lie(META_DOWN[3] * META_R, w * 1.6 * META_R) - 0.004, w * 1.6 * META_R),
      ],
      [0.004, 0.005, 0.005, 0.004],
      SIDES[0][lod],
      SINEW,
    );
  }
  // Its bony crests down its back's sides (META_RIDGES, the fourteenth pass: a worked bone, not a
  // round tube), half sunk in it, winding a little round it.
  const thick = [META_DOWN[1], META_DOWN[1], META_DOWN[2], META_DOWN[3]];
  for (const [a, turn, r] of META_RIDGES) {
    soft(
      out,
      at,
      q,
      RIDGE_AT.map((k, i) => {
        const b = a + (turn * i) / (RIDGE_AT.length - 1);
        // Sunk past their middle: crests standing out of it, not rods lying on it.
        const o = thick[i] * META_R - r * 0.4;
        return along(k, o * Math.cos(b), o * Math.sin(b));
      }),
      RIDGE_AT.map((_, i) => r * (i && i < RIDGE_AT.length - 1 ? 1 : 0.6)),
      SIDES[0][lod],
      CHITIN_X,
    );
  }
};

/**
 * Its foot's one skin on the toe joint of side `s` (1 the right), level (FOOT_RINGS, the user,
 * 2026-12-12: unified, built as a man's): each section's corners (FOOT_CORNERS) from the heel's
 * point to the front's, the big toe's side toward the other foot (-x on the right).
 */
export const soleRings = (s: number, lod = 1): Vec3[][] => {
  const m = -s;
  const rows = lod ? FOOT_RINGS : FOOT_FAR.map(i => FOOT_RINGS[i]);
  const end = ([z, h]: number[]): Vec3[] => [[0, floorAt(-z) + h, z]];
  const rings = rows.map(([z, top, cx, wm, wl, sm, sc, sl, skew, swell]) =>
    FOOT_CORNERS.map(([side, out, up, ray]): Vec3 => {
      const base = side > 0 ? sm : side < 0 ? sl : sc;
      const back = side < 0 ? skew * out : 0;
      // Over a metatarsal's head the skin swells; in the furrow between two it sinks half as much.
      const lift = swell * (ray > 0 ? ray : ray * 0.5);
      return [
        m * (cx * up + side * out * (side > 0 ? wm : wl)),
        floorAt(-z - back) + base + (top - base) * up + lift,
        z + back,
      ];
    }),
  );
  // Close up and on the own body, three more sections between each two on a smooth curve down
  // each corner (the user, 2026-12-12: "lisser encore un peu"): soft turns from the heel to the
  // arch and from the ball to the toes' roots.
  const fine =
    lod < 2
      ? rings
      : FOOT_CORNERS.map((_, k) =>
          smooth(
            rings.map(r => r[k]),
            () => 0,
          ).map(([p]) => p),
        ).reduce((all, col) => col.map((p, i) => [...(all[i] ?? []), p]), [] as Vec3[][]);
  return [end(FOOT_ENDS[0]), ...fine, end(FOOT_ENDS[1])];
};

/**
 * Its forefoot at the end of the foot (FOOT_TIP), on the toe joint of side `s` (1 the right),
 * level: real feet (the user, 2026-12-09): one faceted skin from the heel through the arch to the
 * ball (soleRings(), 2026-12-12), five knuckled, faceted toes apart (2026-12-11) growing out of
 * its front, the big toe inside and thickest (TOES_X), resting on the floor, each with a sharp
 * nail hooked down, dark at its point.
 */
export const toes = (out: Out, at: Vec3, q: Quat, lod: number, s: number) => {
  const soft = rounded(lod);
  const sole = soleRings(s, lod).map(r => r.map(p => on(at, q, p)));
  if (lod) {
    // Smooth normals across its corners (2026-12-12: softer, no hard creases on the instep), its
    // corners still in its outline; the left foot's rings turn the other way round.
    const paint = [CHITIN_X[0], CHITIN_X[1], -1, CHITIN_X[2]];
    skin(out, sole, () => paint, true, s < 0);
  } else {
    facets(out, sole, () => CHITIN_X);
  }
  const m = TOE_SIDES[lod];
  for (const toe of TOES_X) {
    const [p, radii] = toeLine(toe, s);
    const last = p.length - 1;
    soft(out, at, q, lod ? p : [p[0], p[last]], lod ? radii : [radii[0], radii[last]], m, CHITIN_X);
    if (!lod) {
      continue;
    }
    const nail = nailLine(toe, s);
    const cut = 1 - NAIL_DARK;
    const [r, wide] = [toe[3], TOE_NAIL[2]];
    soft(
      out,
      at,
      q,
      [nail(0), nail(cut / 2), nail(cut)],
      [r * wide, r * wide * 0.8, r * wide * 0.5],
      SIDES[1][lod],
      CLAW,
    );
    soft(
      out,
      at,
      q,
      [nail(cut), nail(cut + NAIL_DARK / 2), nail(1)],
      [r * wide * 0.5, r * wide * 0.25, 0],
      SIDES[1][lod],
      CLAW_TIP,
    );
  }
};

/**
 * One toe of TOES_X on the toe joint of side `s` (1 the right): its points along TOE_JOINTS, splayed
 * away from the middle, lying on the floor, and its radii.
 */
export const toeLine = ([o, root, l, r]: number[], s: number): [Vec3[], number[]] => {
  const x = -s * o;
  const fan = Math.sign(x) * TOE_FAN * l;
  return [
    TOE_JOINTS.map(([k, up]): Vec3 => {
      const f = root + l * k;
      return [x + fan * Math.max(k, 0), r + floorAt(f) + r * up, -f];
    }),
    TOE_JOINTS.map(([, , w]) => r * w),
  ];
};

/**
 * Its nail along a toe's top (TOE_NAIL): `k` from its root over the second knuckle (0) to its point
 * past the tip and hooked down toward the floor (1).
 */
export const nailLine = (toe: number[], s: number): ((k: number) => Vec3) => {
  const [p] = toeLine(toe, s);
  const [tx, ty, tz] = p[p.length - 1];
  const r = toe[3];
  const fan = Math.sign(tx) * TOE_FAN * toe[2];
  const [reach, hook] = TOE_NAIL;
  return (k: number): Vec3 => [
    tx + fan * 0.1 * k,
    ty + r * 0.75 * (1 - k) - r * hook * k * k + 0.001,
    tz + r * NAIL_BACK - r * (reach + NAIL_BACK) * k,
  ];
};
