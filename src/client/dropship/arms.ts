// The dropship's arms and the yokes they hold the engines by. A yoke runs round its duct just clear of all it sweeps as
// it tilts, and holds it at the pivot on its inner side (legs.test.ts).
import type { Vec3 } from '../mesh';
import { beam, paired, pipe } from '../caves/ship/kit';
import { lerp } from '../shape/vec';
import { PODS } from '../../shared/tactics/dropship/data';
import { ARM, BRIGHT, DARK, FRAME, IRON, PALE, PLATE, RIVETS } from './data';
import { bar } from './lathe';
import { PIVOT_Y } from './pods';
import { partOf, plateOn, wedge } from './solid';
import type { Quad } from './solid';

export const arms = (out: number[], lod: number, paint: number[]) =>
  paired(out, o => PODS.forEach(([x, z], i) => arm(o, lod, paint, [x, PIVOT_Y, z], i)));

/** The arm to the pod whose pivot is at `c`, the front one for `i` 0, on the right. */
const arm = (o: number[], lod: number, paint: number[], c: Vec3, i: number) => {
  // Toward the ship's middle.
  const f = i ? -1 : 1;
  const z0 = ARM.z[i];
  const { root, tip } = ARM;
  // From the pivot toward the arm's root, and across it.
  const to = [root.x[0] - c[0], z0 - c[2]];
  const d = to.map(v => v / Math.hypot(...to));
  const e = [d[1] * f, -d[0] * f];
  const level = (k: number): Quad => {
    const [h, x, y] = [root.half[k], root.x[k], root.y[k]];
    const end = (s: number): Vec3 => {
      const w = s * tip.half * (k ? 0.86 : 1);
      return [c[0] + d[0] * tip.r + e[0] * w, c[1] + tip.y[k], c[2] + d[1] * tip.r + e[1] * w];
    };
    return [[x, y, z0 - f * h], [x, y, z0 + f * h], end(1), end(-1)];
  };
  const [lo, hi] = [level(0), level(1)];
  wedge(o, lo, hi, FRAME, { bevel: lod > 2 ? 0.055 : 0, but: lod ? [2, 4] : [2, 3, 4], foot: 0.7 });
  if (!lod) {
    return;
  }
  // Its armour: along its back, the team's band across it, a plate on each side.
  const from: Vec3 = [c[0] + d[0] * 2, 2.6, c[2] + d[1] * 2];
  const look = { from, lod, rivets: RIVETS };
  const over: Quad = [hi[0], hi[3], hi[2], hi[1]];
  plateOn(o, partOf(over, [0.06, 0.6], [0.12, 0.88]), PALE, {
    ...look,
    t: 0.045,
    seed: 41 + i,
    wear: 1,
  });
  plateOn(o, partOf(over, [0.66, 0.9], [0.12, 0.88]), paint, {
    ...look,
    t: 0.045,
    seed: 43 + i,
    wear: 0.8,
  });
  for (const [a, b] of [
    [0, 3],
    [1, 2],
  ].slice(0, lod > 2 ? 2 : 0)) {
    const q = partOf([lo[a], lo[b], hi[b], hi[a]], [0.1, 0.86], [0.2, 0.84]);
    plateOn(o, q, PLATE, { ...look, t: 0.04, seed: 47 + i + a, wear: 0.7 });
  }
  yoke(o, lod, paint, c, f, z0);
};

/** The yoke round the pod's pivot `c`, `f` the way its arm lies, and the pivot's drum. */
const yoke = (o: number[], lod: number, paint: number[], c: Vec3, f: number, z0: number) => {
  const { yoke: Y, pivot, root } = ARM;
  const fine = lod > 2;
  const at = (deg: number, r: number = Y.r, y = 0): Vec3 => {
    const a = (deg * Math.PI) / 180;
    return [c[0] + r * Math.cos(a), c[1] + y, c[2] + f * r * Math.sin(a)];
  };
  const n = fine ? 8 : 5;
  const way = Array.from({ length: n + 1 }, (_, k) => at(lerp(Y.from, Y.to, k / n)));
  // Thinner where it is seen from afar only, which spares its chamfers.
  beam(o, way, [fine ? Y.w : 0.13, Y.h], { rgb: FRAME }, { up: [0, 1, 0], open: !fine });
  // The pivot: its drum on the yoke, its shaft into the duct's boss.
  const [x0, x1] = [pivot.x[0], c[0] - pivot.x[1] - 0.03];
  const sides = fine ? 14 : 8;
  bar(o, [x0, c[1], c[2]], [x1, c[1], c[2]], [pivot.r, pivot.r], sides, PLATE, fine);
  if (!fine) {
    return;
  }
  bar(o, [x1 - 0.05, c[1], c[2]], [c[0] - 1.1, c[1], c[2]], [0.13, 0.13], 8, BRIGHT);
  // The yoke's armour outside, the roller at its end.
  for (const [a, b] of [
    [168, 150],
    [58, 44],
  ]) {
    const r = Y.r + Y.w / 2;
    const q: Quad = [at(a, r, -0.1), at(b, r, -0.1), at(b, r, 0.1), at(a, r, 0.1)];
    const from = at((a + b) / 2, 1);
    plateOn(o, q, a > 100 ? PALE : paint, { from, t: 0.03, lod, seed: a, wear: 0.9 });
  }
  const end = (y: number) => at(Y.to - 1, Y.r, y);
  bar(o, end(-0.2), end(0.2), [0.075, 0.075], 7, BRIGHT, true);
  // The ram that tilts the engine, from the arm's flank to the drum; the hose beside it.
  const [p, q] = [at(140, 1.62, -0.3), at(173, 1.6, -0.2)];
  bar(o, p, p.map((v, k) => lerp(v, q[k], 0.6)) as Vec3, [0.06, 0.06], 7, IRON, true);
  bar(o, p, q, [0.033, 0.033], 5, BRIGHT);
  const hose: Vec3[] = [
    [root.x[1] + 0.08, c[1] + 0.24, z0 - f * 0.5],
    at(130, 1.6, 0.24),
    at(155, 1.5, 0.24),
    at(174, 1.4, 0.18),
  ];
  pipe(o, hose, 0.035, 5, { rgb: DARK });
};
