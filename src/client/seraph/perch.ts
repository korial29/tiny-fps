// Seraphfall's camps and its heart (docs/SERAPH.md): the perch at each wing's tip, a great plate of
// bone with a ring in its team's colour round the flag (the heart's basin is heart.ts).
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { LAYOUT } from '../../shared/seraph/level';
import { BLUE, MID, RED, type Piece } from '../../shared/seraph/constants';
import { BONE, CHAR, MARROW, PLUME, PLUME_EDGE, SHAFT } from './constants';
import { plume } from './feather';
import { cast, vaned } from './matter';
import { ball, rnd, tone } from './mesh';
import { blend } from '../shape/vec';
import { grid } from '../shape/grid';
import { ease } from '../shape/ease';
import { TAU } from '../../shared/physics';
import { tube } from '../shape/sweep';
import { bony } from './rib';
import { LEDGE } from './data';
import { slab } from './slab';
import { relief, wrist } from './camp';

/** A camp's perch: bone, a deep keel, knuckles under its corners, its team's ring round `flag` (x, z). */
export const perch = (o: number[], p: Piece, flag: number[], veil = o) => {
  const { min: lo, max: hi } = p;
  const red = lo[2] > MID;
  const z = red ? flag[1] : 2 * MID - flag[1];
  // The relief first: the box's top under it then fails the depth test instead of being shaded twice.
  relief(o, p, [flag[0], z], red);
  slab(o, p, {
    rgb: BONE,
    edge: PLUME_EDGE,
    under: MARROW,
    keel: 2.6,
    // Its top's relief is camp.ts relief(): no growth ridges under it.
    wear: 1,
    scallop: 0.09,
  });
  wrist(o, p, red, veil);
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
  // The wrist's coverts: feathers lapping over its rim all round, hanging below it; none where a lane
  // meets it. Each its own: spaced unevenly, of its own width, length, lean and tone.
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
    const side = 10 * k + 3 * s + (red ? 0 : 40);
    for (let i = 0; i < n; i++) {
      const at: Vec3 = [0, hi[1], 0];
      at[k] = s > 0 ? hi[k] : lo[k];
      at[j] = lo[j] + pad + (i + 0.5 * (rnd(i, side + 1) - 0.5)) * step;
      if (!LAYOUT.some(b => b !== p && near(b, at, 1.6))) {
        covert(
          o,
          at,
          k,
          s,
          1.9 + 1.1 * rnd(i, side + 2),
          1.1 + 2.6 * rnd(i, side + 3) ** 1.5,
          97 * side + i,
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
  const from = o.length;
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
  const lean = 1.3 * (rnd(id, 1) - 0.5);
  // Its outline, root to tip: a rounded root under the next one, widest over the rim, a point.
  const shape = [0.6, 0.95, 1, 1, 0.97, 0.7, 0.08];
  const pale = 0.8 + 0.3 * rnd(id);
  const scorch = 0.35 + 0.45 * rnd(id, 2);
  const rows = prof.length - 1;
  // Four steps across on the long rims a camp's runners look over, two on the short ones.
  const cols = k == 2 ? 4 : 2;
  grid(o, rows, cols, (i, c) => {
    const [out, down] = prof[i];
    const t = i / rows;
    // Half-width: full over the rim, rounding to the tip.
    const w = (wide / 2) * shape[i];
    const x = (2 * c) / cols - 1;
    const q: Vec3 = [at[0], at[1] - down, at[2]];
    q[k] += s * out;
    q[j] += x * w + lean * t;
    // Past the rim the vane arches over its shaft: a round, not a roof.
    q[1] -= i > 2 ? 0.12 * w * x * x : 0;
    // The normal: out of the sheet along the profile, tilted across it so the vane is a soft roof.
    const [o0, d0] = prof[Math.max(i - 1, 0)];
    const [o1, d1] = prof[Math.min(i + 1, rows)];
    const m: Vec3 = [0, o1 - o0, 0];
    m[k] = s * (d1 - d0);
    const l = Math.hypot(m[1], m[k]);
    m[1] /= l;
    m[k] /= l;
    m[j] = (i > 2 ? 0.6 : 0.35) * x;
    const shaft = Math.abs(x) < 0.01;
    const col = blend(
      blend(blend(PLUME, SHAFT, shaft ? 0.6 : 0), PLUME_EDGE, 0.35 * Math.abs(x)),
      CHAR,
      scorch * ease(t * 1.8 - 0.8),
    );
    return [q, unit(m), tone(col, pale * (1 - 0.18 * Math.abs(x)))];
  });
  const out: Vec3 = [0, 0, 0];
  out[k] = s;
  cast(o, from, q => vaned(out, wide / 2, q[j] - at[j]));
};
