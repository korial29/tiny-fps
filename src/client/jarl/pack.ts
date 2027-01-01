// The power unit on the Jarl's back (data/wear.ts PACK): a bevelled case with three lit vents, a cell of energy on each side
// of it, and the cables that go from them over his shoulders into his breastplate.
import { cross, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { STUFF } from '../guards/data/stuff';
import { quad, vertex } from '../shape/emit';
import { tube } from '../shape/sweep';
import { BRONZE, DARK, EDGE, IRON, METAL, RIB, SUIT } from './data/paint';
import { CABLE, CELLS, PACK } from './data/wear';
import type { Tailor } from './skin';
import { lamp, mirrored } from './wrap';

/** `n` + 1 points of the curve through `k`'s ends, drawn to its middle knots (a Bezier of as many). */
export const curve = (k: readonly Vec3[], n: number): Vec3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    let q = [...k];
    while (q.length > 1) {
      q = q.slice(1).map((p, j) => mix(q[j], p, t));
    }
    return q[0];
  });

export const pack = (t: Tailor, lod: number) => {
  const o: number[] = [];
  const { at, size, cut } = PACK;
  const [w, h, d] = size;
  /** Its outline `k` in from its sides, `z` behind its middle. */
  const ring = (k: number, z: number): Vec3[] => {
    const [x, y] = [w - k, h - k];
    return [
      [x, y - cut],
      [x - cut, y],
      [cut - x, y],
      [-x, y - cut],
      [-x, cut - y],
      [cut - x, -y],
      [x - cut, -y],
      [x, cut - y],
    ].map(([a, b]) => [at[0] + a, at[1] + b, at[2] + z]);
  };
  const last = ring(0.02, d);
  const rings = [
    ring(0, -d),
    ring(0, d - 0.022),
    last,
    last.map((): Vec3 => [at[0], at[1], at[2] + d]),
  ];
  rings.slice(1).forEach((b, i) => {
    const rgb = i === 1 ? mix(IRON, EDGE, 0.5) : IRON;
    b.forEach((_, k) => {
      const l = (k + 1) % b.length;
      const q = [rings[i][k], rings[i][l], b[l], b[k]];
      const n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0])));
      const s = n[0] * (q[0][0] - at[0]) + n[1] * (q[0][1] - at[1]) + n[2] * (q[0][2] - at[2]);
      const m = n.map(c => (s < 0 ? -c : c)) as Vec3;
      quad(
        q,
        () => m,
        c => vertex(o, q[c], m, rgb, METAL),
      );
    });
  });
  for (const y of lod ? [-0.06, 0, 0.06] : [0]) {
    const z = at[2] + d;
    lamp(
      o,
      k => [at[0] + 0.13 * (k - 0.5), at[1] + y, z],
      () => [0, 0, 1],
      0.009,
      1,
      lod,
    );
  }
  const side: number[] = [];
  const { x, z, y, r } = CELLS;
  const [y0, y1] = y;
  // A cell: its two caps, and its glass, lit, between two collars.
  const rows: [number, number, 0 | 1 | 2][] = [
    [y0, 0.004, 0],
    [y0, r * 0.8, 0],
    [y0 + 0.012, r, 0],
    [y0 + 0.07, r, 1],
    [y0 + 0.08, r * 0.78, 2],
    [y1 - 0.08, r * 0.78, 1],
    [y1 - 0.07, r, 0],
    [y1 - 0.012, r, 0],
    [y1, r * 0.8, 0],
    [y1, 0.004, 0],
  ];
  const sides = lod > 2 ? 10 : lod ? 7 : 4;
  const part = (a: number, b: number, layer: number, rgb: (i: number) => Vec3) =>
    tube(
      side,
      rows.slice(a, b).map(([h2]): Vec3 => [x, h2, z]),
      i => [rows[a + i][1]],
      sides,
      (_, i) => rgb(a + i),
      [1, 0, 0],
      false,
      layer,
    );
  part(0, 5, METAL, i => (i === 3 || i === 2 ? mix(IRON, EDGE, 0.35) : IRON));
  part(4, 6, -2, () => STUFF.seam as Vec3);
  part(5, 10, METAL, i => (i === 6 || i === 7 ? mix(IRON, EDGE, 0.35) : IRON));
  if (lod) {
    // Ribbed, its two ends clamped.
    const n = lod > 2 ? 26 : 12;
    const path = curve(CABLE, n);
    tube(
      side,
      path,
      i => [i < 2 || i > n - 2 ? 0.026 : 0.017 + 0.003 * (i % 2)],
      lod > 2 ? 7 : 5,
      (_, i) => (i < 2 || i > n - 2 ? BRONZE : i % 2 ? RIB : mix(SUIT, DARK, 0.5)),
      [1, 0, 0],
      false,
      -1,
    );
  }
  t.solid([...o, ...side, ...mirrored(side)], J.CHEST);
};
