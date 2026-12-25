// What lies on the Jarl's body: plates, straps and marks fitted by meeting his skin's distance
// (field.ts meet()) from outside, so that each keeps its height off him wherever it is put.
import { FORGED, GILT, STRIDE, add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import { shell } from '../dictator/surface';
import type { Paint } from '../dictator/surface';
import { ease } from '../shape/ease';
import { sinHash } from '../shape/sinhash';
import { body } from './body';
import { BRONZE, EDGE, IRON, LEATHER } from './data/paint';
import { meet, wayOut } from './field';
import { BIND, onArm } from './rest';

export type Sheet = (u: number, v: number) => Vec3;

/** Cells of a piece at a level of detail (0 far, 1 near, 3 close): `n` close, fewer further. */
export const cellsOf = (n: number, lod: number) =>
  Math.max(2, Math.round(n * (lod > 2 ? 1 : lod ? 0.62 : 0.34)));

export const iron: Paint = () => [IRON, FORGED];
export const bronze: Paint = () => [BRONZE, GILT];
export const hide: Paint = () => [LEATHER, -1];
/** Iron worn bright along its sides, `k` wide. */
export const worn =
  (k = 0.06): Paint =>
  (u, v) => {
    const e = Math.min(u, 1 - u, v, 1 - v) / k;
    return e < 1 ? [mix(EDGE, IRON, e), FORGED] : [IRON, FORGED];
  };
/** Iron with a bronze rim along its two ends, `k` wide. */
export const rimmed =
  (k = 0.1): Paint =>
  (_u, v) =>
    v < k || v > 1 - k ? [BRONZE, GILT] : [IRON, FORGED];

/** How high a plate stands at (u, v): `h`, brought down round its sides over `k` of it: a bevel. */
const crowned = (u: number, v: number, h: number, k = 0.12) =>
  h * (0.35 + 0.65 * ease(Math.min(u, 1 - u) / k) * ease(Math.min(v, 1 - v) / k));

/**
 * A plate round a bone: from `a0` to `a1` about it (radians from ahead, towards his right), the ends of its
 * stretch `v` 0 and 1 where `at` puts them; `off` off the skin, `more` at (u, v) added.
 */
export const round = (
  at: (v: number) => Vec3,
  [ahead, aside]: [Vec3, Vec3],
  [a0, a1]: number[],
  off: number,
  more: (u: number, v: number) => number = () => 0,
  /** From how far out it comes in: short of the other leg, or of the trunk beside an arm. */
  from = 0.62,
): Sheet => {
  return (u, v) => {
    const a = a0 + (a1 - a0) * u;
    const d = unit(
      add(ahead.map(c => c * Math.cos(a)) as Vec3, aside.map(c => c * Math.sin(a)) as Vec3),
    );
    const p = add(at(v), d.map(c => c * from) as Vec3);
    return meet(body, p, d.map(c => -c) as Vec3, crowned(u, v, off) + more(u, v), from);
  };
};
/** The frame of his sculpted right arm: ahead, and out from his side. */
export const ARM_FRAME: [Vec3, Vec3] = [[0, 0, -1], turn(BIND.rot[J.ARM_R], [1, 0, 0])];
export const UPRIGHT: [Vec3, Vec3] = [
  [0, 0, -1],
  [1, 0, 0],
];
/** Down his hanging arm from `y0` to `y1`, carried out. */
export const downArm =
  (y0: number, y1: number) =>
  (v: number): Vec3 =>
    onArm([0.046 * Math.min(1, -(y0 + (y1 - y0) * v) / 0.45), y0 + (y1 - y0) * v, 0]);
/** Up a line at (`x`, `z`) from `y0` to `y1`. */
export const upright =
  (x: number, z: number, y0: number, y1: number) =>
  (v: number): Vec3 => [x, y0 + (y1 - y0) * v, z];

/** The mirror of the vertices `s`, on his left. */
export const mirrored = (s: number[]): number[] => {
  const o: number[] = [];
  for (let i = 0; i < s.length; i += 3 * STRIDE) {
    for (const k of [0, 2, 1]) {
      const q = s.slice(i + k * STRIDE, i + (k + 1) * STRIDE);
      [q[0], q[3]] = [-q[0], -q[3]];
      o.push(...q);
    }
  }
  return o;
};

/** A plate of the sheet `f`: `nu` by `nv` cells close, `thick`, painted `face`, its sides bright. */
export const plate = (
  f: Sheet,
  lod: number,
  nu: number,
  nv: number,
  thick: number,
  face: Paint,
  side: Paint = () => [EDGE, FORGED],
  /** The way it faces in its middle: out of him when absent. */
  out?: Vec3,
): number[] => {
  const o: number[] = [];
  const p = f(0.5, 0.5);
  const n = cross(sub(f(0.5, 0.56), p), sub(f(0.56, 0.5), p));
  const flip = dot(n, out ?? wayOut(body, p)) < 0;
  shell(o, f, cellsOf(nu, lod), cellsOf(nv, lod), thick, face, hide, side, flip);
  return o;
};

/** The point of his skin ahead of (x, y) (`back`: behind it), `off` off it. */
export const front = (x: number, y: number, off: number, back = false): Vec3 =>
  meet(body, [x, y, back ? 0.9 : -0.9], [0, 0, back ? -1 : 1], off, 1);

/**
 * A strap `w` wide laid on him from `a` to `b` (x, y), ahead or behind him, sagging `sag` in its
 * middle.
 */
export const strap = (
  a: number[],
  b: number[],
  w: number,
  off: number,
  back = false,
  sag = 0,
): Sheet => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dy);
  return (u, v) => {
    const s = (u - 0.5) * w;
    return front(
      a[0] + dx * v - (dy / l) * s,
      a[1] + dy * v + (dx / l) * s - sag * 4 * v * (1 - v),
      crowned(u, 0.5, off, 0.3),
      back,
    );
  };
};

/** A healed cut on him along the points `path` (x, y), `w` wide at its middle. */
export const cut = (o: number[], path: number[][], w: number, rgb: Vec3, back = false) => {
  const n = path.length - 1;
  const at = path.map(([x, y], i) => {
    const [p, q] = [path[Math.max(0, i - 1)], path[Math.min(n, i + 1)]];
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(dx, dy) || 1;
    const k = (w / 2) * Math.sin(Math.PI * Math.min(0.94, Math.max(0.06, i / n))) ** 0.6;
    return [-1, 0, 1].map(s =>
      front(x - (dy / l) * k * s, y + (dx / l) * k * s, s ? 0.0015 : 0.005, back),
    );
  });
  for (let i = 0; i < n; i++) {
    for (const s of [0, 1]) {
      const q = [at[i][s], at[i][s + 1], at[i + 1][s + 1], at[i + 1][s]];
      const m = wayOut(body, q[0]);
      for (const t of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [a, b, c] = t.map(k => q[k]);
        const g = cross(sub(b, a), sub(c, a));
        const turned = g[0] * m[0] + g[1] * m[1] + g[2] * m[2] < 0;
        for (const p of turned ? [a, c, b] : [a, b, c]) {
          o.push(...p, ...wayOut(body, p), rgb[0], rgb[1], -1, rgb[2]);
        }
      }
    }
  }
};

/** A steady scatter: the `i`th of its numbers, 0 to 1. */
export const dice = (i: number, k = 0) => sinHash(i * 12.9898 + k * 78.233 + 1.37);
