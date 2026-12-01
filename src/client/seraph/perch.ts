// Seraphfall's camps and its heart (docs/SERAPH.md): the perch at each wing's tip, a great plate of
// bone with a ring in its team's colour round the flag; and the heart's basin under the chest, its
// rim, the bowl that hangs under it and the ichor that still glows in it.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { LAYOUT } from '../../shared/seraph/level';
import { BLUE, MID, RED, type Piece } from '../../shared/seraph/constants';
import { BONE, CHAR, ICHOR, MARROW, PLUME, PLUME_EDGE, SHAFT, VESSEL } from './constants';
import { plume } from './feather';
import { ball, blend, grid, noise, rbox, rnd, sm, TAU, tone, tube } from './mesh';
import { bony } from './rib';
import { LEDGE, slab } from './slab';

/** A camp's perch: bone, a deep keel, knuckles under its corners, its team's ring round `flag` (x, z). */
export const perch = (o: number[], p: Piece, flag: number[]) => {
  const { min: lo, max: hi } = p;
  slab(o, p, {
    rgb: BONE,
    edge: PLUME_EDGE,
    under: MARROW,
    keel: 2.6,
    ridge: [1.3, 3],
    wear: 1,
    scallop: 0.09,
  });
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
  // The wrist's coverts: feathers lapping over its rim all round, hanging below it; none where a lane meets it.
  const step = 1.9;
  for (const [k, s] of [
    [2, -1],
    [2, 1],
    [0, -1],
    [0, 1],
  ]) {
    const j = 2 - k;
    const n = Math.floor((hi[j] - lo[j] - 1) / step);
    const pad = (hi[j] - lo[j] - (n - 1) * step) / 2;
    for (let i = 0; i < n; i++) {
      const at: Vec3 = [0, hi[1], 0];
      at[k] = s > 0 ? hi[k] : lo[k];
      at[j] = lo[j] + pad + i * step;
      if (!LAYOUT.some(b => b !== p && near(b, at, 1.6))) {
        covert(
          o,
          at,
          k,
          s,
          2.3 + 0.4 * rnd(i, k + s),
          1.6 + 1.3 * rnd(i, 3 + k + s),
          90 + i * 4 + k + s,
          (i % 2) * 0.035,
        );
      }
    }
  }
  for (const x of [lo[0] + 2, hi[0] - 2]) {
    for (const c of [lo[2] + 2, hi[2] - 2]) {
      ball(o, [x, lo[1] - 0.9, c], [2.4, 1.5, 2.4], 6, q => bony(q, 0.75));
    }
  }
};

/** Whether the box `b` comes within `d` of the point `q` (y counted with a 2.5 m reach). */
const near = (b: Piece, q: Vec3, d: number) =>
  [0, 1, 2].every(
    i => q[i] > b.min[i] - (i == 1 ? 2.5 : d) && q[i] < b.max[i] + (i == 1 ? 2.5 : d),
  );

/**
 * A covert over the rim at `at` (on the top's edge), the rim facing `s` along the axis `k`: it lies
 * on the top 5 cm proud, rolls over the round of the edge and down the ledge 7 cm off it (under
 * SKIN), then hangs out and down, `len` metres past the ledge; `wide` across, a crisp shaft.
 */
const covert = (
  o: number[],
  at: Vec3,
  k: number,
  s: number,
  wide: number,
  len: number,
  id: number,
  lift: number,
) => {
  const j = 2 - k;
  // The profile: metres out from the rim (in, on the top, is negative), metres under the top.
  const prof = [
    [-1.1, -0.03 - lift],
    [-0.3, -0.04 - lift],
    [-0.04 + lift, 0.03 - lift],
    [0.06 + lift, 0.3],
    [0.07 + lift, LEDGE],
    [0.3 + 0.2 * len, LEDGE + 0.5 * len],
    [0.45 + 0.35 * len, LEDGE + len],
  ];
  const lean = 0.5 * (rnd(id, 1) - 0.5);
  // Its outline, root to tip: a rounded root under the next one, widest over the rim, a point.
  const shape = [0.6, 0.95, 1, 1, 0.97, 0.7, 0.08];
  const pale = 0.88 + 0.2 * rnd(id);
  const rows = prof.length - 1;
  grid(o, rows, 2, (i, c) => {
    const [out, down] = prof[i];
    const t = i / rows;
    // Half-width: full over the rim, rounding to the tip.
    const w = (wide / 2) * shape[i];
    const x = c - 1;
    const q: Vec3 = [at[0], at[1] - down, at[2]];
    q[k] += s * out;
    q[j] += x * w + lean * t;
    // The normal: out of the sheet along the profile, tilted across it so the vane is a soft roof.
    const [o0, d0] = prof[Math.max(i - 1, 0)];
    const [o1, d1] = prof[Math.min(i + 1, rows)];
    const m: Vec3 = [0, o1 - o0, 0];
    m[k] = s * (d1 - d0);
    const l = Math.hypot(m[1], m[k]);
    m[1] /= l;
    m[k] /= l;
    m[j] = 0.35 * x;
    const shaft = Math.abs(x) < 0.01;
    const col = blend(
      blend(blend(PLUME, SHAFT, shaft ? 0.6 : 0), PLUME_EDGE, 0.35 * Math.abs(x)),
      CHAR,
      0.55 * sm(t * 1.8 - 0.8),
    );
    return [q, unit(m), tone(col, pale * (1 - 0.18 * Math.abs(x)))];
  });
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
