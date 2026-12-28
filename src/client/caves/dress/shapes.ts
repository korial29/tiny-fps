// The shapes of what grows and lies in the caves: tubes and domes turned round a bent line, faceted lumps, crystals.
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { cross, sub, unit } from '../../mesh';
import { PIECE } from '../rock/data';

/** What a point of a piece shows, by how far along (0 to 1) and round (0 to 1) it is: u, v, texture and w (mesh.ts). */
export type Coat = (
  along: number,
  round: number,
  p: Vec3,
) => readonly [number, number, number, number];
/** A tint's coat: the palette slot's light packed, its texture in metres. */
export const matt =
  (slot: number, light: number, tex: number): Coat =>
  (_, __, p) => [p[0] + p[2], p[1] + p[2] * 0.3, tex, 2 * slot + Math.max(0, Math.min(1.9, light))];
/** The rock's own coat (rock/glsl.ts), worked out from the point's place: a piece of stone in the tint `slot`, or a cushion of moss (`kind`). */
export const rocky = (slot: number, light: number, kind = PIECE): Coat => {
  const c = [0, kind, TEX.ROCK, 2 * slot + Math.max(0, Math.min(1.9, light))] as const;
  return () => c;
};
/** Its own light, unlit: `a` at the start, `b` at the end, RGB. */
export const glowing =
  (a: Vec3, b: Vec3): Coat =>
  t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -2, a[2] + (b[2] - a[2]) * t];

export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
export const times = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];

/** Two ways across `d`. */
export const across = (d: Vec3): [Vec3, Vec3] => {
  const s = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  return [s, cross(d, s)];
};

interface Corner {
  p: Vec3;
  n: Vec3;
  c: ReturnType<Coat>;
}
/** A triangle turned the way its corners face, each with its own normal, or the face's when `flat`. */
const tri = (out: number[], q: Corner[], flat: boolean) => {
  const f = cross(sub(q[1].p, q[0].p), sub(q[2].p, q[0].p));
  const l = Math.hypot(...f);
  if (l < 1e-9) {
    return;
  }
  const m = add(add(q[0].n, q[1].n), q[2].n);
  const s = f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < 0 ? -1 : 1;
  const face = times(f, s / l);
  for (const { p, n, c } of s < 0 ? [q[0], q[2], q[1]] : q) {
    out.push(...p, ...(flat ? face : n), ...c);
  }
};

/** A ring of a turned piece: its middle and its radius. */
export type Ring = readonly [at: Vec3, r: number];

/** A piece turned round the line of `rings`: smooth, or faceted when `flat`; `rough` jitters each point's radius. */
export const turned = (
  out: number[],
  rings: readonly Ring[],
  sides: number,
  coat: Coat,
  { flat = false, rough = 0, seed = 0 } = {},
) => {
  const n = rings.length;
  const axis = unit(sub(rings[n - 1][0], rings[0][0]));
  const [s, t] = across(axis);
  const pts = rings.map(([c, r], i) => {
    const [a, b] = [rings[Math.max(0, i - 1)], rings[Math.min(n - 1, i + 1)]];
    const len = Math.hypot(...sub(b[0], a[0])) || 1e-3;
    const slope = Math.max(-3, Math.min(3, (a[1] - b[1]) / len));
    return Array.from({ length: sides + 1 }, (_, k): Corner => {
      const e = (2 * Math.PI * (k % sides)) / sides + seed;
      const j = 1 + rough * Math.sin(seed * 7 + (k % sides) * 2.4 + i * 1.7) * (k % 2 ? 1 : 0.6);
      const d = add(times(s, Math.cos(e)), t, Math.sin(e));
      const p = add(c, d, r * j);
      return { p, n: unit(add(d, axis, slope)), c: coat(i / (n - 1), k / sides, p) };
    });
  });
  for (let i = 0; i + 1 < n; i++) {
    for (let k = 0; k < sides; k++) {
      const [a, b, c, d] = [pts[i][k], pts[i][k + 1], pts[i + 1][k + 1], pts[i + 1][k]];
      tri(out, [a, b, c], flat);
      tri(out, [a, c, d], flat);
    }
  }
};

/** A broken stone: a faceted lump of radius `r`, sunk a third in what it lies on, `up` its way out of it. */
export const lump = (out: number[], at: Vec3, up: Vec3, r: number, coat: Coat, seed: number) => {
  const tilt = unit(add(up, [Math.sin(seed * 9), 0, Math.cos(seed * 5)], 0.35));
  const h = r * (0.7 + 0.5 * Math.abs(Math.sin(seed * 3)));
  turned(
    out,
    [
      [add(at, tilt, -0.3 * h), 0.8 * r],
      [add(at, tilt, 0.25 * h), r],
      [add(at, tilt, 0.75 * h), 0.62 * r],
      [add(at, tilt, 0.95 * h), 0],
    ],
    5 + (Math.floor(seed * 10) % 3),
    coat,
    { flat: true, rough: 0.22, seed },
  );
};

/** A chip of stone: a lump of the fewest faces, `r` wide. */
export const chip = (out: number[], at: Vec3, up: Vec3, r: number, coat: Coat, seed: number) => {
  const tilt = unit(add(up, [Math.sin(seed * 9), 0, Math.cos(seed * 5)], 0.6));
  turned(
    out,
    [
      [add(at, tilt, -0.2 * r), r],
      [add(at, tilt, 0.5 * r), 0.66 * r],
      [add(at, tilt, 0.8 * r), 0],
    ],
    4,
    coat,
    { flat: true, rough: 0.2, seed },
  );
};

/** A crystal from `at` along `dir`: a six-sided prism with a cut point, each face a tone apart, brighter to its point. */
export const crystal = (
  out: number[],
  at: Vec3,
  dir: Vec3,
  len: number,
  r: number,
  hue: Vec3,
  seed: number,
) => {
  const coat: Coat = (along, round) => {
    const face = 0.5 + 0.5 * Math.abs(Math.sin(seed * 5 + Math.round(round * 6) * 2.1));
    const k = (0.22 + 0.7 * along) * face;
    const w = along * 0.35 * face;
    const [a, b, c] = hue.map(v => v * k + (0.35 + 0.65 * v) * w);
    return [a, b, -2, c];
  };
  turned(
    out,
    [
      [add(at, dir, -0.12 * len), r * 0.85],
      [add(at, dir, 0.4 * len), r],
      [add(at, dir, 0.78 * len), r * 0.94],
      [add(at, dir, len), 0],
    ],
    6,
    coat,
    { flat: true, seed },
  );
};
