// The uniform's pieces (data.ts) cut to a level of detail and sewn on a skin: grids of vertices on
// the skin's joints, appended to its mesh, so the shader poses them with it in the same draw.
import { cross, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { ARM, LEG, TRUNK } from '../skin/lofts';
import type { Loft, Skin } from '../skin/lofts';
import { LIMB } from '../../shared/types';
import { KIND } from '../face/features';
import { span } from '../shape/ease';
import { along, reader } from './cloth';
import type { Spot } from './cloth';
import { COLLAR, PIECES } from './data';
import type { Dye, Piece } from './data';
import type { Slices } from '../shape/slices';

/** What the pieces add to a skin's mesh, and where each one's vertices are: [name, first, end]. */
export interface Sewn {
  spots: Spot[];
  /** Per spot, the skin's own point it is laid on. */
  under: Vec3[];
  t: number[];
  c: Dye[];
  l: number[];
  names: [string, number, number][];
}

const RAD = Math.PI / 180;
/** Triangles bared() sorts between two pauses. */
const SLICE = 3000;
/** The light a rim gets: the shadow at a piece's foot. */
const RIM_SHADE = 0.72;
/** How deep under the skin a rim ends, metres. */
const TUCK = -0.0015;

/** The least height of a row by tier, metres; half over the shoulders, whose slope turns fast. */
const LEAST = [0.06, 0.026, 0.012];

/** The cuts of [a, b] at the `marks` inside it, none closer to another than `least`. */
const cuts = (a: number, b: number, marks: number[], least: number) => {
  const list = [a];
  for (const m of [...marks].sort((x, y) => x - y)) {
    if (m - list[list.length - 1] > least && b - m > least) {
      list.push(m);
    }
  }
  return [...list, b];
};

/** `list` with its gaps cut to `most` or less. */
const split = (list: number[], most: number) =>
  list.flatMap((v, i) => {
    const gap = (list[i + 1] ?? v) - v;
    const n = Math.max(1, Math.ceil(gap / most - 1e-6));
    return Array.from({ length: i + 1 < list.length ? n : 1 }, (_, k) => v + (gap * k) / n);
  });

/** Appends the grid `at` (rows of spots, `closed` all round) facing its spots' normals; `dye` colours a cell. */
const grid = (
  out: Sewn,
  at: Spot[][],
  closed: boolean,
  limb: number,
  dye: (row: number, col: number) => Dye,
) => {
  const from = out.spots.length;
  const n = at[0].length;
  for (const row of at) {
    out.spots.push(...row);
  }
  const N = at.flat().map((): Vec3 => [0, 0, 0]);
  const flat = at.flat();
  for (let r = 0; r + 1 < at.length; r++) {
    for (let k = 0; k < (closed ? n : n - 1); k++) {
      const [a, b] = [r * n + k, r * n + ((k + 1) % n)];
      const quad = [a, b, b + n, a + n];
      for (const tri of [
        [quad[0], quad[1], quad[2]],
        [quad[0], quad[2], quad[3]],
      ]) {
        const [p, q, s] = tri.map(i => flat[i].p);
        const f = cross(sub(q, p), sub(s, p));
        const out3 = tri.reduce((m, i) => m + dot(f, flat[i].n), 0);
        const g = out3 < 0 ? [tri[0], tri[2], tri[1]] : tri;
        out.t.push(...g.map(i => from + i));
        const c = dye(r, k);
        out.c.push(c, c, c);
        out.l.push(limb);
        for (const i of tri) {
          for (let e = 0; e < 3; e++) {
            N[i][e] += out3 < 0 ? -f[e] : f[e];
          }
        }
      }
    }
  }
  flat.forEach((s, i) => {
    if (dot(N[i], N[i]) > 0) {
      s.n = unit(N[i]);
    }
  });
};

/** The heights of the loft's own rings at a tier: a piece bends where the skin under it does. */
const rows = (on: Loft, tier: number) =>
  (tier ? on.rings : on.far.map(i => on.rings[i])).map(r => r[0]);

/**
 * The folds of the cloth at height `y` and `q` round: slanting ridges, deeper one side than the
 * other, 0 to 1; each limb its own (`seed`).
 */
const crease = (y: number, q: number, tall: number, seed: number) => {
  const slant = 1.5 * Math.sin(q + seed) + 0.6 * Math.sin(2 * q + 2.1 * seed);
  const wave = 0.5 + 0.5 * Math.sin((2 * Math.PI * y) / tall + slant + seed);
  const deep = 0.65 + 0.35 * Math.sin(q * 1 - 0.8 + seed);
  return wave ** 1.4 * deep;
};

/** How high the step between two bands of a wound cloth is (Piece.wound), metres. */
const STEP = 0.004;
/** The rows of a cloth wound in bands `tall` high between `a` and `b`: under each band's edge, then on it. */
const wraps = (a: number, b: number, tall: number) => {
  const list = [a];
  for (let e = a + tall; e < b - tall / 3; e += tall) {
    list.push(e - STEP, e);
  }
  return [...list, b];
};

/** Rows of a piece read off the skin between two pauses: a millisecond or two close. */
const ROWS = 3;

/** Sews the piece `P` on the side `side`, its angles taken the other way with `flip`. */
function* sewn(
  out: Sewn,
  read: ReturnType<typeof reader>,
  P: Piece,
  side: number,
  tier: number,
): Slices<void> {
  const { on, y, a, lift, shape, round = 0, point = 0, folds, level, wound } = P;
  const n = on.n[tier];
  const step = 360 / n;
  const mid = (y[0] + y[1]) / 2;
  const ring = on.rings.reduce((m, r) => (Math.abs(r[0] - mid) < Math.abs(m[0] - mid) ? r : m));
  // The rim's width: a sixth of the piece at most, in metres down it and in degrees round it.
  const hem = Math.min(P.hem ?? 0.006, (y[1] - y[0]) / 4);
  const turn = hem / (ring[3] + ring[4]) / 0.5 / RAD;
  const inner = [y[0] + hem, y[1] - hem];
  const most = P.row ? P.row * (tier > 1 ? 0.5 : 1.7) : 1;
  const tall = wound && wound[1] * (tier > 1 ? 1 : 2);
  const ys = split(
    tall
      ? wraps(inner[0], inner[1], tall)
      : cuts(
          inner[0],
          inner[1],
          [...rows(on, tier), ...(shape ?? []).map(([k]) => y[0] + k * (y[1] - y[0]))],
          Math.min(LEAST[tier] * (P.others && P.whole ? 0.5 : 1), (y[1] - y[0]) / 4),
        ),
    tier && !tall ? most : 1,
  );
  const vs = [y[0], ...ys, y[1]];
  const marks = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n / 2) * step);
  const qs = a
    ? [a[0], ...cuts(a[0] + turn, a[1] - turn, marks, step * 0.3), a[1]]
    : Array.from({ length: n }, (_, i) => i * step);
  const limb = on === TRUNK ? LIMB.NONE : (on === LEG ? LIMB.LEG_L : LIMB.ARM_L) + +(side > 0);
  const [q0, half] = a ? [(a[0] + a[1]) / 2, (a[1] - a[0]) / 2] : [0, 180];
  const from = out.spots.length;
  const at: Spot[][] = [];
  for (const [r, level0] of vs.entries()) {
    if (r % ROWS == ROWS - 1) {
      yield;
    }
    const row = qs.map((deg, k) => {
      const rim = r == 0 || r == vs.length - 1 || (!!a && (k == 0 || k == qs.length - 1));
      const h = (level0 - y[0]) / (y[1] - y[0]);
      // The corners rounded: the ends narrower than the middle.
      const q = (q0 + (deg - q0) * (1 - round * Math.abs(2 * h - 1) ** 4)) * RAD;
      // Wound: its bands slant round.
      const v = level0 + (wound && r > 1 && r < vs.length - 2 ? wound[2] * Math.sin(side * q) : 0);
      const drop = point * (1 - Math.abs(deg - q0) / half) * (1 - h);
      const s = read(on, side, v - drop, q);
      out.under.push(s.p);
      let up = shape ? along(shape, h) : lift;
      if (folds) {
        up +=
          folds[0] * crease(v, side * q, folds[1], side + (on === ARM ? 2 : 0)) * span(h, 1, 0.8);
        s.o *= 0.86 + 0.14 * crease(v, side * q, folds[1], side + (on === ARM ? 2 : 0));
      }
      if (wound) {
        // Each band's edge stands over the top of the one under it, which is in its shade.
        const sunk = r > 1 && r % 2 == 0 && r < vs.length - 2;
        up += sunk ? 0 : wound[0];
        s.o *= sunk ? 0.6 : 1;
      }
      const d = level ? unit([s.n[0], 0, s.n[2]]) : s.n;
      const by = rim ? TUCK : up;
      s.p = s.p.map((x, e) => x + d[e] * by) as Vec3;
      s.o *= rim ? RIM_SHADE : 1;
      return s;
    });
    at.push(row);
  }
  yield;
  grid(out, at, !a, limb, (r, k) =>
    P.rim &&
    (r == 0 || (wound && r % 2 == 0) || r == vs.length - 2 || (a && (k == 0 || k == qs.length - 2)))
      ? P.rim
      : P.dye,
  );
  out.names.push([P.name, from, out.spots.length]);
}

/** Sews the stand-up collar: up its outer face, over its top and down inside, open at the throat. */
const collar = (out: Sewn, read: ReturnType<typeof reader>, tier: number) => {
  const { gap, foot, top, off, thick, n, dye, rim } = COLLAR;
  const from = out.spots.length;
  const cols = Array.from(
    { length: n[tier] + 1 },
    (_, k) => (gap + ((360 - 2 * gap) * k) / n[tier]) * RAD,
  );
  const skin: Vec3[][] = [];
  const at = cols.map(q => {
    const back = 0.5 - 0.5 * Math.cos(q);
    const high = top[0] + (top[1] - top[0]) * back;
    const low = read(TRUNK, 1, foot, q);
    const neck = read(TRUNK, 1, high, q, LIMB.HEAD);
    const away = unit([neck.n[0], 0, neck.n[2]]);
    const out1 = (s: Spot, p: Vec3, k: number, o: number): Spot => ({
      ...s,
      p: p.map((x, e) => x + away[e] * k) as Vec3,
      n: away,
      o: s.o * o,
    });
    const mid = low.p.map((x, e) => x * 0.35 + neck.p[e] * 0.65) as Vec3;
    mid[1] = (low.p[1] + neck.p[1]) / 2;
    skin.push([low.p, mid, neck.p, neck.p, neck.p]);
    return [
      out1(low, low.p, 0, RIM_SHADE),
      out1(low, mid, off + thick, 1),
      out1(neck, neck.p, off + thick, 1),
      out1(neck, neck.p, off, 0.8),
      { ...out1(neck, [neck.p[0], neck.p[1] - 0.02, neck.p[2]], off * 0.6, 0.45) },
    ];
  });
  const turned = at[0].map((_, r) => at.map(col => col[r]));
  // The inside faces the neck: its strips take their side from the outer face's by hand.
  const face = turned.slice(0, 4);
  for (const r of [0, 1, 2, 3, 3, 4]) {
    out.under.push(...skin.map(col => col[r]));
  }
  grid(out, face, false, LIMB.NONE, r => (r == 2 ? rim : dye));
  const inside = turned.slice(3).map(row => row.map(s => ({ ...s, n: s.n.map(v => -v) as Vec3 })));
  grid(out, inside, false, LIMB.NONE, () => rim);
  out.names.push(['collar', from, out.spots.length]);
};

/** In slices, every one of the `pieces` a skin at the level `lod` wears, laid on `s`; `collared`, the marine's collar too. */
export function* sew(s: Skin, lod: number, pieces = PIECES, collared = true): Slices<Sewn> {
  const tier = [0, 1, 1, 2][lod];
  const out: Sewn = { spots: [], under: [], t: [], c: [], l: [], names: [] };
  const read = reader(s);
  for (const P of pieces) {
    if ((P.from ?? 0) > tier || (lod == 2 && P.others)) {
      continue;
    }
    for (const side of P.on.m || P.pair ? [1, -1] : [1]) {
      yield;
      yield* sewn(out, read, P, side, tier);
    }
  }
  if (collared && lod != 2) {
    yield;
    collar(out, read, tier);
  }
  return out;
}

/**
 * In slices, the skin `s` less the triangles wholly under a piece that hides them (Piece.whole), a rim's width
 * inside it.
 */
export function* bared(s: Skin, lod: number, pieces = PIECES): Slices<Skin> {
  const tier = [0, 1, 1, 2][lod];
  const hiding = pieces.filter(P => P.whole && (P.from ?? 0) <= tier && !(lod == 2 && P.others));
  const at = s.u ?? s.v;
  const now: number[] = [];
  const keep: number[] = [];
  // The own eye's relaxed shoulders read their triangles: those stay.
  const relaxed = new Set(s.r?.t);
  for (const [i, l] of s.l!.entries()) {
    if (i % SLICE == SLICE - 1) {
      yield;
    }
    const ys = [0, 1, 2].map(e => at[s.t[i * 3 + e] * 6 + 1]);
    const under = hiding.some(
      ({ on, y }) =>
        (on === TRUNK
          ? l == LIMB.NONE
          : on === LEG
            ? l >= LIMB.LEG_L
            : l == LIMB.ARM_L || l == LIMB.ARM_R) &&
        !relaxed.has(i * 3) &&
        Math.min(...ys) > y[0] + 0.01 &&
        Math.max(...ys) < y[1] - 0.01,
    );
    now.push(under ? -1 : keep.length);
    if (!under) {
      keep.push(i);
    }
  }
  yield;
  const three = <T extends Float32Array | Uint8Array | Uint16Array>(a: T): T =>
    a.filter((_: number, h: number) => now[Math.floor(h / 3)] >= 0) as T;
  return {
    ...s,
    t: three(s.t),
    c: three(s.c),
    c2: three(s.c2),
    cm: three(s.cm),
    l: Uint8Array.from(keep, i => s.l![i]),
    // What the armour cut out of the whole body reads (the ninja's garb).
    of: s.of && { s: s.of.s, k: Int32Array.from(keep, i => s.of!.k[i]) },
    // The relaxed shoulders' triangles where they are now.
    r: s.r && { ...s.r, t: s.r.t.map(h => now[h / 3] * 3) },
  };
}

/** The skin `s` with `add` sewn on it: its own vertices first, untouched. */
export const joined = (s: Skin, add: Sewn): Skin => {
  const at = s.w.length;
  const more = <T extends Float32Array | Uint8Array | Uint16Array>(a: T, b: number[]): T => {
    const all = new (a.constructor as new (n: number) => T)(a.length + b.length);
    all.set(a);
    all.set(b, a.length);
    return all;
  };
  const { spots, t, c, l } = add;
  return {
    ...s,
    v: more(
      s.v,
      spots.flatMap(k => [...k.p, ...k.n]),
    ),
    j: more(
      s.j,
      spots.flatMap(k => [k.a, k.b]),
    ),
    w: more(
      s.w,
      spots.map(k => k.w),
    ),
    o: more(
      s.o,
      spots.map(k => k.o),
    ),
    g: more(
      s.g,
      spots.map(() => KIND.BODY),
    ),
    t: more(
      s.t,
      t.map(k => k + at),
    ),
    c: more(
      s.c,
      c.map(k => k[0]),
    ),
    c2: more(
      s.c2,
      c.map(k => k[1]),
    ),
    cm: more(
      s.cm,
      c.map(k => k[2]),
    ),
    l: more(s.l!, l),
    u: undefined,
    of: s.of && {
      s: s.of.s,
      k: Int32Array.from({ length: s.of.k.length + l.length }, (_, i) => s.of!.k[i] ?? -1),
    },
  };
};
