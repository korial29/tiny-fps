// A runner's skin and armour posed by the vertex shader (docs/PERFORMANCE.md, step 3): their data
// goes to the GPU once (store.ts's `data`), and a frame sends only the joints, the palette and the
// face's weights. The same sums as skin() and armor(), which stay the CPU's way (the tests, the own
// body, a runner coming apart).
import { CHANNELS, TRAITS } from '../face/features';
import { CORNER, TRI } from '../armor/types';
import { preparing, wornOf } from '../armor/wear';
import { COVER } from '../armor/regions/types';
import { COLOURS } from '../skin/head';
import { duals, mouthed, skin } from '../skin/pose';
import { JOINT as J, rest, solve } from '../rig';
import { STRIDE } from '../mesh';
import { Verts } from '../verts';
import { LIMB } from '../../shared/types';
import type { Skin } from '../skin/lofts';
import { ORIGIN, ID, texelling, texels } from './store';
import type { Flesh, Pieces } from './store';
import type { Quat } from '../rig';
import type { Vec3 } from '../mesh';
import { kit } from '../classes/kit';
import { whole as run } from '../shape/slices';
import type { Slices } from '../shape/slices';
import { aside } from './late/asked';

/** Texels a skin vertex takes (then its face's records, two each), a corner, an armour vertex. */
export const [VERT, CORN, PLATE] = [4, 1, 7];
/** Vertices, corners and armour triangles written between two pauses: a millisecond or two each. */
const [PACKED, CORNERS, PLATES] = [2500, 12000, 1000];

/** Where a skin's corners are in `data`, and its vertices: plain, and hooded by the traits of a face (a ninja's). */
const corners = new WeakMap<Skin, number>();
/**
 * Plain, by the skin's rest vertices: the two halves cut() makes of a body share them, and their
 * joints and weights, so the stump and the limb thrown off pack them once. Hooded, by the skin.
 */
const skins = new WeakMap<object, Map<string, number>>();

/**
 * The vertices of the skin `s` in `data`: at rest at `v` (place and normal, six numbers each). A
 * vertex: its place and its weight, its normal and its shade, its two joints and where its face's
 * records start and how many (each: a channel's shift of its place and of its normal), and the hood's
 * bare share over it (-1: no hood) and whether it is on the head or the neck. `keep` says which of
 * its face's channels it takes.
 */
function* pack(
  s: Skin,
  v: ArrayLike<number>,
  keep: (k: number, ch: number) => boolean,
  bare?: Float64Array,
): Slices<number> {
  const n = s.w.length;
  const recs: number[][] = Array.from({ length: n }, () => []);
  s.m.forEach(({ i }, ch) => i.forEach((k, r) => keep(k, ch) && recs[k].push(ch, r)));
  const out = new Float32Array(n * VERT * 4 + recs.reduce((a, r) => a + r.length * 4, 0));
  let w = n * VERT * 4;
  yield;
  for (let k = 0; k < n; k++) {
    if (k % PACKED == PACKED - 1) {
      yield;
    }
    const [o, q, a, b] = [k * VERT * 4, k * 6, s.j[k * 2], s.j[k * 2 + 1]];
    out.set([v[q], v[q + 1], v[q + 2], s.w[k], v[q + 3], v[q + 4], v[q + 5], s.o[k]], o);
    out.set(
      [
        a,
        b,
        w / 4,
        recs[k].length / 2,
        bare?.[k] ?? -1,
        +[a, b].some(j => j == J.HEAD || j == J.NECK),
      ],
      o + 8,
    );
    for (let e = 0; e < recs[k].length; e += 2) {
      const [ch, r] = [recs[k][e], recs[k][e + 1] * 6];
      const d = s.m[ch].d;
      out.set([d[r], d[r + 1], d[r + 2], ch, d[r + 3], d[r + 4], d[r + 5], 0], w);
      w += 8;
    }
  }
  return yield* texelling(out);
}

/** Where the corners of the skin `s` are in `data`, made once: its vertex, its colour, the colour it fades to and how far. */
const cornersOf = (s: Skin) =>
  corners.get(s) ?? (aside(() => cornering(s)) ? 0 : run(cornering(s)));
/** cornersOf(), in slices. */
function* cornering(s: Skin): Slices<number> {
  let cs = corners.get(s);
  if (cs === undefined) {
    const c = new Float32Array(s.t.length * 4);
    for (let h = 0; h < s.t.length; h++) {
      if (h % CORNERS == CORNERS - 1) {
        yield;
      }
      c.set([s.t[h], s.c[h], s.c2[h], s.cm[h]], h * 4);
    }
    corners.set(s, (cs = corners.get(s) ?? texels(c)));
  }
  return cs;
}

/** The hood's work at rest on a skin, by build and face traits (hoodOf()). */
const hoods = new WeakMap<Skin, Map<string, Hood>>();
/** The hood at rest: each vertex's bare share (-1: none), where it is pressed in (NaN: not), and the rest places it was worked out on. */
type Hood = [bare: Float64Array, press: Float64Array, rested: Float32Array];

/**
 * The ninja's hood (build `build`, face `face`) on the skin `s`, made once: dress() at rest on the
 * skin his face's traits have shaped, none of its expressions. The shader's hood (skinOf()) and the
 * CPU's (soldier/draw.ts) both take its bare shares, so an expression that moves the skin (the brow
 * down over the eyes' opening) moves the hood's edge with it on both, and they draw the same.
 */
export const hoodOf = (s: Skin, build: number, face: ArrayLike<number>): Hood =>
  run(hooding(s, build, face));
/** hoodOf(), in slices. */
function* hooding(s: Skin, build: number, face: ArrayLike<number>): Slices<Hood> {
  const traits = Array.from(face).slice(TRAITS, CHANNELS);
  const key = `${build} ${traits}`;
  const book = hoods.get(s) ?? new Map<string, Hood>();
  hoods.set(s, book);
  let h = book.get(key);
  if (h === undefined) {
    const n = s.w.length;
    const shaped = new Float32Array(CHANNELS);
    shaped.set(traits, TRAITS);
    const at = solve(rest([0, 0, 0], 0, build));
    // Into a Verts, as in a frame: a plain array through skin() would slow it for good (V8).
    const v = new Verts();
    skin(
      v,
      s,
      at,
      Array.from({ length: COLOURS }, () => [1, 1, 1]),
      shaped,
    );
    yield;
    kit.ninja.dress(v, 0, s, at.pos[J.HEAD], at.rot[J.HEAD], build);
    const [bare, press] = kit.ninja.dressedOf(n);
    yield;
    const rested = Float32Array.from(s.v);
    for (let t = s.t.length - 1; t >= 0; t--) {
      rested.set(v.a.subarray(t * STRIDE, t * STRIDE + 6), s.t[t] * 6);
    }
    book.set(key, (h = [bare, press, rested]));
  }
  return h;
}

/**
 * Where the skin `s` is in `data`, made once: its vertices and its corners (cornersOf()). With `hood`, the ninja's (build and face): hoodOf()'s
 * hood at rest, its pressed places taken as the rest's, and only the face's expressions left for
 * the shader, none under the guard (hidden there, and the jaw would push the face through it).
 */
export const skinOf = (s: Skin, hood?: [number, ArrayLike<number>]): [number, number] => {
  if (s.part) {
    const [v, c] = skinOf(s.part.s, hood);
    return [v, c + s.part.at];
  }
  const [cs, vs] = [corners.get(s), skins.get(hood ? s : s.v)?.get(hoodKey(hood))];
  if (cs !== undefined && vs !== undefined) {
    return [vs, cs];
  }
  return aside(() => skinning(s, hood)) ? [0, 0] : run(skinning(s, hood));
};
/** The key of a skin's vertices by the hood on them: none, a build's and a face's traits. */
const hoodKey = (hood?: [number, ArrayLike<number>]) =>
  hood ? `${hood[0]} ${Array.from(hood[1]).slice(TRAITS, CHANNELS)}` : '';
/** skinOf(), in slices. */
export function* skinning(s: Skin, hood?: [number, ArrayLike<number>]): Slices<[number, number]> {
  const cs = yield* cornering(s);
  yield;
  const key = hoodKey(hood);
  // dress() reads the triangles, which differ between the halves.
  const by = hood ? s : s.v;
  const book = skins.get(by) ?? new Map<string, number>();
  skins.set(by, book);
  let vs = book.get(key);
  if (vs === undefined) {
    if (hood) {
      const [bare, press, rested] = yield* hooding(s, hood[0], hood[1]);
      yield;
      vs = yield* pack(s, rested, (k, ch) => ch < TRAITS && press[k * 3] !== press[k * 3], bare);
    } else {
      vs = yield* pack(s, s.v, () => true);
    }
    book.set(key, vs);
  }
  return [vs, cs];
}

/** An armour: where it is in `data`, its vertices, and how many come before each LIMB's. */
type Worn = [at: number, count: number, limbs: number[]];
/** The armours made, by skin, fineness and wearer. */
const worn = new WeakMap<Skin, Map<string, Worn>>();

/**
 * The armour armor() cuts out of the skin `s`, made once into `data`, its vertices of PLATE texels:
 * [its skin triangle, its corner in its triangle, the triangle's kind, its layer], each corner's
 * [weights, distance off the skin], its own swell slope and whether it is a scratch, its normal at
 * rest, its colour. Each vertex carries its triangle's corners: a wall's normal is the triangle's.
 * Limb by limb, so a part of a body draws runs of the whole one's (runsOf()).
 */
export const armourOf = (...of: Wearer): Worn => {
  const at = worn.get(of[0])?.get(wornKey(of));
  return at ?? (aside(() => armouring(...of)) ? NO_ARMOUR : run(armouring(...of)));
};
/** A skin, whether close up, and its wearer: a ninja, an astronaut, without plates, and the pieces worn (COVER, armor()'s). */
type Wearer = [
  s: Skin,
  fine: boolean,
  ninja: boolean,
  astro: boolean,
  bare: boolean,
  cover?: number,
];
const wornKey = ([, fine, ninja, astro, bare, cover = COVER.ALL]: Wearer) =>
  `${+fine} ${+ninja} ${+astro} ${+bare} ${cover}`;
/** What a drawing gets for an armour put aside (late/asked.ts). */
const NO_ARMOUR: Worn = [0, 0, []];
/** armourOf(), in slices. */
export function* armouring(...of: Wearer): Slices<Worn> {
  const [s, fine, ninja, astro, bare, cover = COVER.ALL] = of;
  const key = wornKey(of);
  const book = worn.get(s) ?? new Map<string, Worn>();
  worn.set(s, book);
  let at = book.get(key);
  if (!at) {
    while (preparing(s, fine)) {
      yield;
    }
    const [{ c, t }, list] = wornOf(s, fine, ninja, astro, bare, cover);
    const limbs = Array.from(
      { length: LIMB.LEG_R + 2 },
      (_, k) => 3 * list.filter(i => s.l![c[(i / TRI) * 3 * CORNER]] < k).length,
    );
    const v = new Float32Array(list.length * 3 * PLATE * 4);
    for (const [n, i] of list.entries()) {
      if (n % PLATES == 0) {
        yield;
      }
      const ci = (i / TRI) * 3 * CORNER;
      for (let j = 0; j < 3; j++) {
        const o = (n * 3 + j) * PLATE * 4;
        const cj = ci + j * CORNER;
        v.set([c[ci], j, t[i + 4], t[i + 3]], o);
        for (let e = 0; e < 3; e++) {
          v.set(c.slice(ci + e * CORNER + 1, ci + e * CORNER + 5), o + 4 + e * 4);
        }
        v.set([c[cj + 5], c[cj + 6], c[cj + 7], +(t[i + 5] < 0)], o + 16);
        v.set([c[cj + 8], c[cj + 9], c[cj + 10], 0], o + 20);
        v.set([t[i], t[i + 1], t[i + 2], 0], o + 24);
      }
    }
    at = book.get(key) ?? [yield* texelling(v), list.length * 3, limbs];
    book.set(key, at);
  }
  return at;
}

/** The limbs a part of a body has, kept by part. */
const kept = new WeakMap<Skin, Set<number>>();

/**
 * The runs of vertices the skin `s` wears of the armour of the whole body, each [its place in
 * `data`, its vertices]: all of it, or a part of a body (Skin.of) those of the limbs it has.
 */
const runsOf = (s: Skin, [at, count, limbs]: Worn): [number, number][] => {
  if (!s.of) {
    return [[at, count]];
  }
  let has = kept.get(s);
  if (!has) {
    kept.set(s, (has = new Set(s.l)));
  }
  const runs: [number, number][] = [];
  let end = -1;
  for (let k = 0; k + 1 < limbs.length; k++) {
    const n = limbs[k + 1] - limbs[k];
    if (!n || !has.has(k)) {
      continue;
    }
    if (end == limbs[k]) {
      runs[runs.length - 1][1] += n;
    } else {
      runs.push([at + limbs[k] * PLATE, n]);
    }
    end = limbs[k + 1];
  }
  return runs;
};

/** The armour's wearer: a ninja, an astronaut, without plates, and the pieces worn (Wearer). */
type Dressed = [ninja: boolean, astro: boolean, bare: boolean, cover: number];
/**
 * Where the skin `s` (hooded or not) and its armour are in `data`, each with its vertices, if both
 * are made already: asked for in a frame, which builds nothing for a shadow.
 */
const readyOf = (s: Skin, hood: [number, ArrayLike<number>] | undefined, of?: Dressed) => {
  const whole = s.of?.s ?? s;
  const vs = skins.get(hood ? s : s.v)?.get(hoodKey(hood));
  const [cs, cw] = [corners.get(s), corners.get(whole)];
  const a = of && worn.get(whole)?.get(wornKey([whole, false, ...of]));
  if (vs === undefined || cs === undefined || cw === undefined || (of && !a)) {
    return;
  }
  const runs = a ? runsOf(s, a) : [];
  return {
    skin: [[vs, cs, cs], s.t.length] as const,
    // One run, as an intact body's armour has; else the armour close up draws as it is.
    armour: runs.length == 1 ? ([[vs, runs[0][0], cw], runs[0][1]] as const) : undefined,
  };
};

/**
 * Draws the skin `s` in the pose `pose` and, with `armour`, the armour cut out of it, posed by the
 * shader: into `list`, as skin(), dress() (`hood`: the ninja's build) and armor() would into the
 * frame's vertices.
 */
export const flesh = (
  list: Pieces,
  s: Skin,
  pose: { pos: Vec3[]; rot: Quat[] },
  colors: number[][],
  face: ArrayLike<number> | undefined,
  armour?: {
    fine: boolean;
    plate?: number[];
    accent: number[];
    ninja?: boolean;
    bare?: boolean;
    /** The astronaut's details: without `plate`, his white armour, unless told. */
    astro?: boolean;
    /** Of the ninja's, his breastplate in `plate`. */
    breast?: boolean;
    /** The pieces worn (COVER, armor()'s): all when absent. */
    cover?: number;
  },
  hood?: number,
  /** The runner's id: his skin's marks. */
  seed = 0,
  /** The xeno's: its chitin. */
  chitin = false,
  /** The ninja's: his suit is woven cloth. */
  woven = false,
  /** The same skin a level under, for the sun's near shadow map (Flesh.low), if it is made. */
  under?: Skin,
) => {
  const hooded: [number, ArrayLike<number>] | undefined =
    hood !== undefined && face ? [hood, face] : undefined;
  const [vs, cs] = skinOf(s, hooded);
  const d = Float32Array.from(duals(s, pose));
  const pal = Float32Array.from(mouthed(colors, face).flat());
  const w = new Float32Array(Math.ceil(CHANNELS / 4) * 4);
  w.set(face && s.m.length ? Array.from(face).slice(0, CHANNELS) : []);
  const { plate, ninja = false, bare = false, astro = !plate && !ninja } = armour ?? {};
  const low =
    under && readyOf(under, hooded, armour && [ninja, astro, bare, armour.cover ?? COVER.ALL]);
  const go = (
    kind: number,
    at: number,
    count: number,
    a?: typeof armour,
    corner = cs,
    lower?: Flesh['low'],
  ) =>
    list.push({
      m: { first: 0, count },
      q: ID,
      t: ORIGIN,
      k: 1,
      f: {
        kind,
        at: [vs, at, corner],
        low: lower,
        d,
        pal,
        face: w,
        plate: a?.plate,
        accent: a?.accent,
        seed,
        chitin,
        woven: woven && kind == 1,
        quilt: !!a?.ninja,
        breast: a?.breast,
      },
    });
  go(1, cs, s.t.length, undefined, cs, low?.skin);
  if (armour) {
    const { fine, cover } = armour;
    // A part of a body wears runs of the whole one's, already there, by the whole one's corners (the
    // two number their vertices alike). Made anew, it stalled the frame of the cut by half a second.
    const whole = s.of?.s ?? s;
    const corner = cornersOf(whole);
    const runs = runsOf(s, armourOf(whole, fine, ninja, astro, bare, cover));
    for (const [at, n] of runs) {
      go(2, at, n, armour, corner, runs.length == 1 ? low?.armour : undefined);
    }
  }
};
