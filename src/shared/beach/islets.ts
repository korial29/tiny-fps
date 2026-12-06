// Landfall's islets (docs/BEACH.md): granite behind the tail, their form and the boxes they collide with.
import { hash } from '../maths/hash';
import { noise } from '../maths/noise';
import { MID, type V3 } from './constants';
import { FRAME } from './frame';
import { sm, walked } from './ground';

/** The relief's bound, an ellipse round the beach (x, z, and its half axes): out at sea nobody swims past it. */
export const BOUND: [number, number, number, number] = [56, MID, 100, 185];
/**
 * Islets of granite behind the tail, scattered over a wide band of the sea, to run from one to the
 * next over the water (the user, 2026-11-28): red's, each x, z, radius, its top over the water and
 * a seed; blue's are their twins. A jittered grid 9 m apart, a few left out, so most gaps are a
 * jump and some a swim. Most tops are low enough to be caught from the water (a swimmer's feet are
 * SWIM_DEPTH under it, GRAB_MIN to GRAB_MAX under the top); one in five stands too high for that
 * and is reached from a neighbour. Clear of the engine in the lagoon and of the tail's end.
 */
export const ISLETS: number[][] = (() => {
  const out: number[][] = [];
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 9; j++) {
      const h = (k: number) => hash(i, j, 160 + k);
      const x = -36 + 9 * i + 4.5 * (j % 2) + 5 * h(1) - 2.5;
      const z = 133 + 9 * j + 5 * h(2) - 2.5;
      const R = 1.4 + 2 * h(4) * h(7) + 0.6 * h(4);
      // Within the relief's bound, which a swimmer goes no further than, with room to swim round.
      const [u, v] = [(x - 1.6 * R - 3 - BOUND[0]) / BOUND[2], (z + 1.6 * R - BOUND[1]) / BOUND[3]];
      if (h(3) < 0.2 || (x > -6 && z < 148) || u * u + v * v > 1) {
        continue;
      }
      const top = h(5) < 0.2 ? 1.8 + 0.8 * h(6) : 0.3 + 0.9 * h(6);
      out.push([x, z, R, Math.round(top * 32) / 32, 200 + 9 * i + j]);
    }
  }
  return out;
})();
/**
 * Two tall islets on the centre line behind the tail, each written once, with a power-up on its
 * top (the user, 2026-11-28): x, z, radius, top, seed, and 1 for a form the same on both sides of
 * the line. Raised to 5.75 and 6 m and reached only by STEPS (the user, 2026-11-30): the double
 * damage on the nearer, the super armour, higher, on the further.
 */
export const SPIRES: number[][] = [
  [-13, MID, 2, 5.75, 300, 1],
  [-31, MID, 2.1, 6, 301, 1],
];
/**
 * The way up to the spires, red's (blue's are their twins): narrow columns of granite, each about
 * 1.1 m over the one before and 2 m of water from it, a jump that lands on the top with little to
 * spare. A runner who falls short is under the top by less than GRAB_MIN, so no hand catches it: he
 * is in the water and swims back to the first. Islets of ISLETS' kind: x, z, radius, top, seed.
 * To the double damage from the islet at (-15, 140), 1.84 m: three columns round the west of the
 * low islet at (-16, 132.5), then a jump east onto the spire. To the super armour from the islet at
 * (-28.5, 133.4), 1.19 m: east, back west, then south onto the spire. The two ways cross between
 * the second columns, a hop down from the first's to the second's.
 */
export const STEPS: number[][] = [
  [-19.5, 136, 1.1, 2.84375, 310],
  [-20.5, 131, 1.1, 3.8125, 311],
  [-17.2, 127.6, 1, 4.75, 312],
  [-24.5, 135.5, 1.1, 2.15625, 313],
  [-24.8, 131.3, 1, 3.125, 314],
  [-27.5, 128.5, 1, 4.0625, 315],
  [-31.5, 129.2, 1, 5, 316],
];
/**
 * How far down the islets' rounded edge goes from the top, and how much wider an islet is at the
 * bed than at the water: it flares out from 1.4 m under the surface, under a swimmer's feet.
 */
const [CAP, FLARE] = [1, 0.9];
/** How wide the strips an islet collides with are: its walls step by at most this much. */
const STRIP = 1;
/**
 * The form of an islet: how far it reaches from its middle (x, `mid`, z) along a unit vector, its
 * bed and its top. A slab of granite with a flat top and straight walls, flared out under the water, its edge
 * rounded over the top `CAP` (a superellipse of the power 6); its outline an ellipse turned and
 * stretched by the seed, swollen and shrunk by a low noise round it. Only + - * /, Math.sqrt and
 * the hash: the map's boxes come from it.
 */
export const isletOf = (l: number[]) => {
  const [x, z, R, top, s] = l;
  const h = (k: number) => hash(s, k, 171);
  const g = walked(x, z);
  const mid = top - CAP;
  const deep = mid - g + 0.5;
  // A turn about y with no Math.cos: the point of a circle by its rational parameter.
  const t = l[5] ? 0 : 2 * h(1) - 1;
  const [cx, sx] = [(1 - t * t) / (1 + t * t), (2 * t) / (1 + t * t)];
  const [a, b] = [R * (0.9 + 0.25 * h(2)), R * (0.65 + 0.25 * h(3))];
  /** The outline's radius toward the unit (ux, uz). */
  const outline = (ux: number, uz: number): number => {
    const [p, q] = [(ux * cx + uz * sx) / a, (uz * cx - ux * sx) / b];
    // A form on the centre line is its own twin: the noise read the same either side of it.
    const w = l[5] ? Math.abs(uz) : uz;
    const n = 0.7 * noise(1.4 * ux + s, 1.4 * w, s + 5) + 0.3 * noise(4 * ux + s, 4 * w, s + 6);
    return (0.86 + 0.28 * n) / Math.sqrt(p * p + q * q);
  };
  const reach = (u: V3): number => {
    const l = Math.sqrt(u[0] * u[0] + u[2] * u[2]);
    if (l < 1e-6) {
      return u[1] > 0 ? CAP : deep;
    }
    const r = outline(u[0] / l, u[2] / l);
    if (u[1] < 0) {
      // Under the water the wall flares out: where along u it meets it, over a few steps.
      let t = r / l;
      for (let k = 0; k < 6; k++) {
        t = (r * (1 + FLARE * sm((FRAME.water - 0.4 - mid - u[1] * t) / 3.5))) / l;
      }
      return Math.min(t, deep / -u[1]);
    }
    const [p, q] = [l / r, u[1] / CAP];
    const [p2, q2] = [p * p, q * q];
    // The power 6: the sixth root as a square root of a cube root, with no Math.cbrt.
    const v = p2 * p2 * p2 + q2 * q2 * q2;
    let c = 1;
    for (let k = 0; k < 8; k++) {
      c -= (c * c * c - v) / (3 * c * c);
    }
    return 1 / Math.sqrt(c);
  };
  return { g, mid, top, reach, outline };
};
/**
 * The boxes an islet collides with, from the bed to its top: strips STRIP wide across x, each as
 * long along z as the outline over all of the strip, and strips across z the same way, so
 * the walls are met where they are drawn on every side, within the strip's curve.
 */
const isletParts = (l: number[]): number[][] => {
  const [x, z, R] = l;
  const { g, top, outline } = isletOf(l);
  const inside = (dx: number, dz: number) => {
    const d = Math.sqrt(dx * dx + dz * dz) || 1;
    return d <= outline(dx / d, dz / d);
  };
  const edge = (d: number, way: number, across: boolean) => {
    let [a, b] = [0, 1.6 * R];
    for (let k = 0; k < 9; k++) {
      const m = (a + b) / 2;
      [a, b] = (across ? inside(way * m, d) : inside(d, way * m)) ? [m, b] : [a, m];
    }
    return way * a;
  };
  const out: number[][] = [];
  for (const across of [false, true]) {
    // On the centre line the strips across z lie the same either side of it.
    const from = l[5] && across ? -Math.ceil(1.6 * R) - STRIP / 2 : -1.6 * R;
    for (let d0 = from; d0 < 1.6 * R; d0 += STRIP) {
      const d = [0.05, 0.5, 0.95].map(u => d0 + STRIP * u);
      if (d.every(v => (across ? inside(0, v) : inside(v, 0)))) {
        const lo = Math.max(...d.map(v => edge(v, -1, across)));
        const hi = Math.min(...d.map(v => edge(v, 1, across)));
        if (hi - lo > 0.4) {
          out.push(
            across
              ? [x + lo, g - 0.5, z + d0, x + hi, top, z + d0 + STRIP]
              : [x + d0, g - 0.5, z + lo, x + d0 + STRIP, top, z + hi],
          );
        }
      }
    }
  }
  return out;
};
export const ISLES = [...ISLETS, ...STEPS].flatMap(isletParts);
export const SPIRE_PARTS = SPIRES.flatMap(isletParts);
