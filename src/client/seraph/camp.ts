// Seraphfall's camps (docs/SERAPH.md): what makes a perch read as the wing's wrist. On its top, within
// SKIN, a shallow dish toward the flag, ridges radiating from it and the paths worn from the spawns
// to the three lanes; drawn only, round it, the knuckles at its corners and a ruff of small
// feathers rising behind the spawns, their tips the team's: the Penitents' (red) scorched with
// embers, the Ascendants' (blue) rimed with a pale frost glow.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { LANE } from '../../shared/seraph/frame';
import type { Piece } from '../../shared/seraph/constants';
import { SPAWNS } from '../../shared/seraph/camp';
import { BONE, PLUME, PLUME_EDGE, SHAFT } from './constants';
import { across, cast, vaned } from './matter';
import { ball, blend, grid, noise, rnd, sm, tone } from './mesh';
import { bony } from './rib';

/** How far the top's relief stands over the box: never under its lowest, never over SKIN. */
const LOW = 0.035;
const HIGH = 0.13;
/** The team's tips: red embers, blue frost (layer -2, faint). */
const EMBER = [0.85, 0.26, 0.05];
const FROST = [0.55, 0.72, 0.95];
const SCORCH = [0.32, 0.1, 0.06];
const RIME = [0.82, 0.88, 1];

/** The distance from `q` (x, z) to the segment `a`-`b`. */
const seg = (x: number, z: number, a: number[], b: number[]) => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};

/** The paths worn from the spawns' two groups to the three lanes, red's (x, z); blue's is mirrored in z. */
const paths = (zf: (z: number) => number) => {
  const xs = SPAWNS.map(s => s[0]);
  const back = zf(SPAWNS[0][2]);
  const groups = [Math.min(...xs) + 2.5, Math.max(...xs) - 2.5].map(x => [x, back]);
  const front = zf(176);
  const lanes = [LANE.chains, LANE.ribs, LANE.halo].map(([a, b]) => [(a + b) / 2, front]);
  return [
    [groups[0], lanes[0]],
    [groups[0], lanes[1]],
    [groups[1], lanes[1]],
    [groups[1], lanes[2]],
  ];
};

/** The perch's top over its box: dished, ridged, worn, within SKIN. `flag` is (x, z). */
export const relief = (o: number[], p: Piece, flag: number[], red: boolean) => {
  const { min: lo, max: hi } = p;
  const mid = (lo[2] + hi[2]) / 2;
  const zf = (z: number) => (red ? z : 2 * mid - z);
  const ways = paths(zf);
  const worn = (x: number, z: number) => {
    let w = 0;
    for (const [a, b] of ways) {
      w = Math.max(w, sm(1 - seg(x, z, a, b) / 1.7));
    }
    return w * (0.75 + 0.25 * noise([x, 0, z], 0.4));
  };
  /** The height over the box's top and how worn it is there. */
  const h = (x: number, z: number): [number, number] => {
    const d = Math.hypot(x - flag[0], z - flag[1]);
    const rim = Math.min(x - lo[0], hi[0] - x, z - lo[2], hi[2] - z);
    // The dish: lowest round the flag, rising toward the rim, falling back to it at the coverts.
    let y = 0.06 * sm((d - 4) / 12);
    // Ridges radiating from the flag, like the barbs of the feathers under it.
    const a = Math.atan2(z - flag[1], x - flag[0]);
    const r = 0.5 + 0.5 * Math.cos(16 * a + 0.4 * Math.sin(3 * a));
    y += 0.035 * r * r * sm((d - 6) / 3);
    const w = worn(x, z);
    y *= 1 - 0.7 * w;
    y *= sm((rim - 0.4) / 1.4);
    return [LOW + Math.min(y, HIGH - LOW), w];
  };
  const inset = 0.35;
  const [x0, x1, z0, z1] = [lo[0] + inset, hi[0] - inset, lo[2] + inset, hi[2] - inset];
  const [nx, nz] = [26, 10];
  const e = 0.05;
  grid(o, nx, nz, (i, j) => {
    const x = x0 + ((x1 - x0) * i) / nx;
    const z = z0 + ((z1 - z0) * j) / nz;
    const [y, w] = h(x, z);
    const gx = (h(x + e, z)[0] - h(x - e, z)[0]) / (2 * e);
    const gz = (h(x, z + e)[0] - h(x, z - e)[0]) / (2 * e);
    const q: Vec3 = [x, hi[1] + y, z];
    // Bone, darker down in the dish's grooves, worn pale along the paths.
    const k =
      (0.9 + 0.2 * noise(q, 0.45)) * (0.93 + 0.14 * noise(q, 0.07)) * (0.9 + 0.8 * (y - LOW));
    const col = blend(tone(BONE, k), tone(blend(BONE, PLUME_EDGE, 0.25), 1.12), 0.65 * w);
    return [q, unit([-gx, 1, -gz]), col];
  });
};

/** A small feather of the ruff: from `root` along `dir`, curling up, its tip the team's. */
const ruffle = (
  o: number[],
  root: Vec3,
  dir: Vec3,
  len: number,
  wide: number,
  red: boolean,
  id: number,
) => {
  const from = o.length;
  const d = unit(dir);
  const x = unit([d[2], 0, -d[0]]);
  const up = unit([
    d[1] * x[2] - d[2] * x[1],
    d[2] * x[0] - d[0] * x[2],
    d[0] * x[1] - d[1] * x[0],
  ]);
  const curl = 0.3 + 0.2 * rnd(id, 2);
  const at = (t: number, c: number): Vec3 => {
    const w = wide * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.7)) ** 0.6 * (1 - 0.3 * t);
    const lift = curl * len * t * t;
    return [
      root[0] + d[0] * len * t + x[0] * c * w + up[0] * (lift - 0.12 * w * c * c),
      root[1] + d[1] * len * t + x[1] * c * w + up[1] * (lift - 0.12 * w * c * c),
      root[2] + d[2] * len * t + x[2] * c * w + up[2] * (lift - 0.12 * w * c * c),
    ];
  };
  const pale = 0.85 + 0.25 * rnd(id);
  const rows = 5;
  grid(o, rows, 2, (i, j) => {
    const t = i / rows;
    const c = j - 1;
    const m = unit(along3(up, x, c * 0.35));
    const tip = sm(t * 1.8 - 0.75);
    const col = blend(
      blend(PLUME, SHAFT, c ? 0 : 0.5),
      red ? SCORCH : RIME,
      tip * (red ? 0.8 : 0.6),
    );
    return [at(t, c), m, tone(col, pale * (1 - 0.15 * Math.abs(c)))];
  });
  cast(o, from, q => vaned(d, wide, across(root, q, x)));
  // The tip's edge, glowing faintly: an ember's rim or the frost's.
  grid(
    o,
    1,
    2,
    (i, j) => {
      const t = 0.86 + 0.14 * i;
      const c = (j - 1) * 0.9;
      const q = at(t, c);
      return [[q[0], q[1] + 0.02, q[2]], up, tone(red ? EMBER : FROST, 0.55 + 0.25 * rnd(id, 5))];
    },
    -2,
  );
};

const along3 = (a: Vec3, b: Vec3, k: number): Vec3 => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];

/** Round the perch, drawn only: the wrist's knuckles at its corners and the ruff behind the spawns. */
export const wrist = (o: number[], p: Piece, red: boolean, veil = o) => {
  const { min: lo, max: hi } = p;
  // Outward, toward the map's edge: the far side from the lanes.
  const out = red ? 1 : -1;
  const back = red ? hi[2] : lo[2];
  // The knuckles: two at each outer corner, under the ledge, swelling out past the corner.
  for (const [x, sx] of [
    [lo[0], -1],
    [hi[0], 1],
  ]) {
    for (const [k, r] of [
      [0, 1.5],
      [1, 1.1],
    ]) {
      const c: Vec3 = [
        x + sx * (0.7 + 0.9 * k),
        hi[1] - 1.45 - 0.9 * k,
        back + out * (0.9 - 2.4 * k),
      ];
      ball(o, c, [r * 1.25, r, r * 1.15], 6, q => bony(q, 0.9 - 0.08 * k));
    }
  }
  // The palm under it: a cushion of bone wider than the perch, round where the box is square,
  // under the ledge (only its lower half is drawn: the perch's keel hides the rest).
  ball(
    o,
    [(lo[0] + hi[0]) / 2, hi[1] - 3.3, (lo[2] + hi[2]) / 2 + out * 1.5],
    [(hi[0] - lo[0]) / 2 + 4, 1.7, (hi[2] - lo[2]) / 2 + 2.5],
    10,
    q => bony(q, 0.85),
    undefined,
    -1,
    [2, 10],
  );
  // The ruff: small feathers rising from under the back's rim, splayed out and up, uneven.
  const n = 17;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5 + 0.5 * (rnd(i, 11) - 0.5)) / n;
    const x = lo[0] + 1.5 + (hi[0] - lo[0] - 3) * t;
    const root: Vec3 = [x, hi[1] - 0.75 - 0.3 * rnd(i, 12), back + out * 0.75];
    const splay = (t - 0.5) * 1.1 + 0.3 * (rnd(i, 13) - 0.5);
    const dir: Vec3 = [Math.sin(splay), 0.2 + 0.25 * rnd(i, 14), out * Math.cos(splay)];
    ruffle(veil, root, dir, 2 + 1.4 * rnd(i, 15), 1 + 0.4 * rnd(i, 16), red, 300 + i);
  }
};
