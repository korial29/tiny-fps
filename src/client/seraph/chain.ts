// Seraphfall's chains (docs/SERAPH.md): the plates of iron a runner walks under the wing (the
// stair's links, the anchor, the deck), the links that hang them from the body, and the seven
// chains that rise out of sight toward Heaven. A link nobody touches is a tube bent into a stadium.
import { cross } from '../brick';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { IRON, RUST } from './constants';
import { LAYOUT } from '../../shared/seraph/level';
import { along, ball, blend, noise, rnd, tone, tube } from './mesh';
import { bead, slab } from './slab';

const iron = (p: Vec3, k = 1) => tone(blend(IRON, RUST, 0.55 * noise(p, 0.6) ** 2), k);
/** What Hell's glow under the chains warms: the underside of a bar. */
const EMBER = [0.78, 0.33, 0.13];
/** Worn bright where one link turns in the next. */
const WORN = [0.5, 0.47, 0.45];

/**
 * How far a runner's eye can come to `c`, metres: to the nearest box of the layout, up to 1.8 m over
 * its top, and over a floor's top only (no eye is under a floor). A link's steps are graded by it
 * (`sharp`), the same for red's and its mirror.
 */
const reach = (c: Vec3) => {
  let best = Infinity;
  for (const { min: lo, max: hi } of LAYOUT) {
    const dx = Math.max(lo[0] - c[0], 0, c[0] - hi[0]);
    const foot = hi[1] - lo[1] <= 2.5 ? hi[1] + 0.5 : lo[1];
    const dy = Math.max(foot - c[1], 0, c[1] - hi[1] - 1.8);
    const dz = Math.max(lo[2] - c[2], 0, c[2] - hi[2]);
    best = Math.min(best, dx * dx + dy * dy + dz * dz);
  }
  return Math.sqrt(best);
};

/** Pixels a radian spans 800 px wide, the harness's and a small window's. */
const PX = 510;

/**
 * The steps round each end of a link (`wide` across) and round its bar (`r` thick) at `c`, by how big
 * they can look from the nearest a runner comes: an end's chords stay within about 4 px of its
 * round; the bar, under smooth normals, needs fewer. No more than `cap`.
 */
export const sharp = (c: Vec3, wide: number, r: number, cap = [7, 7]): number[] => {
  const d = Math.max(reach(c), 3);
  const end = (wide / 2 / d) * PX;
  const bar = (r / d) * PX;
  // A great link (3 m wide or more) within 40 m of a runner shows the corners of its ends against
  // the sky: one step more there.
  const big = wide >= 3 && d < 40 ? 1 : 0;
  return [
    Math.min(cap[0], Math.max(4, Math.ceil(Math.sqrt(0.31 * end))) + big),
    Math.min(cap[1], bar > 30 ? 7 : bar > 12 ? 6 : bar > 8 ? 5 : 4),
  ];
};

/**
 * A forged link round `c`: `long` along `d`, `wide` along `w`, its bar `r` thick and a little
 * uneven, swelling at the weld halfway down one side; `k` steps round each end, `sides` round the
 * bar. Darker on its inner side, worn bright where the next link turns in it, warm underneath
 * where Hell's glow catches it.
 */
export const link = (
  o: number[],
  c: Vec3,
  d: Vec3,
  w: Vec3,
  [long, wide, r]: number[],
  k: number,
  sides: number,
  shade = 1,
  seed = 0,
) => {
  const path: Vec3[] = [];
  /** At each point of the path: the way in to the link's eye, the bar's radius, how near the middle of an end. */
  const inward: Vec3[] = [];
  const rad: number[] = [];
  const tip: number[] = [];
  const half = (long - wide) / 2;
  const at = (s: number, a: number, swell: number) => {
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    path.push(along(along(c, d, s * (half + (wide / 2) * ca)), w, s * (wide / 2) * sa));
    inward.push(along(along([0, 0, 0], d, -s * ca), w, -s * sa));
    rad.push(r * swell * (0.95 + 0.1 * rnd(seed * 31 + path.length, 3)));
    tip.push(ca ** 6);
  };
  for (const s of [1, -1]) {
    for (let i = 0; i <= k; i++) {
      at(s, (i / k - 0.5) * Math.PI, 1);
    }
    // The weld, halfway down the side the first end ends on: its own point, the bar thicker there.
    if (s > 0 && k > 6) {
      const [m, e] = [path[path.length - 1], along(c, w, wide / 2)];
      path.push([
        (m[0] + e[0]) / 2 - d[0] * half,
        (m[1] + e[1]) / 2 - d[1] * half,
        (m[2] + e[2]) / 2 - d[2] * half,
      ]);
      inward.push(along([0, 0, 0], w, -1));
      rad.push(r * 1.12);
      tip.push(0);
    }
  }
  tube(
    o,
    path,
    i => [rad[i]],
    sides,
    (q, i) => {
      const p = path[i];
      const [x, y, z] = [(q[0] - p[0]) / rad[i], (q[1] - p[1]) / rad[i], (q[2] - p[2]) / rad[i]];
      const inner = Math.max(0, x * inward[i][0] + y * inward[i][1] + z * inward[i][2]);
      const col = blend(
        tone(iron(q, shade), 1 - 0.42 * inner),
        tone(WORN, shade),
        0.6 * tip[i] * inner ** 2,
      );
      return blend(col, EMBER, 0.4 * Math.max(0, -y) ** 2 * (1 - 0.5 * inner));
    },
    cross(d, w),
    true,
  );
};

/** A chain from `a` to `b`: links of `size` (long, wide, thick), each turned a quarter from the last, as fine as the nearest runner needs (`sharp`), the first turned by `turn` quarters, no finer than `cap`; `thin(i, n)` is how much of its bar's thickness the `i`th of `n` keeps (a chain that fades out of sight). */
export const chain = (
  o: number[],
  a: Vec3,
  b: Vec3,
  size: number[],
  thin: (i: number, n: number) => number = () => 1,
  shade = 1,
  turn = 0,
  cap?: number[],
) => {
  const way: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(...way);
  const d = unit(way);
  const u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(d, u);
  const pitch = size[0] - 2.4 * size[2];
  const n = Math.max(1, Math.round(len / pitch));
  for (let i = 0; i < n; i++) {
    // A link thinner than a third of its bar is lost in the haze: not drawn.
    if (thin(i, n) < 0.34) {
      continue;
    }
    const bar = [size[0], size[1], size[2] * thin(i, n)];
    const c = along(a, d, ((i + 0.5) * len) / n);
    const [k, sides] = sharp(c, size[1], bar[2], cap);
    link(o, c, d, (i + turn) % 2 ? u : v, bar, k, sides, shade, i + a[0] + a[2]);
  }
};

/** Metres between the deck's studs along its long rims. */
const STUD = 2;

/**
 * A plate of iron a runner walks: the stair's links, the anchor, the deck. A walkway (flat and
 * longer than a link) is forged plates, dark seams between them; the deck has a stud at each seam
 * and halfway, along its two long rims, under SKIN.
 */
export const plate = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const size = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
  const walk = size[1] <= 2 && Math.max(size[0], size[2]) > 5;
  slab(o, p, {
    rgb: IRON,
    edge: RUST,
    under: tone(IRON, 0.6),
    keel: 0.5,
    mottle: 0.5,
    grain: 0.9,
    ...(walk ? { seam: 4 } : {}),
  });
  if (!walk || size[2] < 15) {
    return;
  }
  // The deck, long along z: studs 0.35 m in from its long rims, domes 6 cm high.
  for (let z = lo[2] + STUD; z < hi[2] - 0.5; z += STUD) {
    for (const x of [lo[0] + 0.35, hi[0] - 0.35]) {
      ball(
        o,
        [x, hi[1] - 0.04, z],
        [0.12, 0.07, 0.12],
        2,
        q => iron(q, 1.25),
        undefined,
        -1,
        [0, 1],
      );
    }
  }
};

/** The link under the step from one of the stair's plates (`p`, the higher) to the next, drawn only: it threads under both. */
export const under = (o: number[], p: Piece, down: number) => {
  const x = (p.min[0] + p.max[0]) / 2;
  const z = down > 0 ? p.max[2] : p.min[2];
  const d = unit([0, -2, down * 3]);
  const c: Vec3 = [x, p.max[1] - 2.6, z];
  // Its ends are under the plates: what shows is its sides.
  const [k, sides] = sharp(c, 1.5, 0.23, [5, 5]);
  link(o, c, d, [1, 0, 0], [4.4, 1.5, 0.23], k, sides, 1, z);
};

/** A rounded rectangle on the top of `p`, `d` in from its rim, its corners `k` steps round. */
const loop = (p: Piece, d: number, k: number): Vec3[] => {
  const { min: lo, max: hi } = p;
  const [cx, cz] = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2];
  const [ax, az] = [(hi[0] - lo[0]) / 2 - d, (hi[2] - lo[2]) / 2 - d];
  const rc = Math.min(ax, az) * 0.65;
  const out: Vec3[] = [];
  for (const [sx, sz, a0] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ]) {
    for (let i = 0; i <= k; i++) {
      const a = ((a0 + i / k) * Math.PI) / 2;
      out.push([
        cx + sx * (ax - rc) + rc * Math.cos(a),
        hi[1],
        cz + sz * (az - rc) + rc * Math.sin(a),
      ]);
    }
  }
  return out;
};

/**
 * The link one of the stair's plates was beaten from, on its top and under SKIN: the bar a round
 * ridge 13 cm high just in from the rim, and a groove round the flattened eye inside it.
 */
export const collar = (o: number[], p: Piece) => {
  const top = p.max[1];
  bead(o, loop(p, 0.42, 3), true, top, [0.7, 0.008, 0.13], (q, j) => iron(q, j ? 1.4 : 0.95));
  bead(o, loop(p, 0.95, 2), true, top, [0.2, 0.004, -0.03], (q, j) =>
    j ? tone(IRON, 0.5) : iron(q, 0.95),
  );
};

/** One of the seven: from `a` straight toward `to`, up to the height `high`, great links that get coarser with the distance and thin to nothing at the top; a shackle at its foot. */
export const heaven = (o: number[], a: Vec3, to: Vec3, high: number) => {
  const d = unit([to[0] - a[0], to[1] - a[1], to[2] - a[2]]);
  ball(o, a, [1.3, 1.3, 1.3], 5, q => iron(q, 1.2));
  chain(
    o,
    a,
    along(a, d, (high - a[1]) / d[1]),
    [7.6, 4.2, 0.6],
    (i, n) => Math.min(1, (n - i) / 6),
    1.5,
  );
};
