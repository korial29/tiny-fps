// The great stair at the foot of the throne's tower (shared/palace/data.ts STAIR, OBELISK; the user,
// 2026-12-25: it replaces the bunker): its steps, landing, shoulders and plinths laid in old stones
// (masonry.ts) over their ghost boxes, gold and red along its flanks, the red carpet of the hall
// carried up it under gold rods to his sun inlaid in the landing, his sun carved on each plinth, and
// an obelisk with a gold point on each. Drawn only, flush on its boxes or a few centimetres proud.
import { OBELISK, STAIR, TOWER } from '../../shared/palace/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { GILT } from '../mesh';
import { vertex } from '../shape/emit';
import { rod } from '../shape/lathe';
import { box, disc } from '../shape/solid';
import { tube } from '../shape/sweep';
import { normalOf, texLevel, texQuad, texWall } from '../shape/textured';
import { C, MASONRY, RUNNER } from './data';
import { SIDE, lay } from './masonry';

const { half, front, back, top, n, rise, tread, flight, cheek, plinth } = STAIR;

/** The landing's front edge, the last step's back. */
const HEAD = front - n * tread;

/** A box from x a to x b in either order. */
const span = (out: number[], a: number, b: number, lo: number[], hi: number[], rgb: number[]) =>
  box(out, [Math.min(a, b), lo[0], lo[1]], [Math.max(a, b), hi[0], hi[1]], rgb);

/** The stones: the steps, the landing, each side's shoulder and plinth. */
const stones = (out: number[], old: number[]) => {
  for (let k = 0; k < n; k++) {
    const z = front - k * tread;
    lay(
      out,
      [
        [-flight, k * rise, z - tread],
        [flight, (k + 1) * rise, z],
      ],
      SIDE.Y1 | SIDE.Z1,
      old,
      k + 1,
      true,
    );
  }
  const flanks = SIDE.X0 | SIDE.X1 | SIDE.Y1 | SIDE.Z1;
  lay(
    out,
    [
      [-half, 0, back],
      [half, top, HEAD],
    ],
    flanks | SIDE.Z0,
    old,
    20,
  );
  for (const s of [1, -1]) {
    const [a, b] = [Math.min(s * flight, s * half), Math.max(s * flight, s * half)];
    lay(
      out,
      [
        [a, 0, HEAD],
        [b, top, cheek],
      ],
      flanks,
      old,
      30,
    );
    lay(
      out,
      [
        [a, 0, cheek],
        [b, plinth, front],
      ],
      flanks,
      old,
      40,
    );
  }
};

/** A gold bead and a red band under it round the flanks' tops: the plinth's and the shoulder's. */
const trims = (out: number[], red: number) => {
  const e = 0.045;
  const bead = [0.12, -0.02];
  const band = [0.36, 0.2];
  /** How far the bead laps over the top's edge. */
  const lap = 0.1;
  for (const s of [1, -1]) {
    const x = s * half;
    for (const [z0, z1, y] of [
      [back, cheek, top],
      [cheek, front, plinth],
    ]) {
      span(out, x - s * lap, x + s * e, [y - bead[0], z0], [y - bead[1], z1 + e], C.gold);
      const at = x + s * 0.015;
      texWall(out, [at, z0], [at, z1], y - band[0], y - band[1], [s, 0, 0], TEX.PAINT, red);
      span(out, s * flight, x, [y - bead[0], z1 - lap], [y - bead[1], z1 + e], C.gold);
      const [a, b] = [Math.min(s * flight, x), Math.max(s * flight, x)];
      const z = z1 + 0.015;
      texWall(out, [a, z], [b, z], y - band[0], y - band[1], [0, 0, 1], TEX.PAINT, red);
    }
    // A dark foot along the floor.
    span(out, x, x + s * 0.05, [0, back], [0.12, front + 0.05], C.iron);
    span(out, s * flight, x, [0, front], [0.12, front + 0.05], C.iron);
  }
};

/** His sun in relief on a wall facing red at `at`: a dark disc, a gold ring and heart, twelve rays. */
const sun = (out: number[], at: Vec3, r: number) => {
  const [x, y, z] = at;
  disc(out, [x, y, z + 0.01], [0, 0, 1], [1, 0, 0], r, 24, C.deep);
  const round = Array.from({ length: 24 }, (_, i): Vec3 => {
    const a = (i * Math.PI) / 12;
    return [x + r * Math.cos(a), y + r * Math.sin(a), z + 0.02];
  });
  tube(
    out,
    round,
    () => [0.05],
    6,
    () => C.gold,
    [0, 0, 1],
    true,
    GILT,
  );
  disc(out, [x, y, z + 0.03], [0, 0, 1], [1, 0, 0], r * 0.5, 20, C.gold, GILT);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const far = r + (i % 2 ? 0.14 : 0.24);
    rod(
      out,
      0,
      [x + c * (r + 0.02), y + s * (r + 0.02), z + 0.02],
      [x + c * far, y + s * far, z + 0.02],
      [0, 0, 1],
      0.06,
      C.gold,
      GILT,
      [1, 0.2],
    );
  }
};

/** The carpet from the floor up the steps onto the landing, its gold edges, a rod in each corner. */
const carpet = (out: number[], red: number) => {
  const { half: w, edge, lift, rod: r } = RUNNER;
  const end = HEAD - 0.5;
  for (let k = 0; k <= n; k++) {
    const z = front - k * tread;
    const [y0, y1] = [k * rise, (k + 1) * rise];
    const to = k < n ? z - tread + lift : end;
    texWall(
      out,
      [-w, z + lift],
      [w, z + lift],
      y0 + (k ? lift : 0),
      y1 + lift,
      [0, 0, 1],
      TEX.FABRIC,
      red,
      0.5,
    );
    texLevel(out, -w, to, w, z + lift, y1 + lift, TEX.FABRIC, red, false, 0.5);
    for (const s of [1, -1]) {
      const [a, b] = [s * w - edge, s * w + edge];
      box(out, [a, y0, z], [b, y1 + lift + 0.005, z + lift + 0.005], C.gold);
      box(out, [a, y1, to], [b, y1 + lift + 0.005, z], C.gold);
    }
    if (k) {
      const at = [y0 + lift + r, z + lift + r];
      rod(out, 0, [-w - 0.2, ...at] as Vec3, [w + 0.2, ...at] as Vec3, [0, 1, 0], r, C.gold, GILT);
    }
  }
  box(out, [-w - edge, top, end - edge], [w + edge, top + lift + 0.005, end], C.gold);
};

/** His sun inlaid in the landing before the tower, and the moulding at the tower's foot. */
const landing = (out: number[]) => {
  const at: Vec3 = [0, top + 0.012, (HEAD - 0.5 + back) / 2];
  const up: Vec3 = [0, 1, 0];
  disc(out, at, up, [1, 0, 0], 1, 32, C.gold, GILT);
  disc(out, [0, top + 0.016, at[2]], up, [1, 0, 0], 0.84, 32, C.deep);
  disc(out, [0, top + 0.02, at[2]], up, [1, 0, 0], 0.5, 24, C.gold, GILT);
  const t = TOWER.half;
  box(out, [-t, top, back], [t, top + 0.3, back + 0.1], C.iron);
  box(out, [-t, top + 0.3, back], [t, top + 0.36, back + 0.12], C.gold);
};

/** Four faces of a square frustum round (x, z), `r0` half wide at y0 and `r1` at y1, its corners cut. */
const shaft = (
  [x, z]: [number, number],
  [r0, y0]: number[],
  [r1, y1]: number[],
  put: (q: Vec3[], m: Vec3, way: Vec3) => void,
) => {
  const c = 0.18;
  /** The outline at half width r: eight points, each corner cut by `c` of it. */
  const at = (r: number, y: number): Vec3[] =>
    [
      [1, -1 + c],
      [1, 1 - c],
      [1 - c, 1],
      [-1 + c, 1],
      [-1, 1 - c],
      [-1, -1 + c],
      [-1 + c, -1],
      [1 - c, -1],
    ].map(([u, v]): Vec3 => [x + u * r, y, z + v * r]);
  const [a, b] = [at(r0, y0), at(r1, y1)];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const q = [a[i], a[j], b[j], b[i]];
    const way: Vec3 = [(a[i][0] + a[j][0]) / 2 - x, 0, (a[i][2] + a[j][2]) / 2 - z];
    const l = Math.hypot(a[j][0] - a[i][0], a[j][2] - a[i][2]);
    put(q, normalOf(q, way), [(a[j][0] - a[i][0]) / l, 0, (a[j][2] - a[i][2]) / l]);
  }
};

/** An obelisk: a stone foot, a tapering shaft with gold collars and a red inlay, a gold point. */
const obelisk = (out: number[], s: number, red: number, old: number[]) => {
  const { z, foot, low, r0, r1, neck, tip } = OBELISK;
  const x = s * OBELISK.x;
  const y = plinth + low;
  const cut = (from: number[], to: number[], light: number) =>
    shaft([x, z], from, to, (q, m, du) =>
      texQuad(out, q, m, TEX.STONE, light, du, [0, 1, 0], MASONRY.k),
    );
  const gild = (from: number[], to: number[]) =>
    shaft([x, z], from, to, (q, m) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        vertex(out, q[i], m, C.gold, GILT);
      }
    });
  cut([foot, plinth], [foot, y - 0.1], old[2]);
  cut([foot, y - 0.1], [r0 + 0.06, y], old[1]);
  gild([r0 + 0.06, y], [r0 + 0.05, y + 0.12]);
  cut([r0, y + 0.12], [r1, neck], old[0]);
  gild([r1 + 0.05, neck - 0.1], [r1 + 0.07, neck]);
  gild([r1 + 0.07, neck], [0.01, tip]);
  // The red inlay down the shaft's face toward the hall, leaning with it.
  const lean = (yy: number) => z + r0 - ((r0 - r1) * (yy - y - 0.12)) / (neck - y - 0.12) + 0.012;
  const [i0, i1] = [y + 0.5, neck - 0.5];
  const q: Vec3[] = [
    [x - 0.16, i0, lean(i0)],
    [x + 0.16, i0, lean(i0)],
    [x + 0.11, i1, lean(i1)],
    [x - 0.11, i1, lean(i1)],
  ];
  texQuad(out, q, normalOf(q, [0, 0, 1]), TEX.PAINT, red, [1, 0, 0], [0, 1, 0]);
};

/** The great stair, `red` the light of the red paint and cloth, `old` those of its stones' tones. */
export const stair = (out: number[], red: number, old: number[]) => {
  stones(out, old);
  trims(out, red);
  carpet(out, red);
  landing(out);
  for (const s of [1, -1]) {
    sun(out, [s * (flight + half) * 0.5, 0.78, front], 0.42);
    obelisk(out, s, red, old);
  }
};
