// Seraphfall's camps and its heart (docs/SERAPH.md): the perch at each wing's tip, a great plate of
// bone with a ring in its team's colour round the flag; and the heart's basin under the chest, its
// rim, the bowl that hangs under it and the ichor that still glows in it.
import type { Vec3 } from '../mesh';
import { BLUE, MID, RED, type Piece } from '../../shared/seraph/constants';
import { BONE, ICHOR, MARROW, PLUME_EDGE, VESSEL } from './constants';
import { plume } from './feather';
import { ball, blend, grid, noise, rbox, rnd, TAU, tone, tube } from './mesh';
import { bony } from './rib';
import { slab } from './slab';

/** A camp's perch: bone, a deep keel, knuckles under its corners, its team's ring round `flag` (x, z). */
export const perch = (o: number[], p: Piece, flag: number[]) => {
  const { min: lo, max: hi } = p;
  slab(o, p, { rgb: BONE, edge: PLUME_EDGE, under: MARROW, keel: 2.6 });
  const red = lo[2] > MID;
  const z = red ? flag[1] : 2 * MID - flag[1];
  const team = red ? RED : BLUE;
  for (const [r, w] of [
    [3.2, 0.16],
    [5.4, 0.09],
  ]) {
    const path = Array.from({ length: 40 }, (_, i): Vec3 => {
      const a = (i / 40) * TAU;
      return [flag[0] + r * Math.cos(a), hi[1] - 0.04, z + r * Math.sin(a)];
    });
    tube(
      o,
      path,
      () => [0.12, w],
      5,
      () => team,
      [0, 1, 0],
      true,
    );
  }
  // The wing cut in its top behind the flag: feathers a finger proud, sunk at their edges.
  const out = red ? 1 : -1;
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    plume(
      o,
      [flag[0] + 2.2 * Math.sin(a), hi[1] + 0.07, z + out * 1.2],
      [Math.sin(a), 0, out * Math.cos(a)],
      6.2 - 0.3 * i * i,
      1.05,
      0,
      0,
      8,
      false,
      70 + i,
    );
  }
  // The ruff: short feathers out from under its ledge and down, on its flanks and between the lanes on its front.
  const hang = (root: Vec3, way: Vec3, id: number) =>
    plume(o, root, way, 5.5 + 2 * rnd(id), 1.6, 0, 0.3, 7, false, 80 + id);
  const y = hi[1] - 1.1;
  for (let c = lo[2] + 1.5; c < hi[2]; c += 2.7) {
    hang([lo[0] + 0.3, y, c], [-1, -0.3, out * 0.3], c);
    hang([hi[0] - 0.3, y, c], [1, -0.3, out * 0.3], c + 1);
  }
  for (const x of [33, 46.3, 49.7, 60]) {
    hang([x, y, red ? lo[2] + 0.3 : hi[2] - 0.3], [0, -0.45, -out], x);
  }
  for (const x of [lo[0] + 2, hi[0] - 2]) {
    for (const c of [lo[2] + 2, hi[2] - 2]) {
      ball(o, [x, lo[1] - 0.9, c], [2.4, 1.5, 2.4], 6, q => bony(q, 0.75));
    }
  }
};

const ichor = (q: Vec3, edge: number) =>
  tone(blend(VESSEL, ICHOR, 0.25 + edge * 0.5), 0.75 + 0.25 * noise(q, 0.7));

/** The basin's rim: a low wall, the vessel's own stuff. */
export const rim = (o: number[], p: Piece) => rbox(o, p.min, p.max, { paint: ichor });

/** The basin's floor, and what nobody touches: the bowl hanging under it, and the pool, a glow that fades to its edge. */
export const basin = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  rbox(o, lo, hi, { paint: ichor });
  const c: Vec3 = [(lo[0] + hi[0]) / 2, lo[1] + 0.3, (lo[2] + hi[2]) / 2];
  ball(
    o,
    c,
    [(hi[0] - lo[0]) / 2 - 0.2, 4.4, (hi[2] - lo[2]) / 2 + 0.4],
    10,
    (q, m) => tone(blend(VESSEL, ICHOR, 0.5 * noise(q, 0.5) ** 3), 0.5 - 0.3 * m[1]),
    undefined,
    -1,
    [5, 10],
  );
  grid(
    o,
    3,
    28,
    (i, j) => {
      const a = (j / 28) * TAU;
      const r = [0, 1.6, 3.2, 4.3][i];
      return [
        [c[0] + r * Math.cos(a), hi[1] + 0.03, c[2] + r * Math.sin(a)],
        [0, 1, 0],
        blend(tone(ICHOR, 1.5), ichor([c[0], hi[1], c[2]], 0), (i / 3) ** 1.5),
      ];
    },
    -2,
  );
};
