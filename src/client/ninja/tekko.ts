// The ninja's gloves (the user, 2026-12-06: more detail, the forearm guards' set): a tekko, a small
// domed plate of forged steel on the back of the hand, hinged by a small lame toward the wrist that
// carries the guard (kote.ts) on past it, their edges rolled and lighter as the lames'; and a low
// pad of the glove's cloth over each knuckle in place of the others' hard shell. No stitching: a
// seam fell under a pixel even in the own view at 800 x 500 and cost 1,200 vertices a hand. In the
// hand's own space (glove.ts): x toward the thumb, y out of the back, z toward the fingers.
import { cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { tube } from '../body/fingers';
import type { Ring } from '../body/fingers';
import { RIM } from './pads';

/** Its steel: the guard's and the pads' near black (PAD), forged on a runner. */
const STEEL = [0.14, 0.14, 0.15];
/**
 * The own view's plate, matte (nothing holds its rest place there for the forged shader): this much
 * lighter than STEEL, near the forged guard's tone beside it, so it reads on the black glove.
 */
const MATTE = 2.6;
/** The knuckles' pads, this much lighter than the glove (soldier/hands.ts weaves them as the glove). */
export const PADDED = 1.25;
/**
 * The plate: from `z` to `z` along the hand, its half width at each end, how far it stands off
 * the back of the hand and how far it domes across, the width of its rolled edge and how far that
 * rolls up; the share of its length its end toward the wrist rounds off over, to an arch, and its
 * corners at the knuckles. Then the small lame toward the wrist that hinges it on (`hinge`: its
 * span along the hand and half widths, under the plate's arch).
 */
export const TEKKO = {
  z: [0.028, 0.073],
  w: [0.017, 0.0205],
  off: 0.0016,
  dome: 0.0026,
  roll: [0.0034, 0.0013],
  arch: 0.3,
  corner: 0.16,
  hinge: { z: [0.0135, 0.0335], w: [0.0135, 0.0165], off: 0.0007, dome: 0.0014 },
};
/** The knuckles' pads: across each knuckle (ROOT_X) their half width, half length and height, and where along the hand. */
const PAD = { w: 0.0095, d: 0.0075, h: 0.0024, z: 0.0835 };
/** The knuckles (glove.ts's ROOT_X: the fingers 2.25 cm apart). */
const KNUCKLES = [0, 1, 2, 3].map(i => 0.034 - 0.0225 * i);

type Put = (p: Vec3, n: Vec3) => void;

/** A triangle through `put`, wound to face its normals' way, each corner with its own normal (and its own `before` it is put). */
const tri = (put: Put, ps: Vec3[], ns: Vec3[], before?: (i: number) => void) => {
  const [a, b, c] = ps;
  const f = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  const s = [0, 1, 2].map(d => ns[0][d] + ns[1][d] + ns[2][d]);
  const order = f[0] * s[0] + f[1] * s[1] + f[2] * s[2] < 0 ? [0, 2, 1] : [0, 1, 2];
  for (const i of order) {
    before?.(i);
    put(ps[i], ns[i]);
  }
};

type Plate = { z: number[]; w: number[]; off: number; dome: number; arch: number; corner: number };

/**
 * A domed steel plate over the back of the hand, through `put`: a grid curved with the hand and
 * domed across, its edge rolled up and lighter with a dark line inside the roll (the bevel), then a
 * wall down into the glove all round. `steel` its colour.
 */
const plate = (
  put: Put,
  back: (z: number, x?: number) => number,
  p: Plate,
  steel: number[],
  ink: (f: (r: number) => number[]) => void,
  NU: number,
  NV: number,
  /** The rows and columns added in from each edge, as shares of the roll's width. */
  fine: number[],
) => {
  const [Z0, Z1] = p.z;
  const [rw, rh] = TEKKO.roll;
  /** Across (u, -1 to 1) and along (v, 0 to 1): the point, and how far in from the edge it is (m). */
  const at = (u: number, v: number): [Vec3, number] => {
    const z = Z0 + (Z1 - Z0) * v;
    // Rounded off at both ends, to an arch toward the wrist (`arch`), its corners at the knuckles.
    const end = (t: number, c: number) => Math.sqrt(1 - Math.max(0, 1 - t / c) ** 2);
    const w = (p.w[0] + (p.w[1] - p.w[0]) * v) * end(v, p.arch) * end(1 - v, p.corner);
    const x = u * w;
    const inside = Math.min(w - Math.abs(x), z - Z0, Z1 - z);
    const t = Math.min(inside / rw, 1);
    // The rolled edge: up to rh just in from the edge, then down to the plate's face.
    const roll = rh * Math.sin(Math.PI * Math.min(t * 1.4, 1)) * (t < 1 ? 1 : 0);
    const y = back(z, x) + p.off + p.dome * (1 - u * u) * Math.min(inside / 0.007, 1) + roll;
    return [[x, y, z], inside];
  };
  const us = Array.from({ length: NU + 1 }, (_, i) => -1 + (2 * i) / NU);
  const vs = Array.from({ length: NV + 1 }, (_, i) => i / NV);
  // Finer rows and columns at the edges, for the roll and the line inside it.
  const near = (a: number[], lo: number, hi: number, d: number) =>
    [...a, ...fine.flatMap(f => [lo + d * f, hi - d * f])]
      .filter(q => q >= lo && q <= hi)
      .sort((m, n) => m - n);
  const U = near(us, -1, 1, (2 * rw) / (p.w[0] + p.w[1]));
  const V = near(vs, 0, 1, rw / (Z1 - Z0));
  const P = V.map(v => U.map(u => at(u, v)));
  const N = P.map((row, j) =>
    row.map((_, i) => {
      const [a, b] = [row[Math.max(i - 1, 0)][0], row[Math.min(i + 1, row.length - 1)][0]];
      const [c, d] = [P[Math.max(j - 1, 0)][i][0], P[Math.min(j + 1, P.length - 1)][i][0]];
      const n = unit(
        cross([d[0] - c[0], d[1] - c[1], d[2] - c[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
      );
      return (n[1] < 0 ? n.map(q => -q) : n) as Vec3;
    }),
  );
  /** The shade by how far in from the edge: lighter over the roll (RIM), dark in the line inside it. */
  const shade = (inside: number) => {
    const t = inside / rw;
    return t < 1 ? 1 + (RIM - 1) * (1 - t) ** 0.6 : t < 1.3 ? 0.55 : 1;
  };
  for (let j = 0; j + 1 < P.length; j++) {
    for (let i = 0; i + 1 < U.length; i++) {
      const q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]];
      const n = [N[j][i], N[j][i + 1], N[j + 1][i + 1], N[j + 1][i]];
      for (const c of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const rgb = c.map(k => steel.map(v => v * shade(q[k][1])));
        tri(
          put,
          c.map(k => q[k][0]),
          c.map(k => n[k]),
          k => ink(() => rgb[k]),
        );
      }
    }
  }
  // Its edge's wall, all round: from the rim down into the glove, outward.
  const ring: [number, number][] = [
    ...U.map((u): [number, number] => [u, 0]),
    ...V.slice(1).map((v): [number, number] => [1, v]),
    ...U.slice(0, -1)
      .reverse()
      .map((u): [number, number] => [u, 1]),
    ...V.slice(1, -1)
      .reverse()
      .map((v): [number, number] => [-1, v]),
  ];
  ink(() => steel.map(c => c * RIM));
  const mid: Vec3 = [0, back((Z0 + Z1) / 2), (Z0 + Z1) / 2];
  ring.forEach(([u, v], k) => {
    const [u1, v1] = ring[(k + 1) % ring.length];
    const [a, b] = [at(u, v)[0], at(u1, v1)[0]];
    const [a0, b0]: Vec3[] = [a, b].map(q => [q[0], back(q[2], q[0]) - 0.0004, q[2]]);
    const out = unit([(a[0] + b[0]) / 2 - mid[0], 0, (a[2] + b[2]) / 2 - mid[2]]);
    tri(put, [a, a0, b0], [out, out, out]);
    tri(put, [a, b0, b], [out, out, out]);
  });
};

/**
 * The tekko and the knuckles' pads, through `put`; `back(z, x)` the back of the hand's height,
 * `tint` the glove's colour, `ink` sets the colour `put` writes and `lay` its layer: the plates'
 * `layer` (forged steel on a runner, matte and lighter in the own view, MATTE).
 */
export const tekko = (
  put: Put,
  back: (z: number, x?: number) => number,
  tint: number[],
  layer: number,
  ink: (f: (r: number) => number[]) => void,
  lay: (l: number) => void,
) => {
  // The pads: one low padded swell of the glove's cloth over each knuckle, in place of the others'
  // hard shell, each a squashed dome half sunk in the glove.
  ink(() => tint.map(v => v * PADDED));
  for (const k of KNUCKLES) {
    tube(
      Array.from({ length: 6 }, (_, i) => -1 + i / 2.5).map((s, i, a): Ring => {
        const e = i == a.length - 1 ? 0 : Math.max(Math.sqrt(1 - s * s), 0.12);
        const x = k + s * PAD.w;
        return [
          [-x, back(PAD.z, x) - 0.0006, PAD.z],
          // Round from along the hand to out of its back: tube()'s normals face out.
          [0, 0, PAD.d * e],
          [0, PAD.h * e, 0],
        ];
      }),
      5,
      put,
    );
  }
  const steel = layer == -1 ? STEEL.map(v => v * MATTE) : STEEL;
  lay(layer);
  // The hinge's small lame toward the wrist first, under the plate's arch: they read as joined, and
  // on to the guard past the wrist.
  plate(put, back, { ...TEKKO.hinge, arch: 0.45, corner: 0.12 }, steel, ink, 4, 1, [0.5, 1.15]);
  plate(put, back, TEKKO, steel, ink, 6, 4, [0.5, 1, 1.15]);
  lay(-1);
};
