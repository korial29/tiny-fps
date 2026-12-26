// The covers the yard draws itself (the plant is Highline's own, highline/plant.ts): blast walls of cast
// concrete, containers with ribbed sides and barred doors, stacks of ammunition crates with a rack of the
// robot's own shells among them. Each fills its box (shared/yard/level.ts), which stops shots and bodies.
import { BLASTS, CONTAINERS, DECK, STACKS } from '../../shared/yard/data';
import { TEX } from '../../shared/types';
import { hash } from '../../shared/maths/hash';
import type { Vec3 } from '../mesh';
import { ink, facet, rod, run, slab, stripes } from './kit';
import type { Paint, Shop } from './kit';

/** Three segments side by side, a flared foot, a groove between two; a cobalt band, their numbers in bars, striped heads. */
const blast = (s: Shop, [x0, z0, x1, z1, h]: readonly number[], id: number) => {
  const n = 3;
  const w = (x1 - x0) / n;
  const m = (z0 + z1) / 2;
  const [f, t] = [(z1 - z0) / 2, 0.34];
  const y = DECK;
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 + i * w + 0.015, x0 + (i + 1) * w - 0.015];
    const light = 0.86 + 0.12 * hash(i, id, 611);
    const cast = ink(s, s.full.base, 'plain', light);
    // The foot, then the wall on it: two convex pieces.
    run(
      cast,
      [
        [m - f, y],
        [m - f, y + 0.32],
        [m - t, y + 0.75],
        [m + t, y + 0.75],
        [m + f, y + 0.32],
        [m + f, y],
      ],
      0,
      a,
      b,
      0.04,
    );
    run(
      cast,
      [
        [m - t, y + 0.75],
        [m - t + 0.05, y + h - 0.08],
        [m - t + 0.12, y + h],
        [m + t - 0.12, y + h],
        [m + t - 0.05, y + h - 0.08],
        [m + t, y + 0.75],
      ],
      0,
      a,
      b,
      0.05,
    );
    for (const e of [-1, 1]) {
      const face = m + e * (t - 0.02);
      const c = (a + b) / 2;
      const box = (
        k: ReturnType<typeof ink>,
        u0: number,
        u1: number,
        v0: number,
        v1: number,
        d: number,
      ) =>
        slab(
          k,
          [u0, y + v0, Math.min(face, face + e * d)],
          [u1, y + v1, Math.max(face, face + e * d)],
          0.012,
        );
      box(ink(s, s.full.base, 'cobalt', 1), a + 0.05, b - 0.05, 1.85, 2.2, 0.022);
      stripes(
        s,
        s.full.base,
        [a + 0.05, y + h - 0.42, face - e * 0.02 + e * 0.006],
        [b - a - 0.1, 0, 0],
        [0, 0.26, 0],
        [0, 0, e],
        0.42,
      );
      // Its number, in bars; two lifting eyes, a drain at the foot.
      for (let k = 0; k <= (i + id) % 3; k++) {
        box(
          ink(s, s.flat.near, 'soot', 1.6),
          c - 0.24 + 0.17 * k,
          c - 0.14 + 0.17 * k,
          1.35,
          1.7,
          0.024,
        );
      }
      const eye = ink(s, s.flat.near, 'gun', 0.7);
      for (const u of [a + 0.22, b - 0.22]) {
        box(eye, u - 0.07, u + 0.07, 2.36, 2.5, 0.05);
      }
    }
    slab(
      ink(s, s.flat.base, 'soot', 1),
      [(a + b) / 2 - 0.22, y, m - f - 0.005],
      [(a + b) / 2 + 0.22, y + 0.12, m + f + 0.005],
      0.02,
    );
  }
  // Clamps over the joints.
  for (let i = 1; i < n; i++) {
    const x = x0 + i * w;
    slab(
      ink(s, s.flat.base, 'gun', 0.8),
      [x - 0.17, y + h - 0.22, m - t - 0.02],
      [x + 0.17, y + h + 0.045, m + t + 0.02],
      0.03,
    );
  }
};

/** A container, its long side along z: posts, rails and corner castings, ribbed sides and roof, barred doors at its south end. */
const container = (s: Shop, [x0, z0, x1, z1, h]: readonly number[], paint: Paint) => {
  const y = DECK;
  const top = y + h;
  const frame = ink(s, s.full.base, paint, 0.72);
  const skin = ink(s, s.full.base, paint, 1);
  const P = 0.16;
  for (const x of [x0, x1 - P]) {
    for (const z of [z0, z1 - P]) {
      slab(frame, [x, y, z], [x + P, top, z + P], 0.02);
      for (const v of [y, top - 0.18]) {
        slab(
          ink(s, s.flat.near, 'gun', 0.7),
          [x - 0.015, v - (v > y ? -0.02 : 0), z - 0.015],
          [x + P + 0.015, v + 0.19, z + P + 0.015],
          0.02,
        );
      }
    }
    for (const v of [y + 0.04, top - 0.16]) {
      slab(frame, [x + 0.01, v, z0 + P], [x + P - 0.01, v + 0.15, z1 - P], 0.02);
    }
  }
  for (const z of [z0, z1 - P]) {
    for (const v of [y + 0.04, top - 0.16]) {
      slab(frame, [x0 + P, v, z + 0.01], [x1 - P, v + 0.15, z + P - 0.01], 0.02);
    }
  }
  // The sides' ribs, trapezes in plan.
  const [lo, hi] = [y + 0.19, top - 0.16];
  const mid: Vec3 = [(x0 + x1) / 2, (lo + hi) / 2, (z0 + z1) / 2];
  const wave = (k: number): number[][] => [
    [k, 0],
    [k + 0.12, 0],
    [k + 0.17, 0.055],
    [k + 0.29, 0.055],
    [k + 0.34, 0],
  ];
  const n = Math.round((z1 - z0 - 2 * P) / 0.34);
  const step = (z1 - z0 - 2 * P) / n / 0.34;
  for (const e of [-1, 1]) {
    const at = e < 0 ? x0 + 0.075 : x1 - 0.075;
    for (let i = 0; i < n; i++) {
      const q = wave(i * 0.34).map(([a, d]) => [z0 + P + a * step, at + e * d]);
      for (let j = 0; j + 1 < q.length; j++) {
        const [[a, p], [b, r]] = [q[j], q[j + 1]];
        facet(
          skin,
          [
            [p, lo, a],
            [r, lo, b],
            [r, hi, b],
            [p, hi, a],
          ],
          mid,
        );
      }
    }
    // A plate with its stencil, and the ladder's rungs by the door.
    const plate = (u0: number, u1: number, v0: number, v1: number, k: ReturnType<typeof ink>) =>
      slab(
        k,
        [Math.min(at + e * 0.05, at + e * 0.07), v0, u0],
        [Math.max(at + e * 0.05, at + e * 0.07), v1, u1],
        0.008,
      );
    const c = (z0 + z1) / 2;
    plate(c - 0.75, c + 0.75, y + 1.35, y + 2.2, ink(s, s.full.base, 'plain', 0.9, TEX.PAINT));
    for (let k = 0; k < 4; k++) {
      const bars = ink(s, s.flat.near, k < 1 ? 'cobalt' : 'soot', 1.3);
      slab(
        bars,
        [Math.min(at + e * 0.07, at + e * 0.074), y + 2 - 0.17 * k, c - 0.62],
        [Math.max(at + e * 0.07, at + e * 0.074), y + 2.09 - 0.17 * k, c + (k % 2 ? 0.2 : 0.6)],
        0.001,
      );
    }
  }
  // The roof, ribbed across.
  const m = Math.round((z1 - z0) / 0.5);
  slab(skin, [x0 + 0.05, top - 0.1, z0 + 0.05], [x1 - 0.05, top - 0.03, z1 - 0.05], 0.02);
  for (let i = 0; i < m; i++) {
    const z = z0 + 0.25 + (i * (z1 - z0 - 0.5)) / (m - 1);
    slab(
      ink(s, s.flat.near, paint, 1),
      [x0 + 0.2, top - 0.05, z - 0.1],
      [x1 - 0.2, top, z + 0.1],
      0.02,
    );
  }
  // The blind end, and the doors: two leaves, their bars and handles.
  slab(skin, [x0 + P, y + 0.15, z0 + 0.06], [x1 - P, top - 0.12, z0 + 0.12], 0.02);
  for (let i = 0; i < 6; i++) {
    const x = x0 + P + 0.14 + (i * (x1 - x0 - 2 * P - 0.28)) / 5;
    slab(skin, [x - 0.09, y + 0.2, z0 + 0.02], [x + 0.09, top - 0.17, z0 + 0.07], 0.02);
  }
  const c = (x0 + x1) / 2;
  for (const [a, b] of [
    [x0 + P, c - 0.01],
    [c + 0.01, x1 - P],
  ]) {
    slab(skin, [a, y + 0.17, z1 - 0.13], [b, top - 0.14, z1 - 0.06], 0.02);
    slab(
      ink(s, s.full.base, paint, 0.85),
      [a + 0.1, y + 0.3, z1 - 0.08],
      [b - 0.1, y + 1.3, z1 - 0.04],
      0.02,
    );
    slab(
      ink(s, s.full.base, paint, 0.85),
      [a + 0.1, y + 1.45, z1 - 0.08],
      [b - 0.1, top - 0.3, z1 - 0.04],
      0.02,
    );
    for (const x of [a + 0.24, b - 0.24]) {
      const bar = ink(s, s.flat.base, 'gun', 1.2);
      rod(bar, [x, y + 0.14, z1 - 0.015], [x, top - 0.1, z1 - 0.015], 0.025, 6);
      rod(
        ink(s, s.flat.near, 'gun', 1.4),
        [x, y + 1.05, z1 + 0.005],
        [x + (x < c ? 0.2 : -0.2), y + 1.02, z1 + 0.005],
        0.02,
        5,
      );
    }
  }
};

/** One crate along x: planked by its battens, latches, a warning label. */
const crate = (s: Shop, min: Vec3, max: Vec3, seed: number, paint: Paint = 'olive') => {
  const h = (k: number) => hash(seed, k, 617);
  slab(ink(s, s.full.base, paint, 0.82 + 0.3 * h(0)), min, max, 0.035);
  const lid = max[1] - 0.17;
  const dark = ink(s, s.flat.base, paint, 0.6);
  slab(
    dark,
    [min[0] - 0.012, lid - 0.02, min[2] - 0.012],
    [max[0] + 0.012, lid + 0.015, max[2] + 0.012],
    0.008,
  );
  for (const u of [0.14, 0.86]) {
    const x = min[0] + u * (max[0] - min[0]);
    slab(
      dark,
      [x - 0.05, min[1] + 0.02, min[2] - 0.018],
      [x + 0.05, max[1] + 0.012, max[2] + 0.018],
      0.012,
    );
  }
  for (const e of [-1, 1]) {
    const z = e < 0 ? min[2] : max[2];
    const put = (
      k: ReturnType<typeof ink>,
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      d: number,
    ) => slab(k, [x0, y0, Math.min(z, z + e * d)], [x1, y1, Math.max(z, z + e * d)], 0.008);
    const m = (min[0] + max[0]) / 2;
    const a = m - 0.5 + 0.3 * h(1);
    put(ink(s, s.full.near, 'hazard', 1), a, a + 0.34, min[1] + 0.22, min[1] + 0.52, 0.012);
    put(
      ink(s, s.full.near, 'plain', 0.95, TEX.PAINT),
      a + 0.44,
      a + 0.98,
      min[1] + 0.3,
      min[1] + 0.44,
      0.012,
    );
    for (const u of [0.32, 0.68]) {
      const x = min[0] + u * (max[0] - min[0]);
      put(ink(s, s.flat.near, 'gun', 1.2), x - 0.05, x + 0.05, lid - 0.09, lid + 0.09, 0.035);
    }
  }
  for (const [x, e] of [
    [min[0], -1],
    [max[0], 1],
  ]) {
    const c = (min[2] + max[2]) / 2;
    const y = (min[1] + max[1]) / 2;
    rod(
      ink(s, s.flat.near, 'gun', 1),
      [x + e * 0.045, y, c - 0.16],
      [x + e * 0.045, y, c + 0.16],
      0.022,
      5,
    );
  }
};

/** Three layers in the box: crates, then a cradle of shells beside crates, crates again under a strap. */
const stack = (s: Shop, [x0, z0, x1, z1, h]: readonly number[], id: number) => {
  const y = DECK;
  const D = (z1 - z0) / 3;
  const H = (h - 0.14) / 3;
  // The pallet.
  for (const z of [z0 + 0.1, (z0 + z1) / 2, z1 - 0.1]) {
    slab(
      ink(s, s.full.base, 'soot', 1.5),
      [x0 + 0.03, y, z - 0.1],
      [x1 - 0.03, y + 0.1, z + 0.1],
      0.015,
    );
  }
  slab(ink(s, s.full.base, 'soot', 1.8), [x0, y + 0.09, z0], [x1, y + 0.14, z1], 0.015);
  for (let j = 0; j < 3; j++) {
    const b = y + 0.14 + j * H;
    for (let i = 0; i < 3; i++) {
      const seed = id * 31 + j * 7 + i;
      const k = 0.05 * hash(seed, 9, 619);
      const [a, e] = [z0 + i * D + 0.012, z0 + (i + 1) * D - 0.012];
      if (j === 1 && i === (id ? 0 : 2)) {
        shells(s, [x0 + 0.03, b, a], [x1 - 0.03, b + H, e]);
      } else {
        crate(
          s,
          [x0 + 0.02 + k, b, a],
          [x1 - 0.07 + k, b + H - 0.012, e],
          seed,
          seed % 5 === 3 ? 'gun' : 'olive',
        );
      }
    }
  }
  // Straps down both faces.
  for (const x of [x0 + 0.9, x1 - 0.9]) {
    const strap = ink(s, s.flat.base, 'cobalt', 1.2);
    slab(strap, [x - 0.05, y + 0.1, z0 - 0.03], [x + 0.05, y + h + 0.012, z0 - 0.004], 0.006);
    slab(strap, [x - 0.05, y + 0.1, z1 + 0.004], [x + 0.05, y + h + 0.012, z1 + 0.03], 0.006);
    slab(strap, [x - 0.05, y + h - 0.01, z0 - 0.03], [x + 0.05, y + h + 0.016, z1 + 0.03], 0.006);
  }
};

/** A steel cradle of six heavy shells, their noses out either end by turns. */
const shells = (s: Shop, min: Vec3, max: Vec3) => {
  const steel = ink(s, s.flat.base, 'gun', 0.8);
  for (const x of [min[0], (min[0] + max[0]) / 2 - 0.04, max[0] - 0.08]) {
    slab(steel, [x, min[1], min[2]], [x + 0.08, max[1], min[2] + 0.06], 0.01);
    slab(steel, [x, min[1], max[2] - 0.06], [x + 0.08, max[1], max[2]], 0.01);
    slab(steel, [x, min[1], min[2]], [x + 0.08, min[1] + 0.06, max[2]], 0.01);
    slab(steel, [x, max[1] - 0.07, min[2]], [x + 0.08, max[1] - 0.01, max[2]], 0.01);
  }
  const r = 0.17;
  for (let i = 0; i < 4; i++) {
    const [row, col] = [i >> 1, i & 1];
    const y = min[1] + 0.09 + r + row * 0.4;
    const z = min[2] + 0.1 + r + col * (max[2] - min[2] - 0.2 - 2 * r);
    const e = (row + col) % 2 ? 1 : -1;
    const X = (u: number): Vec3 => [
      e > 0 ? min[0] + u * (max[0] - min[0]) : max[0] - u * (max[0] - min[0]),
      y,
      z,
    ];
    rod(ink(s, s.full.base, 'hazard', 0.72, TEX.STEEL), X(0.02), X(0.6), r, 12);
    rod(ink(s, s.full.base, 'soot', 1.6), X(0.6), X(0.66), r * 0.96, 12);
    rod(ink(s, s.full.base, 'olive', 1), X(0.66), X(0.82), r, 12, r * 0.86);
    rod(ink(s, s.full.base, 'olive', 1), X(0.82), X(0.97), r * 0.86, 12, r * 0.25);
  }
};

export const covers = (s: Shop) => {
  BLASTS.forEach((c, i) => blast(s, c, i));
  CONTAINERS.forEach((c, i) => container(s, c, i ? 'olive' : 'cobalt'));
  STACKS.forEach((c, i) => stack(s, c, i));
};
