// The cracked stretch of the east wall: a coat of render over blockwork, fallen off round its middle, cracks
// run out from there; a blow opens it wider and takes blocks out of it. Knocked down: a torn opening, its
// blocks on the ground, drawn only.
import type { Weak } from '../../../shared/infiltration/types';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import type { Vert } from '../../shape/rounded';
import { block, patch, roundBox, swept } from '../../shape/rounded';
import { rod, slab } from '../../yard/kit';
import { FOOT } from '../data';
import { chance } from '../stuff';
import type { Stuff } from '../stuff';
import { tilted } from '../tilted';

const FOOT_TOP = FOOT[FOOT.length - 1][1] * 1.5 + 0.02;
/** How far the wall's foot (curtain.ts) stands out at the height `y`. */
const foot = (y: number): number => {
  for (let i = 1; i < FOOT.length; i++) {
    const [[a, ya], [b, yb]] = [FOOT[i - 1], FOOT[i]];
    if (y < yb * 1.5) {
      const t = (y - ya * 1.5) / ((yb - ya) * 1.5);
      // Clear of the curve between two of a crack's points.
      return a + (b - a) * t + 0.012;
    }
  }
  return 0;
};

const RAYS = 30;
/** Where the render has come off after `n` blows: its middle, and its edge along the ray `i`. */
const bare = ({ min, max }: Weak, n: number) => {
  const [cz, cy] = [(min[2] + max[2]) / 2 + 0.08, max[1] * 0.56];
  return (i: number): [z: number, y: number] => {
    const a = (i * 2 * Math.PI) / RAYS;
    const r = (0.36 + 0.13 * n) * (0.72 + 0.5 * chance(i % RAYS, 3) ** 2 + 0.16 * Math.sin(3 * a));
    return [cz + r * 0.95 * Math.cos(a), cy + r * 1.35 * Math.sin(a)];
  };
};

/** A crack: points on the wall's face, and its width at each. */
export type Crack = { at: [z: number, y: number][]; w: number };

/** The cracks after `n` blows, from the bare patch out to the edges and a little past them. */
export const cracksOf = (weak: Weak, n: number): Crack[] => {
  const edge = bare(weak, n);
  const { min, max } = weak;
  const out: Crack[] = [];
  const count = 7 + 3 * n;
  for (let i = 0; i < count; i++) {
    const c = (k: number) => chance(i, k, 41);
    const ray = Math.round(((i + 0.5 * c(1)) * RAYS) / count) % RAYS;
    let [z, y] = edge(ray);
    let a = (ray * 2 * Math.PI) / RAYS;
    // From the foot's top where the bare patch goes on under it.
    const at: Crack['at'] =
      y < FOOT_TOP
        ? [
            [z, FOOT_TOP],
            [z, y - 0.03],
          ]
        : [[z, y]];
    const steps = 4 + Math.floor(3 * c(2)) + n;
    for (let k = 0; k < steps; k++) {
      a += 1.5 * (chance(i, k, 43) - 0.5);
      const l = 0.09 + 0.1 * chance(i, k, 44);
      [z, y] = [z + l * Math.cos(a), y + l * Math.sin(a)];
      if (z < min[2] - 0.3 || z > max[2] + 0.3 || y > max[1] + 0.45 || y < 0.1) {
        break;
      }
      // Beside it the wall's foot stands out over them.
      if ((z < min[2] || z > max[2]) && y < 1) {
        break;
      }
      at.push([z, y]);
      if (k === 2 && c(5) < 0.6) {
        // A branch.
        const b = a + (c(6) < 0.5 ? 0.9 : -0.9);
        out.push({
          at: [
            [z, y],
            [z + 0.13 * Math.cos(b), Math.max(0.1, y + 0.13 * Math.sin(b))],
            [z + 0.2 * Math.cos(b + 0.4), Math.max(0.1, y + 0.22 * Math.sin(b + 0.4))],
          ],
          w: 0.6,
        });
      }
    }
    out.push({ at, w: 1 });
  }
  return out;
};

/** The cracks as ribbons that thin out to their ends, `off` before the face, `wide` at their roots: quads for `put`. */
export const ribbons = (
  weak: Weak,
  n: number,
  off: number,
  wide: number,
  put: (q: readonly [Vec3, Vec3, Vec3, Vec3]) => void,
  /** The cracks, and how far the face stands out under them. */
  cracks: Crack[] = cracksOf(weak, n),
  skin: (y: number, z: number) => number = foot,
) => {
  const X = weak.max[0];
  for (const { at, w } of cracks) {
    const half = (i: number) => (wide / 2) * w * (1 - (0.85 * i) / (at.length - 1));
    const side = (i: number, e: number): Vec3 => {
      const [a, b] = [at[Math.max(0, i - 1)], at[Math.min(at.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const h = (e * half(i)) / l;
      const [z, y] = [at[i][0] - (b[1] - a[1]) * h, at[i][1] + (b[0] - a[0]) * h];
      return [X + skin(at[i][1], at[i][0]) + off, y, z];
    };
    for (let i = 0; i + 1 < at.length; i++) {
      put([side(i, -1), side(i, 1), side(i + 1, 1), side(i + 1, -1)]);
    }
  }
};

/** The render on one face of it, off the bare patch, the wall's foot on it; `way` 1 the outer face. */
const coat = (s: Stuff, weak: Weak, n: number, way: 1 | -1) => {
  const { min, max } = weak;
  const X = way > 0 ? max[0] : min[0];
  const k = s.of('wall', 0.97);
  const edge = bare(weak, way > 0 ? n : n - 1.4);
  const [z0, z1, y1] = [min[2], max[2], max[1]];
  const mid = [(z0 + z1) / 2 + 0.08, max[1] * 0.56];
  /** Where the ray of `i` leaves the stretch. */
  const far = (i: number): [number, number] => {
    const [z, y] = edge(i);
    const [dz, dy] = [z - mid[0], y - mid[1]];
    const t = Math.min(
      dz > 0 ? (z1 - mid[0]) / dz : dz < 0 ? (z0 - mid[0]) / dz : Infinity,
      dy > 0 ? (y1 - mid[1]) / dy : dy < 0 ? -mid[1] / dy : Infinity,
    );
    return [mid[0] + dz * t, mid[1] + dy * t];
  };
  const ROWS = 2;
  const v = (i: number, r: number, sunk = 0): Vert => {
    const [a, b] = [edge(i), far(i)];
    const [z, y] = [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r];
    return [[X + way * (0.006 - sunk), y, z], [way, 0, 0], z, y];
  };
  for (let i = 0; i < RAYS; i++) {
    for (let r = 0; r < ROWS; r++) {
      const [a, b] = [r / ROWS, (r + 1) / ROWS];
      patch(k, [v(i, a), v(i + 1, a), v(i + 1, b), v(i, b)]);
    }
    // The coat's broken edge.
    const [p, q, p1, q1] = [v(i, 0), v(i + 1, 0), v(i, 0, 0.09), v(i + 1, 0, 0.09)];
    const e = edge(i);
    const m: Vec3 = [0, mid[1] - e[1], mid[0] - e[0]];
    patch({ ...k, w: k.w - 0.25 }, [
      [p[0], m, 0, i * 0.1],
      [q[0], m, 0, i * 0.1 + 0.1],
      [q1[0], m, 0.09, i * 0.1 + 0.1],
      [p1[0], m, 0.09, i * 0.1],
    ]);
  }
  // The corners the rays pass by.
  for (const [z, y] of [
    [z0, y1],
    [z1, y1],
    [z0, 0],
    [z1, 0],
  ]) {
    let best = 0;
    let least = Infinity;
    for (let i = 0; i < RAYS; i++) {
      const [a, b] = [far(i), far(i + 1)];
      const d = Math.hypot((a[0] + b[0]) / 2 - z, (a[1] + b[1]) / 2 - y);
      const turns = Math.abs(a[0] - b[0]) > 1e-4 && Math.abs(a[1] - b[1]) > 1e-4;
      if (turns && d < least) {
        [best, least] = [i, d];
      }
    }
    if (least < Infinity) {
      const at: Vert = [[X + way * 0.006, y, z], [way, 0, 0], z, y];
      patch(k, [v(best, 1), at, at, v(best + 1, 1)]);
    }
  }
};

/** Whether some of a block's face is off the coat after `n` blows. */
const shows = (weak: Weak, n: number, z0: number, z1: number, y0: number, y1: number) => {
  const edge = bare(weak, n);
  const [cz, cy] = [(weak.min[2] + weak.max[2]) / 2 + 0.08, weak.max[1] * 0.56];
  const inside = (z: number, y: number) => z > z0 && z < z1 && y > y0 && y < y1;
  return Array.from({ length: RAYS }, (_, i) => edge(i)).some(([z, y]) =>
    [0.25, 0.5, 0.75, 1].some(t => inside(cz + (z - cz) * t, cy + (y - cy) * t)),
  );
};

const COURSES = 5;
/** Blocks gone after 1 and 2 blows, by course and place. */
const GONE = [[], ['2:1'], ['2:1', '3:1', '2:2']];

/** Whole, or `n` blows taken. */
export const standing = (s: Stuff, weak: Weak, n: number) => {
  const { min, max } = weak;
  const [z0, z1] = [min[2], max[2]];
  // What is seen between its blocks.
  slab(s.of('soot', 0.35, TEX.CONCRETE), [min[0] + 0.3, 0, z0], [max[0] - 0.3, max[1], z1], 0.01);
  s.dress.weak?.core?.(s, weak, n);
  for (let c = 0; c < COURSES && !s.dress.weak?.core; c++) {
    const [y0, y1] = [(max[1] * c) / COURSES, (max[1] * (c + 1)) / COURSES];
    const cuts = c % 2 ? [z0, z0 + 0.27, z0 + 0.8, z0 + 1.33, z1] : [z0, z0 + 0.53, z0 + 1.07, z1];
    for (let i = 0; i + 1 < cuts.length; i++) {
      if (GONE[n].includes(`${c}:${i}`)) {
        continue;
      }
      // None whose place shows on neither side: under the coat to the end.
      if (!shows(weak, n, cuts[i], cuts[i + 1], y0, y1)) {
        continue;
      }
      const q = (k: number) => chance(c * 7 + i, k, 47);
      const loose = q(1) < 0.45 ? 0.02 + 0.03 * n : 0;
      const k = tilted(
        s.of(q(2) < 0.3 ? 'render' : 'bunker', 0.62 + 0.3 * q(3), TEX.CONCRETE),
        [(min[0] + max[0]) / 2, (y0 + y1) / 2, (cuts[i] + cuts[i + 1]) / 2],
        loose * 1.4 * (q(4) - 0.5),
        loose * 0.8 * (q(5) - 0.5),
      );
      const [h, w] = [(y1 - y0) / 2 - 0.012, (cuts[i + 1] - cuts[i]) / 2 - 0.012];
      const X = (max[0] - min[0]) / 2 - 0.05 + loose * q(6);
      slab(k, [-X, -h, -w], [X, h, w], 0.035);
    }
  }
  coat(s, weak, n, 1);
  coat(s, weak, n, -1);
  // The wall's foot runs on over it (curtain.ts).
  swept(
    s.of('bunker', 0.9),
    roundBox(min[0], max[0], z0, z1, 0),
    FOOT.map(([o, h]) => [o, h * 1.5] as const),
  );
  // Mortar smeared over old joints: someone patched it.
  // Of a dress's own wall, a little fresher.
  const pale = s.dress.cloth ? s.of('wall', 1.1) : s.of('render', 1.02, TEX.CONCRETE);
  for (const [z, y, a, b] of [
    [z0 + 0.34, 1.8, 0.22, 0.13],
    [z1 - 0.26, 1.12, 0.17, 0.12],
    [z0 + 0.2, 1.2, 0.11, 0.2],
  ].slice(0, [3, 1, 0][n])) {
    const n = 12;
    const at = (i: number): Vert => {
      const e = (i * 2 * Math.PI) / n;
      const r = 0.8 + 0.5 * chance(i % n, y, 57);
      const [u, v] = [z + a * r * Math.cos(e), y + b * r * Math.sin(e)];
      return [[max[0] + 0.01, v, u], [1, 0, 0], u, v];
    };
    for (let i = 1; i + 1 < n; i += 2) {
      patch(pale, [at(0), at(i + 2), at(i + 1), at(i)]);
    }
  }
  const dark = { ...s.of('soot', 0.16, TEX.CONCRETE) };
  ribbons(weak, n, 0.012, 0.03 + 0.012 * n, q =>
    patch(
      dark,
      q.map(p => [p, [1, 0, 0] as Vec3, 0.5, 0.5]),
    ),
  );
  for (let i = 0; i < 5 * n; i++) {
    const q = (k: number) => chance(i, k, 53);
    lump(s, [max[0] + 0.25 + 0.5 * q(1), 0, z0 + (z1 - z0) * q(2)], 0.05 + 0.1 * q(3), i);
  }
};

/** A piece of it on the ground. */
const lump = (s: Stuff, at: Vec3, r: number, i: number) => {
  const q = (k: number) => chance(i, k, 59);
  block(
    tilted(
      s.of(q(4) < 0.3 ? 'render' : 'bunker', 0.7 + 0.35 * q(1), TEX.CONCRETE),
      [at[0], at[1] + r * 0.4, at[2]],
      6 * q(2),
      0.7 * (q(3) - 0.5),
    ),
    [-r, -r * 0.7, -r * 0.75],
    [r * (0.8 + 0.5 * q(5)), r * 0.7, r * 0.75],
    r * 0.35,
    r * 0.3,
    1,
  );
};

/** Knocked down. */
export const fallen = (s: Stuff, { min, max }: Weak) => {
  const mid = (min[0] + max[0]) / 2;
  const half = (max[0] - min[0]) / 2;
  // Its torn edges: both sides, and over it.
  for (const way of [1, -1] as const) {
    const z = way > 0 ? min[2] : max[2];
    for (let y = 0, i = 0; y < max[1] - 0.1; i++) {
      const q = (k: number) => chance(z + k, i, 61);
      const h = Math.min(0.3 + 0.24 * q(1), max[1] - y);
      const r = 0.03 + 0.13 * q(2);
      block(
        tilted(s.of('bunker', 0.72 + 0.3 * q(3), TEX.CONCRETE), [mid, y, z], 0.1 * (q(4) - 0.5), 0),
        [-half - 0.02, -0.03, way > 0 ? -0.12 : -r],
        [half + 0.02, h, way > 0 ? r : 0.12],
        0.06,
        0.05,
        1,
      );
      if (q(5) < 0.6) {
        const x = mid - half + 2 * half * q(6);
        rod(
          s.part('rebar', 'rust', 0.8),
          [x, y + 0.1, z],
          [x + 0.08, y + 0.2, z + way * (0.16 + 0.2 * q(7))],
          0.014,
          5,
        );
      }
      y += h * 0.92;
    }
  }
  for (let i = 0; i < 5; i++) {
    const q = (k: number) => chance(i, k, 67);
    const w = (max[2] - min[2]) / 5;
    const z = min[2] + w * (i + 0.5);
    slab(
      tilted(
        s.of('bunker', 0.7 + 0.3 * q(1), TEX.CONCRETE),
        [mid, max[1], z],
        0,
        0.08 * (q(2) - 0.5),
      ),
      [-half - 0.02, -0.03 - 0.12 * q(3), -w / 2 - 0.03],
      [half + 0.02, 0.05, w / 2 + 0.03],
      0.04,
    );
  }
  // The heap: low where he walks, bigger to the sides and inside.
  for (let i = 0; i < 24; i++) {
    const q = (k: number) => chance(i, k, 71);
    const x = min[0] - 1.1 + 3 * q(1);
    const z = min[2] - 0.45 + (max[2] - min[2] + 0.9) * q(2);
    const off = Math.abs(z - (min[2] + max[2]) / 2);
    const inWall = x > min[0] - 0.1 && x < max[0] + 0.1;
    if (inWall && (z < min[2] + 0.1 || z > max[2] - 0.1)) {
      continue;
    }
    lump(s, [x, 0, z], 0.05 + 0.05 * q(3) + (off > 0.55 ? 0.13 * q(4) : 0), i);
  }
};
