// The sanctuary's ruins that stand on its floor as cover, drawn over their boxes
// (gen/open/seraph/clumps.ts): a broken wall with its lancets, a shrine under its spire, four
// broken columns, an outcrop of basalt, a balustrade, a tomb, fallen blocks, a font of embers. Each is
// built along x in its own metres, then set down on its footprint. And the choir screens behind
// the flags, in the teams' colours.
import { STACK } from '../../../shared/gen/open/types';
import type { Clump } from '../../../shared/gen/open/types';
import { GROUND, LAVA } from '../../../shared/gen/open/seraph/data';
import { COLUMN, CROWN, PLINTH, SHAFTS, shaftAt } from '../../../shared/gen/open/seraph/clumps';
import { GILT, STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { tube } from '../../shape/sweep';
import { blend } from '../../shape/vec';
import { GOLD } from '../constants';
import { basalt, BLOCKY, cast, MOLTEN, STONY } from '../matter';
import { put, rnd, tone } from '../mesh';
import { COPING, CRAG, GLASS, IRON, PARAPET, SHADE, SLATE, STACKS, WALL } from './data';
import { cut, lancet, panel, taper } from '../../open/kit';

type Build = (o: number[], L: number, D: number, id: number) => void;

const Z: Vec3 = [0, 0, 1];
const X: Vec3 = [1, 0, 0];
const back = (v: Vec3): Vec3 => [-v[0], 0, -v[2]];

/** A stone's tone, its own. */
const own = (rgb: number[], id: number, k: number) => tone(rgb, 0.84 + 0.32 * rnd(id, k));

/** A blind window on the plane through `c` along `u`, facing `n`: a dark recess, its glass, a mullion and a pale ring round it. */
const window = (
  o: number[],
  c: Vec3,
  u: Vec3,
  n: Vec3,
  w: number,
  [foot, spring, point]: number[],
  glass: Vec3,
) => {
  const on = (d: number): Vec3 => [c[0] + n[0] * d, c[1], c[2] + n[2] * d];
  panel(o, on(0.02), u, n, lancet(w + 0.36, foot - 0.16, spring, point + 0.26), COPING, BLOCKY);
  panel(o, on(0.03), u, n, lancet(w, foot, spring, point), SHADE, BLOCKY);
  for (const s of [-1, 1]) {
    const light = lancet(w * 0.36, foot + 0.12, spring - 0.1, spring + (point - spring) * 0.45);
    panel(
      o,
      [on(0.04)[0] + u[0] * s * w * 0.23, c[1], on(0.04)[2] + u[2] * s * w * 0.23],
      u,
      n,
      light,
      glass,
      -2,
    );
  }
};

/**
 * Basalt's own columns, six-sided, broken off each at its height, over L by D: `r` their radius,
 * `foot` where they start, `high` the least and most height at a place.
 */
const pipes = (
  o: number[],
  L: number,
  D: number,
  id: number,
  r: number,
  foot: number,
  high: (x: number, z: number) => number[],
) => {
  const [dx, dz] = [r * 1.5, r * Math.sqrt(3)];
  for (let i = 0; r + i * dx <= L - r * 0.9; i++) {
    for (let j = 0; r + (j + (i % 2) / 2) * dz <= D - r * 0.8; j++) {
      const [x, z] = [r + i * dx, r + (j + (i % 2) / 2) * dz];
      const [lo, hi] = high(x, z);
      const h = lo + (hi - lo) * rnd(id + i * 13, j + 3);
      const at = (k: number, y: number, s = 1): Vec3 => {
        const a = (k / 6) * 2 * Math.PI;
        return [x + Math.cos(a) * r * s, y, z + Math.sin(a) * r * s];
      };
      const rgb = own(CRAG.rgb, id + i, j);
      // A slant to its break, its own.
      const lean = 0.5 * (rnd(id + i, j + 9) - 0.5);
      const top = (k: number) => at(k, h + lean * Math.cos((k / 6) * 2 * Math.PI), 0.93);
      for (let k = 0; k < 6; k++) {
        const a = ((k + 0.5) / 6) * 2 * Math.PI;
        const f = [at(k, foot), at(k + 1, foot), top(k + 1), top(k)];
        for (const m of [0, 1, 2, 0, 2, 3]) {
          put(o, [f[m], [Math.cos(a), 0, Math.sin(a)], tone(rgb, m > 1 ? 1 : 0.8)]);
        }
        for (const q of [[x, h, z] as Vec3, top(k), top(k + 1)]) {
          put(o, [q, [0, 1, 0], tone(rgb, 1.5)]);
        }
      }
    }
  }
};

const BUILD: Record<string, Build> = {
  wall: (o, L, D, id) => {
    const [z0, z1] = [0.25, D - 0.25];
    for (const [a, b, h] of CROWN) {
      // Its courses' broken top: stones a metre long, some gone.
      const n = Math.max(2, Math.round(((b - a) * L) / 0.9));
      for (let i = 0; i < n; i++) {
        const [x0, x1] = [i, i + 1].map(k => (a + ((b - a) * k) / n) * L);
        const top = h - 0.35 * Math.floor(1.7 * rnd(id + i, Math.round(10 * a)));
        cut(o, [x0, 0, z0], [x1, top, z1], own(PARAPET, id + i, 3), STONY, 0.07, BLOCKY);
      }
    }
    // A plinth, and a pier where the wall steps down.
    cut(o, [-0.05, 0, z0 - 0.12], [L + 0.05, 0.5, z1 + 0.12], own(WALL, id, 1), BLOCKY, 0.1);
    for (const x of [0.22 * L, 0.78 * L]) {
      const high = x < L / 2 ? 4 : 3;
      taper(
        o,
        [x - 0.45, z0 - 0.15, x + 0.45, z1 + 0.15],
        0,
        [x - 0.45, z0 - 0.15, x + 0.45, z1 + 0.15],
        high - 0.9,
        own(WALL, id, 2),
        STONY,
      );
      taper(
        o,
        [x - 0.45, z0 - 0.15, x + 0.45, z1 + 0.15],
        high - 0.9,
        [x - 0.45, z0, x + 0.45, z1],
        high - 0.2,
        COPING,
        BLOCKY,
      );
    }
    for (const x of [0.36, 0.5, 0.64]) {
      const glass = GLASS[(id + Math.round(x * 100)) % 2];
      window(o, [x * L, 0, z1], X, Z, 0.85, [0.8, 1.6, 2.25], glass);
      window(o, [x * L, 0, z0], X, back(Z), 0.85, [0.8, 1.6, 2.25], glass);
    }
  },

  shrine: (o, L, D, id) => {
    cut(o, [0, 0, 0], [L, 0.4, D], own(COPING, id, 1), BLOCKY, 0.12);
    const q = [0.5, 0.5, L - 0.5, D - 0.5];
    taper(o, q, 0.4, q, 3.9, own(PARAPET, id, 2), STONY, false);
    cut(o, [0.35, 3.75, 0.35], [L - 0.35, 4.05, D - 0.35], COPING, BLOCKY, 0.1);
    // The spire's foot, then the spire, its slate dark over the pale stone.
    const mid = [L / 2, D / 2];
    const sq = (r: number, k = 1) => [mid[0] - r * k, mid[1] - r, mid[0] + r * k, mid[1] + r];
    taper(o, [0.7, 0.7, L - 0.7, D - 0.7], 4.05, sq(0.85, 1.2), 5.7, own(SLATE, id, 3), BLOCKY);
    taper(o, sq(0.75, 1.1), 5.7, sq(0.02), 8.4, own(SLATE, id, 4), BLOCKY);
    taper(o, sq(0.1), 8.2, sq(0.1), 9, GOLD, GILT);
    taper(o, sq(0.08, 4), 8.55, sq(0.08, 4), 8.72, GOLD, GILT);
    for (const [x, z] of [
      [0.6, 0.6],
      [L - 0.6, 0.6],
      [L - 0.6, D - 0.6],
      [0.6, D - 0.6],
    ]) {
      const p = (r: number) => [x - r, z - r, x + r, z + r];
      taper(o, p(0.55), 0.4, p(0.42), 3.4, own(WALL, id, x), STONY, false);
      taper(o, p(0.42), 3.4, p(0.42), 4.6, COPING, BLOCKY);
      taper(o, p(0.5), 4.6, p(0), 6, COPING, BLOCKY);
    }
    for (const s of [0.36, 0.64]) {
      window(o, [s * L, 0, D - 0.5], X, Z, 0.95, [1, 2.2, 3.2], GLASS[0]);
      window(o, [s * L, 0, 0.5], X, back(Z), 0.95, [1, 2.2, 3.2], GLASS[0]);
    }
    window(o, [L - 0.5, 0, D / 2], Z, X, 1.3, [1, 2.2, 3.3], GLASS[0]);
    window(o, [0.5, 0, D / 2], Z, back(X), 1.3, [1, 2.2, 3.3], GLASS[0]);
  },

  columns: (o, L, D, id) => {
    cut(o, [0, 0, 0], [L, PLINTH, D], own(COPING, id, 1), BLOCKY, 0.14);
    SHAFTS.forEach((h, i) => {
      const [x, z] = shaftAt(i, L, D);
      const c = COLUMN;
      cut(
        o,
        [x - c, PLINTH, z - c],
        [x + c, PLINTH + 0.35, z + c],
        own(COPING, id, 2 + i),
        BLOCKY,
        0.08,
      );
      const stone = own(COPING, id, 8 + i);
      const from = o.length;
      // The shaft and its rings; the tallest keeps its capital, the others end in a slant break.
      const whole = i === 0;
      const foot = PLINTH + 0.35;
      const top = PLINTH + h;
      const rows = [
        [foot, 0.72],
        [foot + 0.22, 0.7],
        [foot + 0.3, 0.56],
        [top - (whole ? 0.75 : 0.5), 0.52],
        [top - (whole ? 0.68 : 0.2), whole ? 0.62 : 0.5],
        [top - (whole ? 0.55 : 0), whole ? 0.54 : 0.34],
      ];
      tube(
        o,
        rows.map(([y]): Vec3 => [x, y, z]),
        k => [rows[k][1]],
        12,
        (_, __, a) => tone(stone, Math.round(a * 12) % 2 ? 0.8 : 1.05),
        X,
      );
      if (whole) {
        cut(o, [x - 0.7, top - 0.55, z - 0.7], [x + 0.7, top, z + 0.7], stone, BLOCKY, 0.12);
      } else {
        const r = 0.36;
        taper(
          o,
          [x - r, z - r, x + r, z + r],
          top - 0.02,
          [x - r * 0.6, z - r, x + r * 0.2, z + r * 0.4],
          top + 0.3,
          stone,
          BLOCKY,
        );
      }
      cast(o, from, BLOCKY);
    });
    // Two fallen drums between them.
    for (const [x, z, a, r] of [
      [L / 2 - 0.25, D / 2 - 0.3, 0.35, 0.66],
      [L / 2 + 0.15, D / 2 + 0.75, -0.2, 0.55],
    ]) {
      const from = o.length;
      const d: Vec3 = [Math.cos(a), 0, Math.sin(a)];
      const at = (s: number): Vec3 => [x + d[0] * s, PLINTH + r - 0.05, z + d[2] * s];
      const stone = own(COPING, id, 20 + r);
      tube(
        o,
        [-1.06, -1.05, 1.05, 1.06].map(at),
        k => [k % 3 ? r : 0.001],
        12,
        (_, __, t) => tone(stone, Math.round(t * 12) % 2 ? 0.8 : 1),
        [0, 1, 0],
      );
      cast(o, from, BLOCKY);
    }
  },

  crag: (o, L, D, id) => {
    // Its feet still hot.
    const from = o.length;
    pipes(o, L, D, id, CRAG.r, 0, (x, z) =>
      x > 1 && x < L - 2 && z > 0.8 && z < D - 0.8
        ? CRAG.tall
        : x > 0.9 && x < L - 0.9
          ? CRAG.mid
          : CRAG.low,
    );
    cast(o, from, p => basalt(0.62 - 0.22 * p[1]));
  },

  // Out of the lava, red-hot where it stands in it.
  [STACK]: (o, L, D, id) => {
    const from = o.length;
    const foot = LAVA - GROUND;
    pipes(o, L, D, id, STACKS.r, foot, (x, z) =>
      x > 1.6 && x < L - 1.6 && z > 1.6 && z < D - 1.6 ? STACKS.tall : STACKS.low,
    );
    cast(o, from, p => basalt(0.8 - 0.07 * (p[1] - foot)));
  },

  balustrade: (o, L, D, id) => {
    const [z0, z1] = [0.2, D - 0.2];
    cut(o, [0, 0, z0 - 0.05], [L, 0.22, z1 + 0.05], own(COPING, id, 1), BLOCKY, 0.06);
    cut(o, [0, 0.98, z0 - 0.05], [L, 1.2, z1 + 0.05], own(COPING, id, 2), BLOCKY, 0.06);
    const n = Math.round(L / 0.62);
    for (let i = 0; i <= n; i++) {
      const x = (L * i) / n;
      const post = i % Math.round(n / 2) === 0;
      const r = post ? 0.3 : 0.15;
      const m = Math.min(L - r, Math.max(r, x));
      const z = D / 2;
      if (post) {
        cut(
          o,
          [m - r, 0, z - r - 0.02],
          [m + r, 1.45, z + r + 0.02],
          own(PARAPET, id, i),
          BLOCKY,
          0.1,
        );
      } else {
        const q = (k: number) => [m - k, z - k, m + k, z + k];
        taper(o, q(0.09), 0.22, q(0.17), 0.55, own(COPING, id, i), BLOCKY, false);
        taper(o, q(0.17), 0.55, q(0.08), 0.98, own(COPING, id, i), BLOCKY, false);
      }
    }
  },

  tomb: (o, L, D, id) => {
    cut(o, [0, 0, 0], [L, 0.25, D], own(WALL, id, 1), BLOCKY, 0.1);
    const q = [0.55, 0.55, L - 0.55, D - 0.55];
    taper(o, q, 0.25, q, 1, own(PARAPET, id, 2), BLOCKY, false);
    cut(o, [0.4, 0.98, 0.4], [L - 0.4, 1.3, D - 0.4], own(COPING, id, 3), BLOCKY, 0.14);
    for (let i = 0; i < 4; i++) {
      const x = 0.55 + ((L - 1.1) * (i + 0.5)) / 4;
      const arch = lancet(0.5, 0.34, 0.65, 0.92);
      panel(o, [x, 0, D - 0.54], X, Z, arch, SHADE, BLOCKY);
      panel(o, [x, 0, 0.54], X, back(Z), arch, SHADE, BLOCKY);
    }
    // The sword laid on its lid: the blade, the guard, the grip.
    const [x0, z] = [0.8, D / 2];
    cut(o, [x0 + 0.7, 1.29, z - 0.09], [L - 0.75, 1.36, z + 0.09], tone(IRON, 2.6), GILT, 0.03);
    cut(o, [x0 + 0.55, 1.29, z - 0.45], [x0 + 0.72, 1.39, z + 0.45], GOLD, GILT, 0.03);
    cut(o, [x0, 1.29, z - 0.06], [x0 + 0.56, 1.37, z + 0.06], GOLD, GILT, 0.03);
  },

  rubble: (o, L, D, id) => {
    const from = o.length;
    // Fallen blocks, each turned its own way, within the boxes they stand for.
    const stones = [
      [1.25, 0.95, 2.1, 1.25, 1.3, 0.06],
      [1.5, 2.1, 1.7, 1.1, 1.05, -0.1],
      [3.4, 1.4, 1.5, 1.2, 0.9, 0.16],
      [4.2, 2.35, 1.3, 1, 0.65, -0.2],
      [3, 2.5, 0.8, 0.7, 0.5, 0.5],
    ];
    stones.forEach(([x, z, l, w, h, a], i) => {
      const start = o.length;
      const [zz, k] = [Math.min(z, D - 0.55), own(i % 2 ? PARAPET : COPING, id, i)];
      cut(o, [-l / 2, 0, -w / 2], [l / 2, h, w / 2], k, BLOCKY, 0.12);
      const [c, s] = [Math.cos(a), Math.sin(a)];
      for (let v = start; v < o.length; v += STRIDE) {
        const [px, pz, nx, nz] = [o[v], o[v + 2], o[v + 3], o[v + 5]];
        [o[v], o[v + 2]] = [Math.min(L, x) + c * px - s * pz, zz + s * px + c * pz];
        [o[v + 3], o[v + 5]] = [c * nx - s * nz, s * nx + c * nz];
      }
    });
    cast(o, from, BLOCKY);
  },

  font: (o, L, D, id) => {
    // An octagon in its square: a kerb, a bowl's rim, the embers in it.
    const n = 8;
    const p = (i: number, r: number, y: number): Vec3 => {
      const a = ((i + 0.5) / n) * 2 * Math.PI;
      const k = r / Math.cos(Math.PI / n);
      return [L / 2 + Math.cos(a) * k, y, D / 2 + Math.sin(a) * k];
    };
    const half = L / 2;
    const rows: [r: number, y: number, rgb: number[]][] = [
      [half, 0, own(WALL, id, 1)],
      [half, 0.25, own(COPING, id, 1)],
      [half - 0.3, 0.32, own(COPING, id, 1)],
      [half - 0.3, 0.72, own(PARAPET, id, 2)],
      [half - 0.08, 0.8, own(COPING, id, 3)],
      [half - 0.14, 0.94, own(COPING, id, 3)],
      [half - 0.75, 0.94, own(COPING, id, 3)],
      [half - 0.8, 0.72, own(SHADE, id, 3)],
    ];
    for (let k = 0; k + 1 < rows.length; k++) {
      const [[r0, y0, c], [r1, y1]] = [rows[k], rows[k + 1]];
      for (let i = 0; i < n; i++) {
        const a = ((i + 1) / n) * 2 * Math.PI;
        const l = Math.hypot(y1 - y0, r1 - r0) || 1;
        const m: Vec3 = [
          ((y1 - y0) / l) * Math.cos(a),
          (r0 - r1) / l,
          ((y1 - y0) / l) * Math.sin(a),
        ];
        const f = [p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1)];
        for (const j of [0, 1, 2, 0, 2, 3]) {
          put(o, [f[j], m, c], BLOCKY);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      for (const q of [[half, 0, half] as Vec3, p(i, half - 0.78, 0), p(i + 1, half - 0.78, 0)]) {
        put(
          o,
          [
            [q[0], 0.76, q[2]],
            [0, 1, 0],
            [0.9, 0.9, 0.9],
          ],
          MOLTEN,
        );
      }
    }
  },
};

/** The clump `c` into `o`, its floor at `y`: built along x, turned onto its footprint. */
export const clump = (o: number[], { k, q }: Clump, y: number) => {
  const [w, d] = [q[2] - q[0], q[3] - q[1]];
  const from = o.length;
  BUILD[k](o, Math.max(w, d), Math.min(w, d), Math.round(q[0] * 3 + q[1] * 7));
  for (let i = from; i < o.length; i += STRIDE) {
    if (w < d) {
      [o[i], o[i + 2]] = [o[i + 2], o[i]];
      [o[i + 3], o[i + 5]] = [o[i + 5], o[i + 3]];
    }
    o[i] += q[0];
    o[i + 1] += y;
    o[i + 2] += q[1];
  }
};

/**
 * The choir's screen over the box from `lo` to `hi` behind a flag, facing `way` along z: a wall
 * of stone, its lancets hung with the team's colour `rgb`, gables and pinnacles over it.
 */
export const screen = (o: number[], lo: Vec3, hi: Vec3, way: number, rgb: Vec3) => {
  cut(o, lo, hi, PARAPET, STONY, 0.1, BLOCKY);
  const n = 7;
  const z = way > 0 ? hi[2] : lo[2];
  for (let i = 0; i < n; i++) {
    const c: Vec3 = [lo[0] + ((hi[0] - lo[0]) * (i + 0.5)) / n, lo[1], z + way * 0.02];
    const pane = lancet(2.5, 0.3, 1.9, 2.95);
    panel(o, c, X, [0, 0, way], pane, COPING, BLOCKY);
    panel(
      o,
      [c[0], c[1], c[2] + way * 0.02],
      X,
      [0, 0, way],
      lancet(2.1, 0.45, 1.85, 2.75),
      blend(rgb, [0, 0, 0], 0.15),
      -1,
    );
    // A sign in gold on each: a sword, point down.
    const s = c[2] + way * 0.05;
    panel(
      o,
      [c[0], c[1], s],
      X,
      [0, 0, way],
      [
        [-0.09, 1],
        [0, 0.7],
        [0.09, 1],
        [0.09, 2.3],
        [-0.09, 2.3],
      ],
      GOLD,
      GILT,
    );
    panel(
      o,
      [c[0], c[1], s],
      X,
      [0, 0, way],
      [
        [-0.4, 1.8],
        [0.4, 1.8],
        [0.4, 1.95],
        [-0.4, 1.95],
      ],
      GOLD,
      GILT,
    );
  }
  for (let i = 0; i <= n; i++) {
    const x = lo[0] + ((hi[0] - lo[0]) * i) / n;
    const m = (lo[2] + hi[2]) / 2;
    const q = (r: number) => [x - r, m - r, x + r, m + r];
    taper(o, q(0.4), lo[1], q(0.36), hi[1] + 0.3, COPING, BLOCKY);
    taper(o, q(0.44), hi[1] + 0.3, q(0), hi[1] + (i % 2 ? 1.5 : 2.1), COPING, BLOCKY);
  }
};
