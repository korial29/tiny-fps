// Seraphfall's chains (docs/SERAPH.md): the plates of iron a runner walks under the wing (the
// stair's links, the anchor, the deck), the links that hang them from the body, and the seven
// chains that rise out of sight toward Heaven. A link nobody touches is a tube bent into a stadium.
import { cross } from '../brick';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { IRON, RUST } from './constants';
import { along, ball, blend, noise, tone, tube } from './mesh';
import { bead, slab } from './slab';

const iron = (p: Vec3, k = 1) => tone(blend(IRON, RUST, 0.55 * noise(p, 0.6) ** 2), k);

/**
 * A link round `c`: `long` along `d`, `wide` along `w`, its bar `r` thick; `k` steps round each
 * end, `sides` round the bar.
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
) => {
  const path: Vec3[] = [];
  const half = (long - wide) / 2;
  for (const s of [1, -1]) {
    for (let i = 0; i <= k; i++) {
      const a = (i / k - 0.5) * Math.PI;
      path.push(
        along(along(c, d, s * (half + (wide / 2) * Math.cos(a))), w, s * (wide / 2) * Math.sin(a)),
      );
    }
  }
  tube(
    o,
    path,
    () => [r],
    sides,
    q => iron(q, shade),
    cross(d, w),
    true,
  );
};

/** A chain from `a` to `b`: links of `size` (long, wide, thick), each turned a quarter from the last; `fine(i)` is the steps round a link's end and round its bar. */
export const chain = (
  o: number[],
  a: Vec3,
  b: Vec3,
  size: number[],
  fine: (i: number, n: number) => number[],
  shade = 1,
) => {
  const way: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(...way);
  const d = unit(way);
  const u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(d, u);
  const pitch = size[0] - 2.4 * size[2];
  const n = Math.max(1, Math.round(len / pitch));
  for (let i = 0; i < n; i++) {
    // `thin`: how much of its bar's thickness a link keeps (a chain that fades out of sight).
    const [k, sides, thin = 1] = fine(i, n);
    const bar = [size[0], size[1], size[2] * thin];
    link(o, along(a, d, ((i + 0.5) * len) / n), d, i % 2 ? u : v, bar, k, sides, shade);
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
  link(o, [x, p.max[1] - 2.6, z], d, [1, 0, 0], [4.4, 1.5, 0.24], 3, 5);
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
  bead(o, loop(p, 0.42, 5), true, top, [0.7, 0.008, 0.13], (q, j) => iron(q, j ? 1.4 : 0.95));
  bead(o, loop(p, 0.95, 5), true, top, [0.2, 0.004, -0.03], (q, j) =>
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
    (i, n) => (i < 3 ? [4, 7] : i < 8 ? [3, 5] : [3, 4, Math.min(1, (n - i) / 6)]),
    1.5,
  );
};
