// The Krigare ship's arms: a truss of girders from the hull to a yoke bent round the pod, out of all it sweeps as it
// tilts, and the pivot that holds it on its inner side (../legs.test.ts); the ram that tilts it along the truss.
import type { Vec3 } from '../../mesh';
import { beam, bent, paired, pipe } from '../../caves/ship/kit';
import { ARM, BLACK, BRASS, GUN, IRON, STEEL, WORNED } from './data';
import { bar } from '../lathe';
import { PIVOT_Y, podFrames } from '../pods';
import { box, plateOn } from '../solid';
import type { Quad } from '../solid';

export const arms = (out: number[], lod: number, paint: number[]) =>
  paired(out, o => {
    podFrames()
      .filter(({ c }) => c[0] > 0)
      .forEach(({ c }, i) => arm(o, lod, paint, [c[0], PIVOT_Y, c[2]], ARM.z[i], i));
  });

/** The arm of the pod whose pivot is `c`, from `z0` on the hull. */
const arm = (o: number[], lod: number, paint: number[], c: Vec3, z0: number, i: number) => {
  const { rail, w, flat, bend, pivot, x: root } = ARM;
  const fine = lod > 2;
  const f = c[2] < 0 ? 1 : -1;
  /** A point round the pod: across and toward the arm, over the pivot. */
  const at = (x: number, z: number, y = 0): Vec3 => [c[0] + x, c[1] + y, c[2] + f * z];
  const round: [number, number][] = [
    [-flat, -0.12],
    [-flat, bend],
    [-bend, flat],
    [bend, flat],
    [1.12, 1.01],
  ];
  // From the commander's height its hidden end is left out.
  const way = fine ? round : round.slice(1);
  if (!lod) {
    // From afar: one bar from the hull to the pod.
    beam(o, [[root, c[1], z0], at(-0.5, 1.0)], [0.13, 0.42], { rgb: IRON }, { open: true });
    return;
  }
  for (const s of [-1, 1]) {
    const y = s * rail;
    // The yoke's rail, the girder that carries it.
    beam(
      o,
      way.map(([x, z]) => at(x, z, y)),
      [0.13, 0.13],
      { rgb: GUN },
      { open: !fine },
    );
    beam(
      o,
      [[root, c[1] + y, z0], at(-bend + 0.1, flat, y)],
      [0.13, 0.13],
      { rgb: IRON },
      { open: true },
    );
  }
  const between = (p: Vec3, q: Vec3, r: number) =>
    bar(o, [p[0], p[1] - rail, p[2]], [q[0], q[1] + rail, q[2]], [r, r], fine ? 4 : 3, GUN);
  // The truss' webs, zigzag; the yoke's posts.
  const foot: Vec3 = [root, c[1], z0];
  const head = at(-bend, flat);
  const n = fine ? 6 : 1;
  for (let k = 0; k < n; k++) {
    const m = (t: number) => foot.map((v, d) => v + (head[d] - v) * t) as Vec3;
    const [a, b] = [m((k + 0.1) / n), m((k + 0.9) / n)];
    between(k % 2 ? b : a, k % 2 ? a : b, 0.035);
  }
  for (const [x, z] of fine ? way.slice(1) : []) {
    const p = at(x, z);
    between(p, p, 0.05);
  }
  // The pivot: its housing on the hull, its drum.
  const inner = c[0] - pivot.x - 0.02;
  box(o, [1.52, c[1], c[2]], [0.16, 0.3, 0.3], IRON, { but: [5] });
  bar(o, [1.6, c[1], c[2]], [inner, c[1], c[2]], [pivot.r, pivot.r], fine ? 12 : 6, WORNED);
  if (!fine) {
    return;
  }
  bar(o, [inner - 0.05, c[1], c[2]], [c[0] - 1.02, c[1], c[2]], [0.13, 0.13], 8, STEEL);
  // A gusset where the girders meet the yoke, a plate in the team's paint on its far side.
  const flatOn = (x0: number, x1: number, h: number, d: number): Quad => [
    at(x0, d, -h),
    at(x1, d, -h),
    at(x1, d, h),
    at(x0, d, h),
  ];
  const look = { from: c, lod, wear: 0.6, rivets: 0.22 };
  const mid = flatOn(-0.42, 0.42, rail + 0.09, flat + w / 2);
  plateOn(o, mid, i ? IRON : WORNED, { ...look, t: 0.05, seed: 221 + i });
  const end: Quad = [
    at(bend + 0.06, flat + 0.02, -0.25),
    at(1.14, 1.09, -0.25),
    at(1.14, 1.09, 0.25),
    at(bend + 0.06, flat + 0.02, 0.25),
  ];
  plateOn(o, end, paint, { ...look, t: 0.05, seed: 224 + i });
  // The root's shoe on the hull; the ram from it to the yoke's corner, its hose.
  const out = foot[0] + 0.14;
  box(o, [out, c[1], z0], [0.16, rail + 0.16, 0.22], GUN, { bevel: 0.05, but: [5] });
  const [p, q]: Vec3[] = [[root + 0.2, c[1], z0 - f * 0.32], at(-flat + 0.16, bend + 0.42)];
  const m = p.map((v, d) => v + (q[d] - v) * 0.58) as Vec3;
  bar(o, p, m, [0.075, 0.075], 7, BLACK, true);
  bar(o, m, q, [0.042, 0.042], 6, STEEL);
  const hose: Vec3[] = [
    [root + 0.14, c[1] + 0.34, z0],
    at(-1.0, 1.45, 0.36),
    at(-0.3, 1.62, 0.31),
    at(0.5, 1.6, 0.2),
  ];
  pipe(o, bent(hose, 2), 0.035, 4, { rgb: i ? BLACK : BRASS });
};
