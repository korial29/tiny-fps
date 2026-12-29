// What carries the Hyoko ship's rotors: a long blade a side, square ahead and swept up behind, the beams that hold it
// between the rotors, and the trunnions they tilt on, one on the hull and one in the blade.
import type { Vec3 } from '../../mesh';
import { paired } from '../../caves/ship/kit';
import { piece } from '../../emblem/emit';
import { PODS } from '../../../shared/tactics/dropship/data';
import { BLACK, CYAN, FROST, INK, SLATE, SNOW, STEEL, TRUNNION, WING } from './data';
import { bar } from '../lathe';
import { PIVOT_Y } from '../pods';
import { box, partOf, wedge } from '../solid';
import type { Quad } from '../solid';
import { facets } from '../../shape/sweep';
import { lerp } from '../../shape/vec';
import { eye, flat, off, shell } from './shell';

export const wings = (all: number[], lod: number, paint: number[]) =>
  paired(all, o => {
    blade(o, lod, paint);
    for (const z of WING.beams) {
      beam(o, lod, z, paint);
    }
    if (lod) {
      for (const [, z] of PODS) {
        trunnions(o, lod, z, paint);
      }
    }
  });

/** The blade's foot and top at `z`. */
const heights = (z: number): [number, number] => {
  const { at } = WING;
  const past = at.findIndex(([d]) => d > z);
  const k = past < 0 ? at.length - 2 : Math.max(0, past - 1);
  const [a, b] = [at[k], at[k + 1]];
  const t = (z - a[0]) / (b[0] - a[0]);
  return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
};

const blade = (o: number[], lod: number, paint: number[]) => {
  const [x0, x1] = WING.x;
  const rows = lod ? WING.at : [WING.at[0], WING.at[3], WING.at[4], WING.at[5]];
  const e = 0.045;
  const rings = rows.map(([z, a, b]): Vec3[] =>
    lod
      ? [
          [x0, a, z],
          [x1 - e, a, z],
          [x1, a + e, z],
          [x1, b - e, z],
          [x1 - e, b, z],
          [x0, b, z],
        ]
      : [
          [x0 - 0.05, a, z],
          [x1, a, z],
          [x1, b, z],
          [x0 - 0.05, b, z],
        ],
  );
  facets(o, rings, (_, k) => SLATE.map(c => c * (k === 3 || k === 4 ? 1.35 : 1)));
  const last = rings.length - 1;
  piece(o, rings[0], [0, 0, -1], SLATE);
  piece(o, rings[last], [0, 0, 1], lod ? CYAN : SLATE, lod ? -2 : -1);
  if (!lod) {
    return;
  }
  const from: Vec3 = [3, 2.6, 0];
  /** A band of the outer face between two of its heights, from z to z. */
  const band = (z: readonly [number, number], v: readonly [number, number], x: number): Quad => {
    const [p, q] = z.map(heights);
    const h = ([a, b]: [number, number], t: number) => lerp(a, b, t);
    return [
      [x, h(p, v[0]), z[0]],
      [x, h(q, v[0]), z[1]],
      [x, h(q, v[1]), z[1]],
      [x, h(p, v[1]), z[0]],
    ];
  };
  // The light along its foot, outside and in.
  for (let k = 1; k < WING.at.length; k++) {
    const z = [WING.at[k - 1][0], WING.at[k][0]] as const;
    flat(o, band(z, [0.13, 0.25], x1 + 0.004), from, CYAN, -2);
    flat(o, band(z, [0.13, 0.25], x0 - 0.004), [5, 2.6, 0], CYAN, -2);
  }
  const [s0, s1] = WING.shell;
  const mid = (s0 + s1) / 2;
  shell(o, band([s0, mid - 0.03], [0.32, 0.93], x1), SNOW, {
    from,
    t: 0.03,
    lod,
    seed: 481,
    cut: true,
  });
  shell(o, band([mid + 0.03, s1], [0.32, 0.93], x1), SNOW, { from, t: 0.03, lod, seed: 482 });
  // Its top painted over the middle: the ship's colour from above.
  const lid: Quad = [
    [x0 + 0.01, heights(s0)[1] + 0.004, s0],
    [x1 - e, heights(s0)[1] + 0.004, s0],
    [x1 - e, heights(s1)[1] + 0.004, s1],
    [x0 + 0.01, heights(s1)[1] + 0.004, s1],
  ];
  flat(o, lid, [4.3, 0, 0], paint);
  if (lod < 3) {
    return;
  }
  // Panels cut in the blade's ends, a painted tail, small hatches.
  for (const [z, v, rgb] of [
    [[-3.3, -2.3], [0.36, 0.9], FROST],
    [[2.3, 3.4], [0.36, 0.9], FROST],
    [[4.75, 5.55], [0.36, 0.86], paint],
    [[-4.98, -4.45], [0.36, 0.86], SNOW],
  ] as const) {
    shell(o, band(z, v, x1), rgb, { from, t: 0.016, lod, seed: 483 + Math.round(z[0]) });
  }
  for (const z of [-2.8, 0.8, 1.4, 2.85]) {
    const q = band([z - 0.11, z + 0.11], [0.5, 0.72], x1 + (Math.abs(z) < 2 ? 0.034 : 0.021));
    flat(o, q, from, INK);
    flat(o, partOf(off(q, from, 0.004), [0.1, 0.9], [0.14, 0.86]), from, STEEL);
  }
};

/** The beam from the hull to the blade at `z`: white over a dark spar, a stroke of paint along its back. */
const beam = (o: number[], lod: number, z: number, paint: number[]) => {
  const fine = lod > 2;
  const end = (x: number, h: number, [a, b]: readonly [number, number], y: number): Quad => [
    [x, a, z - h],
    [x, a, z + h],
    [x, b, z + h - y],
    [x, b, z - h + y],
  ];
  const [p, q] = [end(1.4, 0.5, [2.33, 2.98], 0.06), end(WING.x[0], 0.24, [2.59, 2.85], 0.03)];
  wedge(o, p, q, FROST, { bevel: fine ? 0.04 : 0, but: lod ? [0, 1] : [0, 1, 2] });
  const up = (x: number, w: number): Vec3[] => {
    const t = (x - 1.4) / (WING.x[0] - 1.4);
    return [-1, 1].map((s): Vec3 => [x, lerp(2.98, 2.85, t) + 0.008, z + s * w]);
  };
  const line = (x0: number, x1: number, w0: number, w1: number): Quad => {
    const [[a, b], [c, d]] = [up(x0, w0), up(x1, w1)];
    return [a, c, d, b];
  };
  flat(o, line(1.95, 4.0, 0.2, 0.12), [3, 0, z], paint);
  if (!fine) {
    return;
  }
  // The gap where it leaves the hull, its light; seams across it; the spar and its cable under it.
  flat(o, line(1.8, 1.84, 0.42, 0.42), [3, 0, z], CYAN, -2);
  for (const x of [2.45, 3.3]) {
    const w = lerp(0.4, 0.2, (x - 1.4) / 2.84);
    flat(o, off(line(x, x + 0.018, w, w), [3, 0, z], 0.004), [3, 0, z], INK);
  }
  wedge(o, end(1.6, 0.2, [2.27, 2.45], 0), end(4.2, 0.11, [2.53, 2.66], 0), SLATE, {
    but: [0, 1, 3],
  });
  bar(o, [1.7, 2.3, z + 0.27], [4.2, 2.56, z + 0.16], [0.025, 0.02], 5, BLACK);
  // The bracket that clasps the blade.
  box(o, [4.225, 2.72, z], [0.03, 0.19, 0.3], SLATE);
};

const trunnions = (o: number[], lod: number, z: number, paint: number[]) => {
  const { r, hull, wing } = TRUNNION;
  const fine = lod > 2;
  const n = fine ? 14 : 7;
  const at = (x: number): Vec3 => [x, PIVOT_Y, z];
  bar(o, at(1.42), at(hull - 0.13), [r + 0.09, r + 0.07], n, SNOW, 'b');
  bar(o, at(hull - 0.14), at(hull), [r, r], n, SLATE, 'b');
  // Through the blade: its cap outside.
  const out = WING.x[1];
  bar(o, at(out - 0.01), at(out + 0.035), [r - 0.01, r - 0.03], n, paint, 'b');
  if (!fine) {
    return;
  }
  bar(o, at(wing + 0.008), at(wing - 0.006), [r + 0.02, r + 0.02], n, STEEL, 'b');
  eye(o, at(out + 0.036), [1, 0, 0], 0.05, 8);
  bar(o, at(hull - 0.2), at(hull - 0.17), [r + 0.1, r + 0.1], n, INK, 'b');
  // The actuator that tilts it, from the hull's shoulder.
  const s = z < 0 ? 1 : -1;
  bar(o, [1.62, 2.62, z + s * 0.62], [1.72, 2.68, z + s * 0.36], [0.055, 0.055], 8, SLATE, true);
  bar(o, [1.72, 2.68, z + s * 0.36], [1.78, 2.72, z + s * 0.14], [0.03, 0.03], 6, STEEL);
};
