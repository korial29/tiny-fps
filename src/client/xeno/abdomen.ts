// The xenomorph's abdomen after human anatomy (2026-12-10, the user): the costal margin, the
// rectus abdominis' six blocks, in chitin on the trunk's skin (hug.ts) under ribs() in body.ts.
import type { Spot } from '../helmet/maths';
import { cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { MARGIN, RECTUS, RECTUS_LIFT, RECTUS_PAD, RECTUS_RINGS } from './data/body';
import { hug } from './hug';

/** A strand's points, radii and steadying axis. */
export type Cord = [pts: Vec3[], radii: number[], axis: Vec3];

/** The costal margin's height `a` radians round from the front: the rim the cage's ribs stop at. */
export const marginY = (a: number) => {
  const [flank, xiphoid, turn] = MARGIN;
  return xiphoid + (flank - xiphoid) * (Math.sin(Math.min(a, turn)) / Math.sin(turn)) ** 1.15;
};

/**
 * A rectus block's half width `g` of the way down it (0 its top, 1 its bottom): its `head` share
 * at its top widening to its whole, then narrowing toward the pelvis to RECTUS_LIFT[1] of it.
 */
const halfWidth = (inn: number, out: number, head: number) => (g: number) => {
  const e = Math.min(g / 0.9, 1);
  const w = (out - inn) / 2;
  return w * (head + (1 - head) * e * e * (3 - 2 * e)) * (1 - (1 - RECTUS_LIFT[1]) * g * g);
};

/** Metres across the skin per radian round from the front at height `y` on the chest joint. */
const perRadian = (base: number, y: number) =>
  hug([Math.sin(0.2), y, -Math.cos(0.2)], base, 0)[0] / 0.2;

/** The costal margin and the rectus, on the chest joint `base` up the man's rest trunk. */
export const abdomen = (base: number, lod: number): Cord[] => {
  const cords: Cord[] = [];
  const [, , turn, r, out] = MARGIN;
  for (const s of [-1, 1]) {
    // From the flank, round the cage's lower rim, up to the middle: height by how far round,
    // a little convex (the arch's shoulders), steep near the xiphoid.
    const steps = lod ? 10 : 5;
    const pts: Vec3[] = [];
    const radii: number[] = [];
    for (let k = 0; k <= steps; k++) {
      const g = k / steps;
      const a = turn * (1 - g) + 0.04 * g;
      const y = marginY(a);
      radii.push(r * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(g * 1.15, 1)) ** 0.5));
      pts.push(hug([s * 1.1 * Math.sin(a), y, -0.013 - 1.1 * Math.cos(a)], base, out * radii[k]));
    }
    cords.push([pts, radii, [0, 1, 0]]);
  }
  if (!lod) {
    return cords;
  }
  for (const s of [-1, 1]) {
    for (const [top, bottom, inn, out, head = 1] of RECTUS) {
      // A dome its half width round, from under its top to over its bottom, narrowing toward
      // the pelvis (its bottom's radius RECTUS_LIFT[1] of its top's); the angle round that puts
      // its middle at x, read off the skin at its height. A block with a `head` under 1 starts
      // that share of its width and widens down nearly its whole length, its inner edge held: its outer
      // edge slants out under the margin's V (2026-12-10, the user: the top pair cut the ribs).
      const lift = RECTUS_LIFT[0];
      const size = halfWidth(inn, out, head);
      const [r0, r1] = [size(0), size(1)];
      const steps = 4;
      const pts: Vec3[] = [];
      const radii: number[] = [];
      for (let k = 0; k <= steps; k++) {
        const g = k / steps;
        const rk = size(g);
        const y = top - r0 + (bottom + r1 - top + r0) * g;
        const x = inn + rk;
        const th = s * (x / perRadian(base, y));
        radii.push(rk / Math.sqrt(1 - lift * lift));
        pts.push(hug([Math.sin(th), y, -Math.cos(th)], base, lift * radii[k]));
      }
      cords.push([pts, radii, [1, 0, 0]]);
    }
  }
  return cords;
};

/**
 * The rectus abdominis grown out of the skin, a column either side of the linea alba (2026-12-12,
 * the user: the six tubes read as raw blocks, refine them and their surroundings): one smooth
 * sheet per column over RECTUS' blocks, each block a plateau whose shoulders spill a little into
 * the gaps, so the tendinous intersections are soft valleys rather than cuts; across, the sheet
 * rises from the inner edge and falls to the skin with no slope, wider on the outer side, so the
 * column eases into the flank. Its rim is sunk a hair under the skin: no step where they meet.
 * Per side, rows down the column of spots across it (inner edge to outer), in the chest joint's
 * frame (y up, its front -z), for a grid of faces.
 */
export const pads = (base: number, lod: number): Spot[][][] => {
  const [rise, sink, shoulder, flat, fall, wide, inner] = RECTUS_PAD;
  const [block, gap, cols] = RECTUS_RINGS.map(r => r[lod]);
  if (!lod) {
    return [];
  }
  const sizes = RECTUS.map(([, , inn, edge, head = 1]) => halfWidth(inn, edge, head));
  const inn = RECTUS[0][2];
  /** The column's half width at height y: its block's, or between two blocks across a gap. */
  const width = (y: number) => {
    const last = RECTUS.length - 1;
    for (let b = 0; b <= last; b++) {
      const [top, bottom] = RECTUS[b];
      if (y >= bottom || b == last) {
        const g = Math.min(Math.max((top - y) / (top - bottom), 0), 1);
        if (y <= top || b == 0) {
          return sizes[b](g);
        }
        // In the gap over block b: from the bottom of the one above to b's top.
        const above = RECTUS[b - 1][1];
        const t = (above - y) / (above - top);
        return sizes[b - 1](1) + (sizes[b](0) - sizes[b - 1](1)) * t;
      }
    }
    return sizes[last](1);
  };
  /** How much of its plateau the column keeps at height y: 1 on a block, low in a gap. */
  const swell = (y: number) =>
    RECTUS.reduce((sum, [top, bottom]) => {
      const e = (t: number) => {
        const c = Math.min(Math.max(t, 0), 1);
        return c * c * (3 - 2 * c);
      };
      return (
        sum + e((top + shoulder - y) / (2 * shoulder)) * e((y - bottom + shoulder) / (2 * shoulder))
      );
    }, 0);
  // Down the column: its top shoulder, each block and the gap under it, the bottom shoulder.
  const ys: number[] = [];
  const span = (a: number, b: number, n: number, first = false) => {
    for (let k = first ? 0 : 1; k <= n; k++) {
      ys.push(a + ((b - a) * k) / n);
    }
  };
  span(RECTUS[0][0] + shoulder, RECTUS[0][0], gap, true);
  RECTUS.forEach(([top, bottom], b) => {
    span(top, bottom, block);
    span(bottom, b < RECTUS.length - 1 ? RECTUS[b + 1][0] : bottom - shoulder, gap);
  });
  const out: Spot[][][] = [];
  for (const s of [-1, 1]) {
    /** The point at u across (the inner rim -1, the outer 1) at height y, `up` more out. */
    const at = (u: number, y: number, up = 0): Vec3 => {
      const r = width(y);
      // Its plateau's middle `inner` of r off the inner rim; its outer rim where it always was.
      const x = inn + r * inner + u * r * (u > 0 ? wide + 1 - inner : inner);
      const lift = rise * r * swell(y) * (1 - Math.abs(u) ** flat) ** fall - sink;
      const th = s * (x / perRadian(base, y));
      return hug([Math.sin(th), y, -Math.cos(th)], base, lift + up);
    };
    const e = 1e-4;
    const spot = (u: number, y: number): Spot => {
      const p = at(u, y);
      const du = at(Math.min(u + e, 1), y).map((c, i) => c - at(Math.max(u - e, -1), y)[i]) as Vec3;
      const dv = at(u, y + e).map((c, i) => c - at(u, y - e)[i]) as Vec3;
      const n = unit(cross(du, dv));
      const o = at(u, y, 0.01).map((c, i) => c - p[i]);
      const f = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 : 1;
      return [p, n.map(c => c * f) as Vec3];
    };
    // Across: closer toward both rims, where the column turns into the skin.
    const us = Array.from({ length: cols + 1 }, (_, j) => -Math.cos((Math.PI * j) / cols));
    out.push(ys.map(y => us.map(u => spot(u, y))));
  }
  return out;
};
