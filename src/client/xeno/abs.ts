// The xenomorph's belly as muscle (data/abs.ts): the rectus abdominis and the obliques in one sheet
// over the trunk's skin, baked into it (shape() in skin/shape/build.ts) on the skin's own joints,
// so it bends with the spine as the skin under it does: nothing sinks in or lifts off.
import type { Spot } from '../helmet/maths';
import { cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, REST } from '../rig';
import { JACKET } from '../skin/head';
import { TRUNK } from '../skin/lofts';
import { girdled, TRUNK_X } from '../skin/xeno';
import { marginY } from './abdomen';
import { Bake } from './back';
import type { Baked } from './back';
import { ABS_GRID, ABS_TOP, BLOCK, DIP, EDGE_X, MELT, OBLIQUE, ROWS, SEAM } from './data/abs';
import { trunkAt } from './hug';

/** The chest joint's rest height up the man's trunk, which marginY() is over. */
const CHEST_Y = REST[J.PELVIS][1] + REST[J.SPINE][1] + REST[J.CHEST][1];

const ease = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};
/** A pillow's height `t` of the way over it (0 to 1): 1 in its middle, 0 at its edges and past them. */
const pillow = (t: number, [flat, fall]: number[]) =>
  Math.max(0, 1 - Math.abs(2 * t - 1) ** flat) ** fall;
/** The shape of the trunk's loft `q` round from the front at height `y`, as lofts() lays its rings: [x, depth ahead]. */
const loft = (q: number, y: number) => {
  const [co, rx, ro] = trunkAt(y);
  const k = TRUNK_X.bulge!(y, q, 36);
  return [rx * k * Math.sin(q), co + ro * k * Math.cos(q)];
};
/**
 * The trunk's skin `q` round from the front (the loft's own turn) at height `y`, `up` metres out.
 * Not hug(), which takes the bulge at another angle, up to 7 mm off the mesh here. The mesh runs
 * straight between its rings, and close has one more between each two: the farther of the two.
 */
export const onSkin = (q: number, y: number, up = 0): Vec3 => {
  const i = TRUNK_X.rings.findIndex((r, n) => n > 0 && r[0] >= y);
  const [lo, hi] = [TRUNK_X.rings[i - 1][0], TRUNK_X.rings[i][0]];
  const t = (y - lo) / (hi - lo || 1);
  const at = (a: number) => {
    const [p, below, above] = [loft(a, y), loft(a, lo), loft(a, hi)];
    const m = below.map((c, n) => c + (above[n] - c) * t);
    return Math.hypot(...m) > Math.hypot(...p) ? m : p;
  };
  const [x, z] = at(q);
  const [a, b] = [at(q - 0.01), at(q + 0.01)];
  // Out of it: square to its way round.
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dz);
  return [x - (dz / l) * up, y, -(z + (dx / l) * up)];
};
/** Metres over the skin per radian round from the front at height `y`. */
export const perRadian = (y: number) => onSkin(0.2, y)[0] / 0.2;

/** The rectus' outer edge at height `y`, metres off the middle. */
export const edgeX = (y: number) => {
  const k = Math.max(1, Math.min(EDGE_X.findIndex(e => e[0] <= y) >>> 0, EDGE_X.length - 1));
  const [a, b] = [EDGE_X[k - 1], EDGE_X[k]];
  return a[1] + (b[1] - a[1]) * Math.min(Math.max((a[0] - y) / (a[0] - b[0]), 0), 1);
};

/** How far the muscles stand out of the skin at height `y`, `x` metres off the middle. */
export const rise = (x: number, y: number): number => {
  const d = Math.abs(x);
  const r = edgeX(y);
  const a = d / perRadian(y);
  const ob = OBLIQUE.ease;
  let h = SEAM;
  if (d < r) {
    const down = ROWS.reduce(
      (s, [top, foot]) =>
        s + pillow(Math.min(Math.max((top - y) / (top - foot), 0), 1), BLOCK.down),
      0,
    );
    h += BLOCK.rise * pillow(d / r, BLOCK.across) * down;
  } else {
    const { rise: up, keep, band, climb, at, foot: thin } = OBLIQUE;
    const c = (y - at - climb * (d - r)) / band;
    const swell = Math.sin(Math.PI * (c - Math.floor(c))) ** 0.8;
    h += up * ease((d - r) / ob) * ease((y - thin[0]) / thin[1]) * (keep + (1 - keep) * swell);
  }
  // Melted into the skin under the cage's edge, over the pelvis and round the flanks.
  const { sink, margin, foot, side } = MELT;
  const on =
    ease((CHEST_Y + marginY(a) - y) / margin) *
    ease((y - foot[0]) / foot[1]) *
    ease((side[0] - a) / side[1]);
  const [mid, spread, deep, end, over] = DIP;
  const dip = ease((d - r) / ob) * ease((end - a) / over) * Math.exp(-(((y - mid) / spread) ** 2));
  return (h + sink) * on - sink + (deep + sink) * dip * (1 - on);
};

const made: Baked[] = [];
/** The belly's sheet at a level of detail, baked at rest; nothing far. */
export const absOf = (lod: number): Baked => (made[lod] ??= bake(lod));
const bake = (lod: number): Baked => {
  const out = new Bake();
  const [block, over, inner, outer] = ABS_GRID[lod];
  if (!block) {
    return out;
  }
  // Its rows, closer toward each block's ends, where it turns into the seams.
  const ys: number[] = [];
  for (let k = 0; k < over; k++) {
    ys.push(ABS_TOP + ((ROWS[0][0] - ABS_TOP) * k) / over);
  }
  for (const [top, foot] of ROWS) {
    for (let k = 0; k <= block; k++) {
      ys.push(foot + ((top - foot) * (1 + Math.cos((Math.PI * k) / block))) / 2);
    }
  }
  const last = ROWS[ROWS.length - 1][1];
  for (let k = 1; k <= over; k++) {
    ys.push(last + ((MELT.foot[0] - last) * k) / over);
  }
  // Its columns on one side: across the rectus, closer toward its edges, then round the flank.
  const us = [
    ...Array.from({ length: inner }, (_, i) => (1 - Math.cos((Math.PI * i) / inner)) / 2),
    ...Array.from({ length: outer + 1 }, (_, i) => 1 + (i / outer) ** 1.3),
  ];
  const all = [
    ...us
      .slice(1)
      .map(u => -u)
      .reverse(),
    ...us,
  ];
  const xAt = (u: number, y: number) => {
    const [r, w] = [edgeX(y), Math.abs(u)];
    const x = w < 1 ? w * r : r + (w - 1) * (DIP[3] * perRadian(y) - r);
    return x * Math.sign(u);
  };
  /** The point `x` off the middle at height `y`, as the skin's is (lofts()), `up` more out. */
  const at = (x: number, y: number, up = 0): Vec3 => {
    const a = x / perRadian(y);
    const p = onSkin(a, y, rise(x, y) + up);
    const [wing, bowl] = girdled(p[0], y, p[2]);
    return [p[0], y + wing, p[2] + bowl];
  };
  const e = 5e-4;
  const spot = (x: number, y: number): Spot => {
    const p = at(x, y);
    const [l, r, d, u, o] = [
      at(x - e, y),
      at(x + e, y),
      at(x, y - e),
      at(x, y + e),
      at(x, y, 0.01),
    ];
    const n = unit(cross(r.map((c, i) => c - l[i]) as Vec3, u.map((c, i) => c - d[i]) as Vec3));
    const f = n.reduce((s, c, i) => s + c * (o[i] - p[i]), 0) < 0 ? -1 : 1;
    return [p, n.map(c => c * f) as Vec3];
  };
  const rows = ys.map(y => {
    // On the joints the skin's ring at this height hangs on.
    const [, , , u] = trunkAt(y);
    const g = Math.min(Math.floor(u), TRUNK.chain.length - 2);
    return out.row(
      all.map(k => spot(xAt(k, y), y)),
      TRUNK.chain[g],
      TRUNK.chain[g + 1],
      u - g,
    );
  });
  const buried = (i: number, j: number) => rise(xAt(all[j], ys[i]), ys[i]) < 0.5 * -MELT.sink;
  for (let i = 1; i < rows.length; i++) {
    for (let j = 1; j < all.length; j++) {
      // None where it lies wholly under the skin.
      if (buried(i - 1, j - 1) && buried(i, j - 1) && buried(i, j) && buried(i - 1, j)) {
        continue;
      }
      out.tri(rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], JACKET);
      out.tri(rows[i - 1][j - 1], rows[i][j], rows[i - 1][j], JACKET);
    }
  }
  return out;
};
