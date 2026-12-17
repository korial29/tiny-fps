// The ninja's rank helmet (rank/data.ts ARMOR_STEPS' 'helmet'; the user, 2026-12-17): a hachigane,
// a steel brow plate on a cloth band round his hood, his face left as it is. Built once per level
// of detail in the head joint's frame round the skull's rings (skin/data/head.ts SKULL), with the
// helmet kit's sheets (helmet/maths.ts), and placed where the head is.
import { GLOSS, aim, place, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { turn } from '../../rig';
import type { Quat } from '../../rig';
import type { Out } from '../../verts';
import { sheet } from '../../helmet/maths';
import type { Spot } from '../../helmet/maths';
import { SKULL } from '../../skin/data/head';
import { BAND_CLOTH, HACHIGANE, HACHIGANE_DETAIL, PLATE_STEEL } from './data';

/** The head joint's height at rest: SKULL's rings are at the body's heights. */
const JOINT_Y = 1.62;

/** The skull's ring at height h over the head joint: half width, front and back depth. */
const ringAt = (h: number): number[] => {
  const y = h + JOINT_Y;
  const i = Math.max(
    0,
    Math.min(
      SKULL.findIndex(r => r[0] >= y),
      SKULL.length - 1,
    ),
  );
  const [a, b] = [SKULL[Math.max(i - 1, 0)], SKULL[i]];
  const t = b[0] == a[0] ? 1 : Math.min(Math.max((y - a[0]) / (b[0] - a[0]), 0), 1);
  return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t);
};

/** The point `off` out of the skull at the turn `a` (radians from the front, + right) and height h, with its normal. */
const onSkull = (a: number, h: number, off: number): Spot => {
  const [w, front, back] = ringAt(h);
  const d = Math.cos(a) > 0 ? front : back;
  const n = unit([Math.sin(a) / w, 0, -Math.cos(a) / d]);
  return [[(w + off) * Math.sin(a), h, -(d + off) * Math.cos(a)], n];
};

const built = new Map<number, number[]>();

/** The hachigane at level of detail `lod`, in the head's frame. */
export const hachigane = (lod: number): number[] => {
  const level = Math.min(Math.max(lod, 0), 2);
  const had = built.get(level);
  if (had) {
    return had;
  }
  const D = HACHIGANE_DETAIL[level];
  const H = HACHIGANE;
  const out: number[] = [];
  // The band: a closed ring, its lips turned in to the hood.
  const round = Array.from({ length: D.round }, (_, i) => (i / D.round) * 2 * Math.PI);
  const [lo, hi] = H.band;
  const lip = H.off[0] * 0.4;
  sheet(
    [
      round.map(a => onSkull(a, lo, lip)),
      round.map(a => onSkull(a, lo + 0.002, H.off[0])),
      round.map(a => onSkull(a, hi - 0.002, H.off[0])),
      round.map(a => onSkull(a, hi, lip)),
    ],
    BAND_CLOTH,
    -1,
    out,
  );
  // The plate: its outline a rounded rectangle in (turn, height), each row a closed loop out
  // along its face and back along its underside, the face's edges rolled to the underside.
  const [mid, half] = H.plate;
  const turns = Array.from(
    { length: D.across + 1 },
    (_, i) => -H.turn + (2 * H.turn * i) / D.across,
  );
  const tall = (a: number) =>
    half * Math.max(1 - Math.abs(a / H.turn) ** H.corner, 0) ** (1 / H.corner);
  const rows = Array.from({ length: D.up + 1 }, (_, r) => {
    const v = r / D.up;
    const lift = Math.sqrt(Math.sin(Math.PI * v));
    const tilt = (v - 0.5) * 1.6 * (1 - lift);
    const face = turns.map((a): Spot => {
      const h = mid + (2 * v - 1) * tall(a);
      const [p, n] = onSkull(a, h, H.off[1] + H.thick * lift);
      return [p, unit([n[0] * Math.cos(tilt), Math.sin(tilt), n[2] * Math.cos(tilt)])];
    });
    const under = [...turns].reverse().map((a): Spot => {
      const [p, n] = onSkull(a, mid + (2 * v - 1) * tall(a), H.off[1]);
      return [p, [-n[0], -n[1], -n[2]] as Vec3];
    });
    return [...face, ...under];
  });
  sheet(rows, PLATE_STEEL, GLOSS, out);
  built.set(level, out);
  return out;
};

/** Appends the hachigane on the head joint at `at` turned by `q`. */
export const hachiganeOn = (out: Out, at: Vec3, q: Quat, lod: number) => {
  const [r, u, f] = aim([0, 0, -1], [1, 0, 0]);
  place(out, hachigane(lod), at, [turn(q, r), turn(q, u), turn(q, f)], [0, 0, 0], 1);
};
