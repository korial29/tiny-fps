// The plasma pistol's grip and its trigger (the user, 2026-12-06: the same gun, its grip and its
// details finer). Model space as sidearm.ts: the middle of the grip at the origin, x right, y up,
// the muzzle toward -z.
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { sgn, tube } from '../loft';
import type { Paint } from '../loft';
import { metal, shade } from '../paint';
import { flat } from '../rifle';

/** Up the grip, forward and up: the battery's way in (reload.ts's UP_GRIP), and across it toward its front. */
export const GRIP_UP = [0.447, 0.894];
export const GRIP_FRONT = [0.894, -0.447];

/**
 * A ring of the grip: how far up it from the origin, its half width, how far its front stands
 * forward of the line up the grip and how far its back stands behind it.
 */
export type GripRing = [s: number, a: number, front: number, back: number];

/**
 * Near: from inside the lower shell, a fillet out of it, the finger grooves on the front (the
 * little, ring and middle fingers; the index on the trigger above them), the palm swell on the
 * back, then the beavertail flaring back and up into the body over the web of the hand. The
 * battery (1.6 cm round, up to 5 mm under the origin) stays inside.
 */
export const GRIP: GripRing[] = [
  [-0.07, 0.023, 0.018, 0.023],
  [-0.06, 0.023, 0.0195, 0.021],
  [-0.051, 0.0195, 0.0185, 0.0188],
  [-0.042, 0.0172, 0.017, 0.018],
  [-0.031, 0.0175, 0.0178, 0.0186],
  [-0.02, 0.0182, 0.017, 0.0195],
  [-0.008, 0.0195, 0.0192, 0.0204],
  [0.004, 0.0193, 0.0175, 0.0207],
  [0.017, 0.0191, 0.019, 0.0202],
  [0.032, 0.0192, 0.0174, 0.0196],
  [0.046, 0.0215, 0.0178, 0.0214],
  [0.058, 0.0265, 0.0192, 0.027],
  [0.072, 0.032, 0.021, 0.033],
  [0.086, 0.032, 0.019, 0.03],
];
/** How far under the grip's first ring its foot closes. */
const POMMEL = 0.004;
/** Far: the same outline without its grooves. */
export const GRIP_FAR: GripRing[] = [
  [-0.07, 0.023, 0.018, 0.023],
  [-0.051, 0.0225, 0.0195, 0.019],
  [0, 0.0194, 0.0182, 0.0202],
  [0.046, 0.0215, 0.0178, 0.0214],
  [0.064, 0.029, 0.02, 0.03],
  [0.086, 0.032, 0.019, 0.03],
];

/** Point `k` of `n` round the grip's ring `r`. */
const gripPoint = ([s, a, front, back]: GripRing, k: number, n: number): Vec3 => {
  const t = (k * Math.PI * 2) / n;
  const [c, w] = [sgn(Math.cos(t)), sgn(Math.sin(t))];
  const d = w * (w > 0 ? front : back);
  return [a * c, s * GRIP_UP[1] + d * GRIP_FRONT[1], -(s * GRIP_UP[0] + d * GRIP_FRONT[0])];
};

/**
 * Appends the surface through `rings` (each `n` points round, or 1: a tip), each two in turn
 * joined; triangles wound outward from the middle of the two rings, with smooth normals.
 */
export const skin = (out: Out, rings: Vec3[][], paint: Paint) => {
  const P = rings.flat();
  const N: Vec3[] = P.map(() => [0, 0, 0]);
  const T: number[] = [];
  let at = 0;
  const rows = rings.map(r => r.map(() => at++));
  const n = Math.max(...rings.map(r => r.length));
  rows.slice(1).forEach((r1, k) => {
    const r0 = rows[k];
    const mid = [0, 1, 2].map(
      d => [...r0, ...r1].reduce((m, i) => m + P[i][d], 0) / (r0.length + r1.length),
    );
    for (let i = 0; i < n; i++) {
      const [p, q, r, s] = [
        r0[i % r0.length],
        r0[(i + 1) % r0.length],
        r1[(i + 1) % r1.length],
        r1[i % r1.length],
      ];
      for (const t of [
        [p, q, r],
        [p, r, s],
      ]) {
        if (new Set(t).size < 3) {
          continue;
        }
        const [u, v] = [1, 2].map(j => [0, 1, 2].map(d => P[t[j]][d] - P[t[0]][d]));
        const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const flip = [0, 1, 2].reduce((d, j) => d + f[j] * (P[t[0]][j] - mid[j]), 0) < 0;
        T.push(...(flip ? [t[0], t[2], t[1]] : t));
        for (const j of t) {
          [0, 1, 2].forEach(d => (N[j][d] += flip ? -f[d] : f[d]));
        }
      }
    }
  });
  for (const j of T) {
    const l = Math.hypot(...N[j]) || 1;
    const nn = N[j].map(v => v / l) as Vec3;
    out.push(...P[j], ...nn, ...paint(P[j], nn));
  }
};

/** The grip at a level of detail (0 far, 1 near): its rings round, its ends sunk in the shell and the body. */
export const grip = (out: Out, lod: number) => {
  const [rings, n] = lod ? [GRIP, 10] : [GRIP_FAR, 8];
  // Its foot rounded off round the battery's mouth, the pommel, closed by a point just under it.
  const [s0] = rings[0];
  skin(
    out,
    [
      [gripPoint([s0 - POMMEL, 0, 0, 0], 0, n)],
      ...rings.map(r => Array.from({ length: n }, (_, k) => gripPoint(r, k, n))),
    ],
    metal(0.1),
  );
  if (lod) {
    ribs(out);
  }
};

/** The dark violet of the grooves cut across the grip's flanks. */
const groove = shade([0.03, 0.01, 0.07], [0.09, 0.03, 0.18]);
/** The grooves across each flank of the grip, up it: where, and how far round toward front and back. */
export const RIBS = [-0.038, -0.025, -0.012, 0.001, 0.014, 0.027];
const RIB = { w: 0.0007, d: 0.0095, out: 0.0005 };

/** The grip's surface at `s` up it, `d` toward its front, on side `x` (1 right): from GRIP's rings, between them linearly. */
const flank = (s: number, d: number, x: number): Vec3 => {
  const i = GRIP.findIndex(r => r[0] > s) - 1;
  const t = (s - GRIP[i][0]) / (GRIP[i + 1][0] - GRIP[i][0]);
  const [a, front, back] = [1, 2, 3].map(k => GRIP[i][k] + (GRIP[i + 1][k] - GRIP[i][k]) * t);
  const e = Math.abs(d) / (d > 0 ? front : back);
  const w = x * (a * (1 - e ** 2.5) ** 0.4 + RIB.out);
  return [w, s * GRIP_UP[1] + d * GRIP_FRONT[1], -(s * GRIP_UP[0] + d * GRIP_FRONT[0])];
};

/** Appends the ribs (RIBS) on both flanks, each in two pieces round the flank's curve. */
const ribs = (out: Out) => {
  for (const x of [-1, 1]) {
    for (const s of RIBS) {
      for (const [d0, d1] of [
        [-RIB.d, 0],
        [0, RIB.d],
      ]) {
        const q = [
          flank(s - RIB.w, d0, x),
          flank(s - RIB.w, d1, x),
          flank(s + RIB.w, d1, x),
          flank(s + RIB.w, d0, x),
        ];
        // Wound to face out of the flank.
        flat(out, x > 0 ? q : [q[0], q[3], q[2], q[1]], [x, 0, 0], groove);
      }
    }
  }
};

/**
 * The trigger: a blade curving down and back from under the body, in front of the grip, where
 * the index lies: forward, up, half width, half thickness, as a tube's stations.
 */
export const TRIGGER: [number, number, number, number][] = [
  [0.0465, 0.066, 0.0045, 0.0037],
  [0.0445, 0.044, 0.0048, 0.0036],
  [0.0415, 0.027, 0.0042, 0.003],
  [0.0375, 0.014, 0.0034, 0.0024],
];

/** Appends the trigger (TRIGGER), closed at its tip, in dark violet. */
export const trigger = (out: Out, lod: number) => {
  const [f, y] = TRIGGER[TRIGGER.length - 1];
  tube(out, [...TRIGGER, [f - 0.0015, y - 0.0006, 0, 0]], lod ? 6 : 4, metal(0.45));
};
