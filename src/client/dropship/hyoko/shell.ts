// The Hyoko's armour: a white shell with a chamfer all round, a seam cut in it and a small hatch seen close; and what
// glows on it, a flat light.
import type { Vec3 } from '../../mesh';
import { piece } from '../../emblem/emit';
import { sinHash2 } from '../../shape/sinhash';
import { along } from '../../shape/vec';
import { lathed } from '../../caves/ship/kit';
import { BLACK, CYAN, FROST, SLATE, WEAR } from './data';
import { facing, onQuad, partOf, plateOn } from '../solid';
import type { Quad } from '../solid';

export interface ShellLook {
  /** The point it turns its back to. */
  from: Vec3;
  t: number;
  lod: number;
  seed: number;
  /** A seam and a hatch cut in it. */
  cut?: boolean;
}

/** `q` pushed out by `d` along its own normal. */
export const off = (q: Quad, from: Vec3, d: number): Quad => {
  const n = facing(q, from);
  return q.map(p => along(p, n, d)) as unknown as Quad;
};
/** A flat patch on `q`: a light, or a line. */
export const flat = (out: number[], q: Quad, from: Vec3, rgb: readonly number[], l = -1) =>
  piece(out, [...q], facing(q, from), rgb as number[], l);

export const shell = (
  out: number[],
  q: Quad,
  rgb: readonly number[],
  { from, t, lod, seed, cut = false }: ShellLook,
) => {
  plateOn(out, q, rgb, { from, t, lod, seed, wear: rgb === BLACK ? 0 : WEAR });
  if (lod < 3 || !cut) {
    return;
  }
  const top = off(q, from, t + 0.004);
  const [w, h] = [
    Math.hypot(...q[1].map((v, i) => v - q[0][i])),
    Math.hypot(...q[3].map((v, i) => v - q[0][i])),
  ];
  const at = 0.28 + 0.44 * sinHash2(seed, 71);
  // A seam across it, one along from there to its end.
  const [a, b] = [0.007 / w, 0.007 / h];
  flat(out, partOf(top, [at - a, at + a], [0.03, 0.97]), from, SLATE);
  const v = 0.3 + 0.4 * sinHash2(seed, 72);
  flat(out, partOf(top, at > 0.5 ? [0.03, at] : [at, 0.97], [v - b, v + b]), from, SLATE);
  if (seed % 2) {
    return;
  }
  // The hatch, in the larger part: its dark gap, its cover, its latch.
  const [u0, v0] = [
    at > 0.5 ? at - 0.5 * at : at + 0.5 * (1 - at),
    v > 0.5 ? v * 0.5 : (1 + v) / 2,
  ];
  const [du, dv] = [Math.min(0.15, w * 0.13) / w, Math.min(0.1, h * 0.13) / h];
  const hole = partOf(top, [u0 - du, u0 + du], [v0 - dv, v0 + dv]);
  flat(out, hole, from, SLATE);
  const cover = partOf(hole, [0.07, 0.93], [0.1, 0.9]);
  flat(out, off(cover, from, 0.005), from, seed % 4 ? rgb.map(c => c * 0.88) : FROST);
  flat(out, partOf(off(cover, from, 0.01), [0.78, 0.88], [0.25, 0.75]), from, SLATE);
};

/** A disc of light at `c` facing along the unit `axis`, a little proud. */
export const eye = (out: number[], c: Vec3, axis: Vec3, r: number, sides: number, rgb = CYAN) =>
  lathed(
    out,
    // Of few sides, it is seen from afar: flat.
    sides < 8
      ? [
          [r, 0.01],
          [0, 0.01],
        ]
      : [
          [r, 0],
          [r * 0.92, 0.015],
          [0, 0.015],
        ],
    sides,
    c,
    axis,
    { rgb, l: -2 },
  );

/** The line from u0 to u1 along a quad at the height `v`, `h` metres high. */
export const strip = (q: Quad, u: readonly [number, number], v: number, h: number): Quad => {
  const tall = Math.hypot(...onQuad(q, 0.5, 1).map((c, i) => c - onQuad(q, 0.5, 0)[i]));
  return partOf(q, u, [v - h / tall / 2, v + h / tall / 2]);
};
