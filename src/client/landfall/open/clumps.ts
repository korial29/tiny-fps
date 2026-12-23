// What stands on the open Landfall's sand as cover, drawn over its boxes (gen/open/beach/clumps.ts): a
// broken wall of the Maya town, an altar in tiers, a stela, granite, a thatched hut, a fallen trunk, a
// dugout, crates, the bank of a palm grove; an islet in a water. Each is built along x in its own metres,
// then set down on its footprint. And the teams' palisades behind the flags.
import {
  GROVE,
  GROVE_BANK,
  HUT,
  LOG,
  STELA,
  TIERS,
  along,
} from '../../../shared/gen/open/beach/clumps';
import { STACK } from '../../../shared/gen/open/types';
import type { Clump } from '../../../shared/gen/open/types';
import { hash } from '../../../shared/maths/hash';
import { BARK } from '../../foliage/layers';
import { BARK as BARK_RGB } from '../../jungle/data';
import { rock } from '../../jungle/rocks';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { cut, panel, quad, taper } from '../../open/kit';
import { tone } from '../../seraph/mesh';
import { lerp } from '../../shape/vec';
import { grid } from '../../shape/grid';
import { rod } from '../../shape/lathe';
import { CORAL, JADE, PALE_WOOD, ROPE, THATCH, WOOD } from './data';
import { boss, hewn, ledge } from './stone';
import type { Stone } from './stone';
import { planked } from './wood';

/** What a clump is built with: its map's stone and its planks' light. */
export interface Kit {
  stone: Stone;
  planks: number;
}
type Build = (o: number[], L: number, D: number, id: number, kit: Kit) => void;

/** How far over 0 a rock is built, then brought down: the headlands' rocks are wet at the sea's height (../../jungle/rocks.ts). */
const DRY = 60;
/** A block of granite round (x, z), `R` wide and `H` high from `y`. */
const granite = (
  o: number[],
  x: number,
  y: number,
  z: number,
  R: number,
  H: number,
  s: number,
  lod = 3,
) => {
  const from = o.length;
  rock(o, () => DRY + y, [x, z, R, H, s], lod);
  for (let i = from + 1; i < o.length; i += STRIDE) {
    o[i] -= DRY;
  }
};
const X: Vec3 = [1, 0, 0];
const Z: Vec3 = [0, 0, 1];

/** A run of blocks along x from a to b, z0 to z1, up from `y`, each its own height in `high`. */
const course = (
  o: number[],
  [a, b]: number[],
  [z0, z1]: number[],
  y: number,
  high: number[],
  stone: Stone,
  id: number,
  k = 0.92,
) =>
  high.forEach((h, i) => {
    const [x0, x1] = [i, i + 1].map(m => a + ((b - a) * m) / high.length);
    const s = id + 17 * i;
    const d = 0.05 * hash(s, 1, 101);
    hewn(o, [x0 + 0.01, y, z0 + d], [x1 - 0.01, y + h, z1 - d], stone, s, k, 0.1, 0.9);
  });

/** A skirt of palm leaves from the rectangle `a` at `y0` up to `b` at `y1`: a strip a leaf, each its own straw, its own length. */
const thatch = (o: number[], a: number[], y0: number, b: number[], y1: number, id: number) => {
  const ring = (r: number[], y: number): Vec3[] => [
    [r[0], y, r[1]],
    [r[2], y, r[1]],
    [r[2], y, r[3]],
    [r[0], y, r[3]],
  ];
  const [low, high] = [ring(a, y0), ring(b, y1)];
  const between = (p: Vec3, q: Vec3, t: number) => p.map((v, k) => lerp(v, q[k], t)) as Vec3;
  const out: Vec3[] = [
    [0, 0.75, -0.66],
    [0.66, 0.75, 0],
    [0, 0.75, 0.66],
    [-0.66, 0.75, 0],
  ];
  out.forEach((m, i) => {
    const j = (i + 1) % 4;
    const n = Math.round(Math.hypot(low[j][0] - low[i][0], low[j][2] - low[i][2]) / 0.42);
    for (let k = 0; k < n; k++) {
      const hem = 0.16 * hash(id + i, k, 125);
      const [s, t] = [k / n, (k + 1) / n];
      const foot = (e: number): Vec3 => {
        const p = between(low[i], low[j], e);
        return [p[0], p[1] - hem, p[2]];
      };
      const q = [foot(s), foot(t), between(high[i], high[j], t), between(high[i], high[j], s)];
      quad(o, q, m, tone(THATCH, 0.72 + 0.4 * hash(id + i, k, 127)), -1);
    }
  });
};

const BUILD: Record<string, Build> = {
  // An islet: rock out of the water, its palms planted by grove.ts.
  [STACK]: (o, L, D, id) => {
    granite(o, L / 2, -2.9, D / 2, L * 0.44, 4.7, id, 4);
    granite(o, L * 0.36, -1.4, D * 0.6, L * 0.26, 4, id + 3);
    granite(o, L * 0.68, -2, D * 0.36, L * 0.24, 3.7, id + 5);
  },

  ruin: (o, L, D, id, { stone }) => {
    const z = [0.55, D - 0.55];
    const h = (k: number) => hash(id, k, 103);
    const m = L * 0.62;
    // The plinth, the wall in two courses, a band between them, its broken top.
    hewn(o, [0.1, -0.1, 0.35], [L - 0.1, 0.4, D - 0.35], stone, id, 0.8);
    course(o, [0.2, m], z, 0.35, [1.35, 1.35, 1.35], stone, id + 1);
    ledge(o, [0.12, 1.6, 0.42], [m + 0.05, 1.94, D - 0.42], stone, id + 2, 1.06, 0.07);
    course(o, [0.2, m], z, 1.9, [1.25, 1.1, 0.55 + 0.5 * h(1)], stone, id + 40);
    course(o, [m, L - 0.2], z, 0.35, [1.15, 0.8, 0.5 + 0.3 * h(2)], stone, id + 60, 0.88);
    // What fell of it, against its foot.
    for (let i = 0; i < 3; i++) {
      const x = m + 0.4 + 1 * i;
      const r = 0.2 + 0.14 * h(5 + i);
      const at = i % 2 ? 0.28 : D - 0.28;
      hewn(
        o,
        [x - r, -0.05, at - r * 0.8],
        [x + r, r * 1.5, at + r * 0.8],
        stone,
        id + 80 + i,
        0.95,
      );
    }
  },

  crag: (o, L, D, id) => {
    granite(o, L * 0.36, 0, D * 0.5, 2.05, 3.45, id, 4);
    granite(o, L - 1.6, 0, D * 0.54, 1.35, 1.75, id + 7);
    granite(o, L * 0.62, 0, D * 0.2, 0.6, 0.8, id + 9, 2);
  },

  altar: (o, L, D, id, { stone }) => {
    TIERS.forEach(([d, top], i) => {
      const y = i ? TIERS[i - 1][1] : -0.1;
      hewn(o, [d, y, d], [L - d, top - 0.28, D - d], stone, id + i, 0.86, 0.06, 0.4);
      ledge(
        o,
        [d - 0.1, top - 0.28, d - 0.1],
        [L - d + 0.1, top, D - d + 0.1],
        stone,
        id + 9 + i,
        1.06,
        0.09,
      );
      // Its stair, on the two sides that look along the map, between two ramps of stone.
      const next = i ? TIERS[i - 1][0] : d - 0.45;
      const from = i ? TIERS[i - 1][1] : 0;
      const n = i ? 3 : 2;
      for (const m of [0, 1]) {
        const out = (v: number) => (m ? D - v : v);
        for (let k = 0; k < n; k++) {
          const [a, b] = [out(next + ((d - next) * k) / n), out(d + 0.05)];
          const y1 = from + ((top - from) * (k + 1)) / (n + 1);
          const [z0, z1] = [Math.min(a, b), Math.max(a, b)];
          hewn(
            o,
            [L / 2 - 1, from - 0.1, z0],
            [L / 2 + 1, y1, z1],
            stone,
            id + 20 + k,
            0.96,
            0.04,
            0.2,
          );
        }
      }
    });
    // The table on its top, a bowl of embers in it.
    const y = TIERS[2][1];
    hewn(
      o,
      [L / 2 - 0.8, y - 0.05, D / 2 - 0.45],
      [L / 2 + 0.8, y + 0.3, D / 2 + 0.45],
      stone,
      id + 30,
      0.8,
    );
  },

  stela: (o, L, D, id, { stone }) => {
    const { plinth, half, thick, high } = STELA;
    const [x, z] = [L / 2, D / 2];
    hewn(o, [0.2, -0.1, 0.3], [L - 0.2, 0.3, D - 0.3], stone, id, 0.84);
    hewn(o, [0.45, 0.25, 0.5], [L - 0.45, plinth, D - 0.5], stone, id + 1, 1);
    hewn(
      o,
      [x - half, plinth - 0.05, z - thick],
      [x + half, high, z + thick],
      stone,
      id + 2,
      0.94,
      0.14,
      0.5,
    );
    // Its glyphs, cut in two columns on both faces: blocks a finger proud, each its own carving.
    for (const m of [-1, 1]) {
      const f = z + m * thick;
      for (let i = 0; i < 10; i++) {
        const [u, v] = [(i % 2) - 0.5, i >> 1];
        const [gx, gy] = [x + u * 0.84, plinth + 0.35 + v * 0.55];
        const w = 0.33 + 0.05 * hash(id, i, 105);
        boss(o, [gx - w, gy, gx + w, gy + 0.44], f - m * 0.02, m * 0.07, stone, 1.14);
        const e = 0.14 + 0.08 * hash(id, i, 107);
        boss(o, [gx - e, gy + 0.09, gx + e * 0.4, gy + 0.35], f + m * 0.04, m * 0.05, stone, 0.68);
      }
    }
    // Two lesser stones beside it.
    for (const u of [0.5, L - 1.5]) {
      hewn(
        o,
        [u, plinth - 0.05, z - 0.5],
        [u + 1, 1.7, z + 0.5],
        stone,
        id + 90 + u,
        0.9,
        0.12,
        0.9,
      );
      ledge(
        o,
        [u - 0.08, 1.2, z - 0.58],
        [u + 1.08, 1.45, z + 0.58],
        stone,
        id + 92 + u,
        1.05,
        0.06,
      );
    }
  },

  hut: (o, L, D, id, { planks }) => {
    const { in: d, eaves, ridge } = HUT;
    // Its low walls of planks between posts, a doorway dark in each long side.
    planked(o, [d, 0, d], [L - d, eaves, D - d], planks - 0.12);
    for (const z of [d, D - d]) {
      const m = z < D / 2 ? -1 : 1;
      const at = (k: number) => z + m * 0.02 * k;
      const door: [number, number][] = [
        [-0.6, 0.05],
        [-0.6, 1.95],
        [0.6, 1.95],
        [0.6, 0.05],
      ];
      const u = L * (m > 0 ? 0.36 : 0.64);
      panel(o, [u, 0, at(1)], X, [0, 0, m], door, [0.03, 0.025, 0.02], -1);
      for (const s of [-0.68, 0.68]) {
        rod(o, 1, [u + s, 0, at(2)], [u + s, 2.05, at(2)], X, 0.08, tone(WOOD, 1.1));
      }
      rod(o, 1, [u - 0.85, 2.05, at(2)], [u + 0.85, 2.05, at(2)], Z, 0.08, tone(WOOD, 1.1));
      for (const x of [d, L / 2, L - d]) {
        rod(o, 1, [x, 0, z], [x, eaves + 0.1, z], X, 0.11, WOOD);
      }
    }
    // The thatch: skirts of palm leaves one over another up to the ridge, each hanging past the last.
    const n = 5;
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1.35) / n].map(v => Math.min(1, v));
      const q = (t: number) => {
        const [u, v] = [(L / 2 - 1.5) * t, (D / 2 - 0.12) * t];
        return [0.05 + u, 0.05 + v, L - 0.05 - u, D - 0.05 - v];
      };
      const y = (t: number) => eaves - 0.25 + (ridge - eaves + 0.25) * t;
      thatch(o, q(a), y(a) - 0.1, q(b), y(b), id + 9 * i);
    }
    rod(
      o,
      1,
      [L / 2 - 1.6, ridge + 0.02, D / 2],
      [L / 2 + 1.6, ridge + 0.02, D / 2],
      Z,
      0.13,
      ROPE,
    );
  },

  wall: (o, L, D, id, { stone }) => {
    const h = (k: number) => 0.62 + 0.22 * hash(id, k, 111);
    course(o, [0.12, L - 0.12], [0.36, D - 0.36], -0.1, [0.62, 0.62, 0.62, 0.62], stone, id, 0.84);
    course(
      o,
      [0.12, L - 0.12],
      [0.42, D - 0.42],
      0.5,
      [h(1), h(2) * 0.8, h(3), h(4), h(5) * 0.6],
      stone,
      id + 9,
    );
  },

  log: (o, L, D, id) => {
    const { r, y } = LOG;
    const from = o.length;
    const rings = 9;
    const at = (i: number, j: number): [Vec3, Vec3, number[]] => {
      const a = (j / 10) * 2 * Math.PI;
      const x = 0.25 + ((L - 0.5) * i) / rings;
      const b = 1 + 0.07 * (hash(i, j % 10, 113 + id) - 0.5) + (i % 2 ? 0.02 : -0.02);
      const s = r * b * (1 - 0.14 * (i / rings));
      const [c, u] = [Math.cos(a), Math.sin(a)];
      return [[x, y + u * s, D / 2 + c * s], [0, u, c], tone(BARK_RGB, 0.72 + 0.16 * (i % 2))];
    };
    grid(o, rings, 10, at, BARK);
    for (let i = from + 8; i < o.length; i += STRIDE) {
      o[i] = BARK;
    }
    // Its sawn ends, pale, ringed.
    for (const [x, m, k] of [
      [0.25, -1, 1],
      [L - 0.25, 1, 0.86],
    ]) {
      for (const [q, t] of [
        [1, 0.7],
        [0.72, 1],
        [0.4, 0.82],
      ]) {
        const pts = Array.from({ length: 10 }, (_, j): [number, number] => {
          const a = (j / 10) * 2 * Math.PI;
          return [Math.cos(a) * r * k * q, y + Math.sin(a) * r * k * q];
        });
        panel(
          o,
          [x + m * 0.01 * (2 - q), 0, D / 2],
          Z,
          [m, 0, 0],
          pts,
          tone(PALE_WOOD, 1.3 * t),
          -1,
        );
      }
    }
    // A stub of a branch.
    rod(
      o,
      1,
      [L * 0.6, y + r * 0.6, D / 2],
      [L * 0.66, y + r + 0.32, D / 2 + 0.2],
      Z,
      0.13,
      tone(BARK_RGB, 0.7),
      BARK,
    );
  },

  canoe: (o, L, D, id) => {
    const [a, b] = id % 2 ? [CORAL, JADE] : [JADE, CORAL];
    const rows = 10;
    // The hull's section at the share t along it: narrow and raised at both ends.
    const at = (t: number, s: number, k: number): Vec3 => {
      const e = 1 - Math.abs(2 * t - 1) ** 2.6;
      const w = (0.12 + 0.46 * e) * k;
      const keel = 0.42 + 0.34 * (1 - e);
      const rim = 0.95 + 0.24 * (1 - e);
      const c = Math.cos(Math.PI * s);
      const u = Math.sin(Math.PI * s);
      return [0.25 + (L - 0.5) * t, rim - (rim - keel) * u * k, D / 2 - c * w];
    };
    const hull = (k: number, rgb: (s: number) => number[], m: number) =>
      grid(o, rows, 8, (i, j) => {
        const s = j / 8;
        const n: Vec3 = [0, -Math.sin(Math.PI * s) * m, -Math.cos(Math.PI * s) * m];
        return [at(i / rows, s, k), n, rgb(s)];
      });
    hull(1, s => (Math.abs(s - 0.5) > 0.3 ? a : tone(WOOD, 1.2)), 1);
    hull(0.86, () => tone(WOOD, 0.8), -1);
    // The gunwales, the thwarts, a paddle, the two trestles it lies on.
    for (const s of [0, 1]) {
      for (let i = 0; i < rows; i++) {
        rod(o, 0, at(i / rows, s, 0.95), at((i + 1) / rows, s, 0.95), [0, 1, 0], 0.06, b);
      }
    }
    for (const t of [0.3, 0.5, 0.7]) {
      const [p, q] = [at(t, 0, 0.9), at(t, 1, 0.9)];
      cut(
        o,
        [p[0] - 0.12, p[1] - 0.1, p[2]],
        [p[0] + 0.12, p[1] - 0.04, q[2]],
        PALE_WOOD,
        -1,
        0.02,
      );
    }
    for (const x of [L * 0.25, L * 0.75]) {
      for (const m of [-1, 1]) {
        rod(o, 1, [x, 0, D / 2 - m * 0.55], [x, 0.72, D / 2 + m * 0.42], X, 0.07, WOOD);
      }
    }
  },

  stones: (o, _, D, id) => {
    granite(o, 1.5, 0, D / 2, 1.16, 1.35, id);
    granite(o, 3.75, 0, D / 2 + 0.2, 0.92, 0.95, id + 3);
    granite(o, 2.7, 0, D - 0.55, 0.4, 0.45, id + 5, 2);
  },

  crates: (o, L, D, id, { planks }) => {
    const crate = (lo: Vec3, hi: Vec3, k: number) => {
      planked(o, lo, hi, planks + k);
      // Its battens, along the edges of its sides and across its top.
      const t = 0.07;
      for (const [x0, x1] of [
        [lo[0] - 0.03, lo[0] + t],
        [hi[0] - t, hi[0] + 0.03],
      ]) {
        for (const [z0, z1] of [
          [lo[2] - 0.03, lo[2] + t],
          [hi[2] - t, hi[2] + 0.03],
        ]) {
          cut(o, [x0, lo[1], z0], [x1, hi[1] + 0.02, z1], tone(WOOD, 0.9), -1, 0.02);
        }
      }
      for (const z of [lo[2] - 0.03, hi[2] - t]) {
        cut(
          o,
          [lo[0], hi[1] - 0.14, z],
          [hi[0], hi[1] + 0.03, z + t + 0.03],
          tone(WOOD, 1.05),
          -1,
          0.02,
        );
      }
    };
    crate([0.15, 0, 0.15], [1.95, 1.28, 1.95], 0);
    crate([2.2, 0, 0.75], [L - 0.15, 0.98, D - 0.35], 0.12);
    // A coil of rope and a jar on the low one's side.
    const jar: [number, number][] = [
      [0.12, 0],
      [0.26, 0.2],
      [0.24, 0.42],
      [0.13, 0.55],
    ];
    grid(o, jar.length - 1, 8, (i, j) => {
      const q = (j / 8) * 2 * Math.PI;
      const [r, y] = jar[i];
      return [
        [0.6 + Math.cos(q) * r, y, D - 0.35 + Math.sin(q) * r],
        [Math.cos(q), 0.2, Math.sin(q)],
        tone(CORAL, 0.75 + 0.1 * (id % 3)),
      ];
    });
  },

  // A grove's bank: stones round a mound of earth; its palms and its ferns are grove.ts's.
  [GROVE]: (o, L, D, id) => {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.4 * hash(id, i, 115)) / n) * 2 * Math.PI;
      const R = 0.5 + 0.12 * hash(id, i, 117);
      const d = L / 2 - 0.72;
      granite(
        o,
        L / 2 + Math.cos(a) * d,
        0,
        D / 2 + Math.sin(a) * d,
        R,
        GROVE_BANK * (0.7 + 0.4 * hash(id, i, 119)),
        id + i,
        2,
      );
    }
    // The earth within them, under the ferns.
    const e = 0.62;
    taper(
      o,
      [e, e, L - e, D - e],
      0.2,
      [1.1, 1.1, L - 1.1, D - 1.1],
      GROVE_BANK - 0.05,
      [0.1, 0.12, 0.05],
      -1,
    );
  },
};

/** The clump `c` into `o`, its floor at `y`: built along x, turned onto its footprint. */
export const clump = (o: number[], c: Clump, y: number, kit: Kit) => {
  const { k, q } = c;
  const [w, d] = [q[2] - q[0], q[3] - q[1]];
  const from = o.length;
  BUILD[k](o, Math.max(w, d), Math.min(w, d), Math.round(q[0] * 3 + q[1] * 7), kit);
  for (let i = from; i < o.length; i += STRIDE) {
    if (!along(c)) {
      [o[i], o[i + 2]] = [o[i + 2], o[i]];
      [o[i + 3], o[i + 5]] = [o[i + 5], o[i + 3]];
    }
    o[i] += q[0];
    o[i + 1] += y;
    o[i + 2] += q[1];
  }
};

/**
 * The team's palisade over the box from `lo` to `hi` behind its flag, facing `way` along z: sharpened
 * logs, and cloths of its colour `rgb` hung on them, a pale band across each.
 */
export const palisade = (o: number[], lo: Vec3, hi: Vec3, way: number, rgb: Vec3) => {
  const z = (lo[2] + hi[2]) / 2;
  const r = 0.27;
  const n = Math.round((hi[0] - lo[0]) / (2 * r));
  for (let i = 0; i < n; i++) {
    const x = lo[0] + ((hi[0] - lo[0]) * (i + 0.5)) / n;
    const top = hi[1] - 0.35 + 0.3 * hash(i, 1, 121);
    const c = tone(BARK_RGB, 0.62 + 0.22 * hash(i, 2, 121));
    const at = (y: number): Vec3 => [x, y, z];
    rod(o, 1, at(lo[1] - 0.2), at(top), X, r, c, BARK);
    rod(o, 1, at(top), at(top + 0.5), X, r, tone(PALE_WOOD, 1.1), -1, [1, 0.05]);
  }
  for (const y of [0.75, 2.25]) {
    const f = z + way * (r + 0.02);
    cut(
      o,
      [lo[0], lo[1] + y - 0.08, f - 0.06],
      [hi[0], lo[1] + y + 0.08, f + 0.06],
      ROPE,
      -1,
      0.03,
    );
  }
  const m = 5;
  for (let i = 0; i < m; i++) {
    const a = lo[0] + ((hi[0] - lo[0]) * (i + 0.12)) / m;
    const b = lo[0] + ((hi[0] - lo[0]) * (i + 0.88)) / m;
    const folds = 6;
    const p = (k: number, y: number): Vec3 => [
      a + ((b - a) * k) / folds,
      lo[1] + y,
      z + way * (r + 0.13 + 0.05 * Math.cos(k * 2.4 + i)),
    ];
    for (let k = 0; k < folds; k++) {
      const light = 0.88 + 0.16 * Math.cos(k * 2.4 + i + 1.2);
      const strip = (y0: number, y1: number, c: number[]) =>
        quad(o, [p(k, y0), p(k + 1, y0), p(k + 1, y1), p(k, y1)], [0, 0, way], tone(c, light), -1);
      strip(0.35, 0.95, rgb);
      strip(0.95, 1.2, [0.86, 0.82, 0.7]);
      strip(1.2, 2.75, rgb);
    }
  }
};
