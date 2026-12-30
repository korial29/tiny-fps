// The marks kept on a map: each a mesh cut out of the drawn faces when it is made (cut.ts), written
// once into its place in one array the GPU has a copy of (pass.ts), and left alone until its place
// is wanted again. The shader ages them. No GL.
import { clamp } from '../../shared/maths/clamp';
import { LEHMER, lehmer } from '../../shared/maths/rng';
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import type { MarkBudget } from '../details/data';
import { cross, dot, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { IMPACT } from '../sfx/surface/data';
import { surfaceHit } from '../sfx/surface/hit';
import {
  BOOM_TRIS,
  CROWD,
  DEPTH,
  FACING,
  FADE,
  LEAST,
  LEFT,
  OFF,
  PAST,
  REACH,
  SHAPE,
  SHOT_TRIS,
  SHRINK,
  SOOT_K,
  SOOT_MAX,
  SPARE,
  STYLE,
  TIGHT_R,
  TRIES,
  UPRIGHT,
  VARY,
  WALLS,
} from './data';
import { cut } from './cut';
import type { Box } from './cut';
import { facing } from './faces';
import type { Faces } from './faces';
import type { Marks } from './types';

/** Floats of a vertex: its place and the mark's seed, its place in the mark (in radii) and the mark's shape + strength, when it was made and when it is gone. */
export const FLOATS = 10;

/** An explosion's box: along the world's axes, as its rays go. */
const SQUARE: Box['axes'] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/**
 * The ways down and up each of them, a hair aside: a ray right along an axis is stopped at once
 * beside a door's box (shared/world.ts ray()).
 */
const ALONG = SQUARE.map(a => [-1, 1].map(s => unit(a.map(c => c * s + 1e-4) as Vec3))) as [
  Vec3,
  Vec3,
][];

/** The marks as pass.ts draws them. */
export interface Book extends Marks {
  /** The vertices, FLOATS each; those of a mark that is gone stay, the shader drops them. */
  readonly v: Float32Array;
  /** Calls `draw` with each run of vertices that has marks standing: [first, count]; none once every mark is gone. In the array's order, as they blend. */
  runs(draw: (first: number, n: number) => void): void;
  /** The marks' clock, s. */
  time(): number;
  /** Calls `send` with each run of floats written since the last call: [first, count]. */
  sent(send: (first: number, n: number) => void): void;
}

/** The places of one size of mark in the array, used in turn: the next one is always the oldest's. */
interface Pool {
  /** Its first float, floats a place, places, and the most marks before the oldest fades early. */
  at: number;
  size: number;
  n: number;
  cap: number;
  life: number;
  next: number;
  /** For each place: the mark's middle, its radius and when it is gone; when it was last written (told to `sent`). */
  who: Float32Array;
  dirty: Uint8Array;
}

const pool = (at: number, tris: number, cap: number, life: number): Pool => {
  const n = cap + Math.ceil(cap * SPARE);
  return {
    ...{ at, size: tris * 3 * FLOATS, n, cap, life, next: 0 },
    who: new Float32Array(n * 5),
    dirty: new Uint8Array(n),
  };
};

export const createBook = (
  world: World,
  level: Float32Array,
  faces: Faces,
  { shots, booms, shotLife, boomLife }: MarkBudget,
): Book => {
  const small = pool(0, SHOT_TRIS, shots, shotLife);
  const big = pool(small.n * small.size, BOOM_TRIS, booms, boomLife);
  const pools = [small, big];
  const v = new Float32Array(big.at + big.n * big.size);
  /** The corners of the mark being cut (cut()). */
  const corners = new Float32Array(BOOM_TRIS * 9);
  const next = lehmer(29);
  /** In [0, 1): the same shots leave the same marks. */
  const rnd = () => next() / LEHMER;
  /** How this map's walls take a mark. */
  const walls = WALLS[world.def.scenery ?? 'city'] ?? STYLE.PLAIN;
  let clock = 0;
  const m: Vec3 = [0, 0, 0];

  /** The strength left to a mark at `p`, `r` wide, among those standing in its pool: 0 for none. */
  const alone = ({ who, n }: Pool, p: Vec3, r: number) => {
    let near = 0;
    for (let i = 0; i < n * 5; i += 5) {
      if (who[i + 4] > clock + FADE) {
        const [x, y, z] = [who[i] - p[0], who[i + 1] - p[1], who[i + 2] - p[2]];
        near += +(x * x + y * y + z * z < (0.45 * (r + who[i + 3])) ** 2);
      }
    }
    const k = 1 / (1 + CROWD * near);
    return k < LEAST ? 0 : k;
  };

  /** Cuts the drawn faces to the box `b`, those `takes` takes (by their normal, in `m`): the triangles, or -1 for more than `most`. */
  const cutOut = (b: Box, most: number, takes: (i: number) => boolean) => {
    const [lo, hi]: Vec3[] = [[...b.p], [...b.p]];
    b.axes.forEach((a, j) => {
      for (let i = 0; i < 3; i++) {
        lo[i] += Math.min(a[i] * b.lo[j], a[i] * b.hi[j]);
        hi[i] += Math.max(a[i] * b.lo[j], a[i] * b.hi[j]);
      }
    });
    let n = 0;
    faces.near(lo, hi, i => {
      if (n >= 0) {
        facing(level, i, m);
        if (takes(i)) {
          const k = cut(level, i, b, corners, n * 9, most - n);
          n = k < 0 ? -1 : n + k;
        }
      }
    });
    return n;
  };

  /** The mark `n` triangles long in `corners`, cut to `b`, into the next place of `to`. */
  const keep = (to: Pool, { p, axes }: Box, n: number, r: number, shape: number, k: number) => {
    const place = to.next;
    to.next = (place + 1) % to.n;
    const seed = rnd() * 97;
    const gone = clock + to.life;
    let w = to.at + place * to.size;
    v.fill(0, w, w + to.size);
    for (let c = 0; c < n * 9; c += 3) {
      const [x, y, z] = [corners[c], corners[c + 1], corners[c + 2]];
      for (let i = 0; i < 3; i++) {
        v[w + i] = p[i] + axes[0][i] * x + axes[1][i] * y + axes[2][i] * z;
      }
      v[w + 3] = seed;
      v[w + 4] = x / r;
      v[w + 5] = y / r;
      v[w + 6] = z / r;
      v[w + 7] = shape + clamp(k) * 0.99;
      v[w + 8] = clock;
      v[w + 9] = gone;
      w += FLOATS;
    }
    to.who.set([p[0], p[1], p[2], r, gone], place * 5);
    to.dirty[place] = 1;
    // Over the cap: the oldest standing fades now.
    const old = (place - to.cap + to.n) % to.n;
    if (to.who[old * 5 + 4] > clock + FADE) {
      const at = to.at + old * to.size;
      to.who[old * 5 + 4] = clock + FADE;
      for (let i = at + 9; i < at + to.size; i += FLOATS) {
        v[i] = v[i] && clock + FADE;
      }
      to.dirty[old] = 1;
    }
  };

  /** Whether the point is in a door, shut or not: it slides away from under a mark. */
  const onDoor = (p: Vec3) =>
    !!world.def.doors?.some(d => p.every((c, i) => c > d.min[i] - 0.05 && c < d.max[i] + 0.05));

  return {
    v,
    runs(draw) {
      for (const { at, size, n, who } of pools) {
        /** The first place of the run being walked, -1 between two. */
        let from = -1;
        for (let i = 0; i <= n; i++) {
          // The place past the last one ends the run. A mark that is gone is what the shader drops too.
          const on = i < n && who[i * 5 + 4] > clock;
          if (on && from < 0) {
            from = i;
          } else if (!on && from >= 0) {
            draw((at + from * size) / FLOATS, ((i - from) * size) / FLOATS);
            from = -1;
          }
        }
      }
    },
    time: () => clock,
    update: dt => void (clock += dt),
    hit(by, at, way, size = 1) {
      if (dot(way, way) < 1e-6) {
        return;
      }
      const d = unit(way);
      const [back, on] = REACH;
      const o = at.map((c, i) => c - d[i] * back) as Vec3;
      const n: Vec3 = [0, 0, 0];
      // What the shot struck, by the world the host shoots in: a ball that burst on a body or in the
      // air has no face there.
      if (ray(world, o, d, back + on) >= back + on) {
        return;
      }
      const t = faces.ray(o, d, back + on, n);
      if (t > back + on) {
        return;
      }
      const p = o.map((c, i) => c + d[i] * t) as Vec3;
      const left = LEFT[by][surfaceHit(world, p, n)];
      if (!left || onDoor(p)) {
        return;
      }
      const r = left[1] * size * (1 + VARY * (2 * rnd() - 1));
      const k = left[2] * alone(small, p, r);
      if (!k) {
        return;
      }
      // Up the wall, or on the ground the way the shot went.
      const s = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : d, n));
      const axes: Box['axes'] = [s, cross(n, s), n];
      for (let i = 0, R = r; i < TRIES; i++, R *= SHRINK) {
        const box: Box = { p, axes, lo: [-R, -R, -R * DEPTH], hi: [R, R, R * DEPTH] };
        const tris = cutOut(box, SHOT_TRIS, () => dot(m, n) > FACING);
        if (tris >= 0) {
          if (tris) {
            const pale = walls === STYLE.PALE && Math.abs(n[1]) < UPRIGHT;
            keep(small, box, tris, R, left[0] + (pale ? walls : 0), k);
          }
          return;
        }
      }
    },
    boom(at, r) {
      const { water } = world.def;
      if (water !== undefined && at[1] <= water + IMPACT.WET) {
        return;
      }
      // Off the face it burst on, so that it looks onto it; then only as far as it sees each way:
      // no soot on the floor behind a wall.
      const p: Vec3 = [...at];
      /** How near the closest face is, on each axis. */
      const off = [0, 0, 0];
      for (let i = 0; i < 3; i++) {
        const up = ray(world, p, ALONG[i][1], 2 * OFF);
        const down = ray(world, p, ALONG[i][0], 2 * OFF);
        off[i] = i === 1 ? down : Math.min(up, down);
        // Between two faces nearer than that, in the middle of them: never into the other one.
        p[i] +=
          up + down < 2 * OFF ? (up - down) / 2 : Math.max(OFF - down, 0) - Math.max(OFF - up, 0);
      }
      // The shader tells the wall from the floor under PALE soot; TIGHT is for what burst on a wall.
      const style =
        walls === STYLE.TIGHT && Math.min(off[0], off[2]) >= Math.min(off[1], 2 * OFF)
          ? STYLE.PLAIN
          : walls;
      let R =
        Math.min(r, SOOT_MAX) * (1 + VARY * (rnd() - 0.5)) * (style === STYLE.TIGHT ? TIGHT_R : 1);
      for (let j = 0; j < TRIES; j++, R *= SHRINK) {
        const [near, far]: Vec3[] = [
          [0, 0, 0],
          [0, 0, 0],
        ];
        for (let i = 0; i < 3; i++) {
          far[i] = Math.min(R, ray(world, p, ALONG[i][1], R) + PAST);
          near[i] = -Math.min(R, ray(world, p, ALONG[i][0], R) + PAST);
        }
        const box: Box = { p, axes: SQUARE, lo: [-R, -R, -R], hi: [R, R, R] };
        const tris = cutOut(box, BOOM_TRIS, i => {
          // A wall that stands across an axis is what stops the soot along it: a curved one, drawn
          // past its solid box, is not cut there; the floor behind it is.
          for (let j = 0; j < 3; j++) {
            const across = Math.abs(m[j]) > 0.5;
            box.lo[j] = across ? -R : near[j];
            box.hi[j] = across ? R : far[j];
          }
          return (
            m[0] * (p[0] - level[i]) + m[1] * (p[1] - level[i + 1]) + m[2] * (p[2] - level[i + 2]) >
            0.02
          );
        });
        if (tris === 0) {
          return;
        }
        // Too many small faces under it: a smaller patch.
        if (tris > 0) {
          const k = SOOT_K * alone(big, p, R * 0.6);
          if (k) {
            keep(big, box, tris, R, SHAPE.SOOT + style, k);
          }
          return;
        }
      }
    },
    sent(send) {
      for (const { at, size, dirty } of pools) {
        for (let i = 0; i < dirty.length; i++) {
          if (dirty[i]) {
            dirty[i] = 0;
            send(at + i * size, size);
          }
        }
      }
    },
  };
};
