import { GLOSS, STRIDE, WEAVE } from '../mesh';
import type { Skin } from '../skin/lofts';
import { room } from '../verts';
import type { Floats, Out } from '../verts';
import { CORNER, PACK, TRI, TURN } from './types';
import type { Recipe, Shared } from './types';
import { REGIONS } from './regions/table';
import { COVER } from './regions/types';
import { SCRATCHED } from './clip';
import { cooking } from './cooking';
import { kept, whole } from '../shape/slices';
import type { Slices } from '../shape/slices';
import { ASTRO, BREAST, MARINE, OWN } from './details';
import { ACCENT, DARK_PLATE, DARK_SCRATCH, LIGHT_PLATE, WALL_SHADE } from './data/plates';

/** Triangles partial() and shared() go through between two pauses: a millisecond or two. */
const [SLICE, CORNERS] = [4000, 500];

const recipes = [new WeakMap<Skin, Recipe>(), new WeakMap<Skin, Recipe>()];

/**
 * The triangles of the recipe's `t` (their first number's index) that a wearer has: armor()'s rules.
 * Limb by limb (`l`, Skin.l), so a part of a body wears runs of them (flesh.ts).
 */
const wearing = (
  { c, t, on }: Recipe,
  l: Skin['l'],
  ninja: boolean,
  astro: boolean,
  bare: boolean,
  cover: number,
) => {
  const keep: number[] = [];
  for (let i = 0; i < t.length; i += TRI) {
    // The ninja's own armour alone, without scratches, and none of it on another.
    // With `bare`, his clothes alone: a map with no armour. Of the rest, the pieces `cover` has
    // (COVER): a scratch goes with its plate.
    const piece = REGIONS[on?.[i / TRI] ?? t[i + 5]]?.cover;
    if (
      ninja != !!REGIONS[t[i + 5]]?.alone ||
      (t[i + 4] & ASTRO && !astro) ||
      (t[i + 4] & MARINE && (astro || ninja)) ||
      (bare && !REGIONS[t[i + 5]]?.bare) ||
      (piece !== undefined && !(piece & cover))
    ) {
      continue;
    }
    keep.push(i);
  }
  // Stable: a limb's scratches stay after its plates.
  const limb = (i: number) => l![c[(i / TRI) * 3 * CORNER]];
  return Int32Array.from(keep.sort((a, b) => limb(a) - limb(b)));
};

/**
 * The recipe of a part of a body (Skin.of), out of the whole body's `r`: what is cut out of the skin
 * triangles the part kept. Cooked anew, it stalled the frame a limb came off by up to half a second.
 */
function* partial(r: Recipe, { s, k }: NonNullable<Skin['of']>): Slices<Recipe> {
  const to = new Int32Array(s.t.length / 3).fill(-1);
  k.forEach((was, i) => was >= 0 && (to[was] = i));
  const out: Recipe = { c: [], t: [], on: [] };
  for (let i = 0, ci = 0; i < r.t.length; i += TRI, ci += 3 * CORNER) {
    if (i % (SLICE * TRI) == 0) {
      yield;
    }
    const now = to[r.c[ci]];
    if (now < 0) {
      continue;
    }
    for (let e = 0; e < TRI; e++) {
      out.t.push(r.t[i + e]);
    }
    out.on!.push(r.on?.[i / TRI] ?? r.t[i + 5]);
    for (let e = 0; e < 3 * CORNER; e++) {
      out.c.push(e % CORNER ? r.c[ci + e] : now);
    }
  }
  return out;
}
/** partial(), once the whole body's recipe is there. */
function* parting(of: NonNullable<Skin['of']>, fine: boolean): Slices<Recipe> {
  while (preparing(of.s, fine)) {
    yield;
  }
  return yield* partial(recipes[+fine].get(of.s)!, of);
}

/** The recipes under way (preparing()), by skin, not `fine` then `fine`. */
const cooks = [new WeakMap<Skin, Slices<Recipe>>(), new WeakMap<Skin, Slices<Recipe>>()];

/**
 * Takes the recipe of the armour on `s` a slice further (cooking()): true while there is more to
 * do. A step of the renderer's warm-up (render.ts warmSteps()), a task each.
 */
export const preparing = (s: Skin, fine: boolean): boolean => {
  if (recipes[+fine].has(s)) {
    return false;
  }
  let g = cooks[+fine].get(s);
  if (!g) {
    cooks[+fine].set(s, (g = s.of ? parting(s.of, fine) : cooking(s, fine)));
  }
  const n = g.next();
  if (n.done) {
    recipes[+fine].set(s, n.value);
    cooks[+fine].delete(s);
  }
  return !n.done;
};

/** The armour's recipe on the skin `s`, `fine` or not (armor()), made now if it is not yet (the rest of it, if preparing() began it): the close one takes a third of a second. */
export const prepare = (s: Skin, fine: boolean): Recipe => {
  while (preparing(s, fine)) {}
  return recipes[+fine].get(s)!;
};

/** The recipe on the skin `s` (`fine` or not) and the triangles of it a wearer has (armor()'s rules): its first numbers' indices. */
export const wornOf = (
  s: Skin,
  fine: boolean,
  ninja: boolean,
  astro: boolean,
  bare: boolean,
  /** The pieces worn (COVER): all but in a ranked room. */
  cover: number = COVER.ALL,
): [Recipe, Int32Array] => {
  const r = prepare(s, fine);
  return [
    r,
    ((r.k ??= [])[wearerOf(ninja, astro, bare, cover)] ??= wearing(
      r,
      s.l,
      ninja,
      astro,
      bare,
      cover,
    )),
  ];
};

/** The index of a wearer's lists (Recipe.k, Recipe.s): his kind's bits, then his pieces'. */
const wearerOf = (ninja: boolean, astro: boolean, bare: boolean, cover: number) =>
  +ninja | (+astro << 1) | (+bare << 2) | (cover << 3);

/** The triangles `list` of a recipe and their distinct corners, as armor() reads them (Shared), not painted yet. */
function* shared(c: number[], t: number[], list: Int32Array): Slices<Shared> {
  const seen = new Map<string, number>();
  const o: number[] = [];
  const g: number[] = [];
  const x = new Int32Array(list.length * 3);
  for (let n = 0; n < list.length; n++) {
    if (n % CORNERS == CORNERS - 1) {
      yield;
    }
    const i = list[n];
    const turn = t[i + 4] & (TURN * 7);
    for (let j = 0, ci = (i / TRI) * 3 * CORNER; j < 3; j++, ci += CORNER) {
      const key = `${turn} ${c.slice(ci, ci + CORNER)}`;
      let k = seen.get(key);
      if (k === undefined) {
        seen.set(key, (k = o.length));
        o.push(c[ci] * 3 * STRIDE);
        const b = c.slice(ci + 1, ci + 4);
        // A weight is the other way for a corner whose normal is turned (cooking()): the place is not.
        const m = b.map((v, e) => (turn & (TURN << e) ? -v : v));
        const slope = c.slice(ci + 5, ci + 8);
        const r = c.slice(ci + 8, ci + 11);
        const l = Math.sqrt(r[0] ** 2 + r[1] ** 2 + r[2] ** 2) || 1;
        // A turned normal is level too (the world's level: a runner mostly stands). A weight under
        // 0 that is not turned (a ninja's rim past its triangle's edge, rim.ts) counts as it is.
        g.push(...b, ...m, ...b.map((v, e) => (turn & (TURN << e) ? 0 : v)), c[ci + 4], ...slope);
        g.push(...(slope.some(v => v) ? r.map(v => v / l) : [0, 0, 0]));
      }
      x[n * 3 + j] = k;
    }
  }
  return {
    o: Int32Array.from(o),
    g: Float64Array.from(g),
    x,
    wall: Uint8Array.from(list, i => t[i + 4] & 1),
    tint: new Float64Array(list.length * 4),
    by: [],
  };
}

/** The distinct corners of what a wearer has of the recipe `r` (wornOf()), made on his first frame or at load (dressing()). */
const cornersOf = (r: Recipe, list: Int32Array, wearer: number): Shared =>
  (r.s ??= [])[wearer] ?? whole(cornering(r, list, wearer));
/** cornersOf(), in slices. */
const cornering = (r: Recipe, list: Int32Array, wearer: number): Slices<Shared> =>
  kept((r.s ??= []), wearer, () => shared(r.c, r.t, list));

/**
 * What armor() keeps of a wearer besides the recipe: his triangles and their distinct corners. The
 * own body's close ones took some 40 ms of the first frame in his eyes (the tactics' first Tab,
 * 2026-12-24): a step of the renderer's warm-up (render/shots.ts warmSteps()), in slices.
 */
export function* dressing(
  s: Skin,
  fine: boolean,
  ninja: boolean,
  astro: boolean,
  bare: boolean,
  cover: number = COVER.ALL,
): Slices<void> {
  while (preparing(s, fine)) {
    yield;
  }
  const [r, list] = wornOf(s, fine, ninja, astro, bare, cover);
  yield;
  yield* cornering(r, list, wearerOf(ninja, astro, bare, cover));
}

/** The colours of the triangles `list` into `S.tint`: nothing to do while the wearer keeps his. */
const paint = (
  S: Shared,
  t: number[],
  list: Int32Array,
  plate: number[] | undefined,
  accent: number[],
  breast: boolean,
) => {
  const { by, tint } = S;
  let same = by.length > 0 && by[6] === +breast;
  for (let j = 0; j < 3; j++) {
    same &&= by[j] === (plate ? plate[j] : -1) && by[j + 3] === accent[j];
  }
  if (same) {
    return;
  }
  by[6] = +breast;
  for (let j = 0; j < 3; j++) {
    by[j] = plate ? plate[j] : -1;
    by[j + 3] = accent[j];
  }
  for (let n = 0; n < list.length; n++) {
    const i = list[n];
    const kind = t[i + 4];
    // The plates and their walls in `plate` when given; the scratches in their own.
    let rgb = [t[i], t[i + 1], t[i + 2]];
    if (breast && plate && kind & BREAST) {
      rgb = kind & 1 ? plate.map(v => v * WALL_SHADE) : plate;
    } else if (!(kind & OWN)) {
      // The marine's details keep their own colours.
      if (rgb[0] < 0) {
        rgb = accent;
      } else if (plate && t[i + 3] == GLOSS) {
        rgb = plate;
      } else if (plate && kind & 1) {
        rgb = plate.map(v => v * WALL_SHADE);
      } else if (plate && t[i + 5] < 0) {
        // On coloured plates the scratches are white (the user, 2026-11-10); on white ones, grey.
        rgb =
          Math.max(...plate) < DARK_PLATE
            ? plate.map(v => v * DARK_SCRATCH)
            : SCRATCHED[+(rgb[0] > LIGHT_PLATE)];
      }
    }
    tint[n * 4] = rgb[0];
    tint[n * 4 + 1] = rgb[1];
    // The sash's weave is the shader's on a rest place: the CPU's vertices have none, so plain.
    tint[n * 4 + 2] = t[i + 3] == WEAVE ? -1 : t[i + 3];
    tint[n * 4 + 3] = rgb[2];
  }
};

/** Each distinct corner's place and normal, six numbers, from frame to frame. */
let Q = new Float64Array(0);
/** Each distinct corner's sides of the view it is past (bits), then whether a triangle on the screen has it. */
let past = new Uint8Array(0);
let need = new Uint8Array(0);

/** How far past a side of the view a corner counts as out of it, in clip space: well over a float's rounding. */
const OUT = 1e-3;

/**
 * Marks in `need` the corners of `S`'s triangles that may be on the screen, seen through `m` (the
 * view and projection). A triangle is off it when its three corners are past the same side. Each
 * corner is taken where it is on the skin, before it is set off it: the sides are pushed out by
 * how far it goes, so a triangle in view is never left out.
 */
const cull = (S: Shared, a: Floats, from: number, m: ArrayLike<number>) => {
  const { o: first, g, x } = S;
  if (past.length < first.length) {
    past = new Uint8Array(first.length);
    need = new Uint8Array(first.length);
  }
  // The most a side's distance (clip space) changes for a metre.
  const reach =
    Math.max(
      Math.hypot(m[0], m[4], m[8]),
      Math.hypot(m[1], m[5], m[9]),
      Math.hypot(m[2], m[6], m[10]),
    ) + Math.hypot(m[3], m[7], m[11]);
  for (let k = 0, e = 0; k < first.length; k++, e += PACK) {
    const o = from + first[k];
    const o1 = o + STRIDE;
    const o2 = o1 + STRIDE;
    const b0 = g[e];
    const b1 = g[e + 1];
    const b2 = g[e + 2];
    const px = a[o] * b0 + a[o1] * b1 + a[o2] * b2;
    const py = a[o + 1] * b0 + a[o1 + 1] * b1 + a[o2 + 1] * b2;
    const pz = a[o + 2] * b0 + a[o1 + 2] * b1 + a[o2 + 2] * b2;
    const cx = m[0] * px + m[4] * py + m[8] * pz + m[12];
    const cy = m[1] * px + m[5] * py + m[9] * pz + m[13];
    const cz = m[2] * px + m[6] * py + m[10] * pz + m[14];
    const w = m[3] * px + m[7] * py + m[11] * pz + m[15] + OUT + Math.abs(g[e + 9]) * reach;
    past[k] =
      +(cx > w) | (+(-cx > w) << 1) | (+(cy > w) << 2) | (+(-cy > w) << 3) | (+(-cz > w) << 4);
    need[k] = 0;
  }
  for (let i = 0; i < x.length; i += 3) {
    if (!(past[x[i]] & past[x[i + 1]] & past[x[i + 2]])) {
      need[x[i]] = need[x[i + 1]] = need[x[i + 2]] = 1;
    }
  }
};

/**
 * Appends the armour cut out of the skin `s` drawn into `out` from the float `from` on (skin()
 * writes three vertices per triangle of s.t, in order). Not `fine` (a runner not close by), curved
 * outlines follow the skin's own triangles, unrefined, and there are no scratches. `plate` is the
 * plates' colour (their walls a shade darker): white when absent, the astronaut's, who has his own
 * details in his team's colour `accent` too. The `ninja` wears his own armour. With `view`, the
 * frame's view and projection, the triangles wholly off one side of the screen are left out: only for
 * what is drawn in that view alone, as the own body is (it casts no shadow).
 */
export const armor = (
  out: Out,
  from: number,
  s: Skin,
  fine = true,
  plate?: number[],
  ninja = false,
  accent = ACCENT,
  bare = false,
  view?: ArrayLike<number>,
  /** The astronaut's details, on plates in `plate` too. */
  astro = !plate && !ninja,
  /** Of the ninja's armour, his breastplate in `plate` (deathmatch/livery.ts). */
  breast = false,
  /** The pieces worn (COVER): all but in a ranked room. */
  cover: number = COVER.ALL,
) => {
  const [r, list] = wornOf(s, fine, ninja, astro, bare, cover);
  const S = cornersOf(r, list, wearerOf(ninja, astro, bare, cover));
  paint(S, r.t, list, plate, accent, breast);
  const { o: first, g, x, wall, tint } = S;
  if (Q.length < first.length * 6) {
    Q = new Float64Array(first.length * 6);
  }
  const at = Q;
  let w = out.length;
  const a = room(out, list.length * 3 * STRIDE);
  if (view) {
    cull(S, a, from, view);
  }
  // Each corner once, though most are the corner of two or three triangles.
  for (let k = 0, q = 0, e = 0; k < first.length; k++, q += 6, e += PACK) {
    if (view && !need[k]) {
      continue;
    }
    const o = from + first[k];
    const o1 = o + STRIDE;
    const o2 = o1 + STRIDE;
    const b0 = g[e];
    const b1 = g[e + 1];
    const b2 = g[e + 2];
    const m0 = g[e + 3];
    const m1 = g[e + 4];
    const m2 = g[e + 5];
    let nx = a[o + 3] * m0 + a[o1 + 3] * m1 + a[o2 + 3] * m2;
    let ny = a[o + 4] * g[e + 6] + a[o1 + 4] * g[e + 7] + a[o2 + 4] * g[e + 8];
    let nz = a[o + 5] * m0 + a[o1 + 5] * m1 + a[o2 + 5] * m2;
    const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    const d = g[e + 9];
    at[q] = a[o] * b0 + a[o1] * b1 + a[o2] * b2 + nx * d;
    at[q + 1] = a[o + 1] * b0 + a[o1 + 1] * b1 + a[o2 + 1] * b2 + ny * d;
    at[q + 2] = a[o + 2] * b0 + a[o1 + 2] * b1 + a[o2 + 2] * b2 + nz * d;
    let gx = g[e + 10];
    let gy = g[e + 11];
    let gz = g[e + 12];
    if (gx || gy || gz) {
      // The swell's slope, turned as the normal turned from rest to drawn (Rodrigues), tilts it.
      const rx = g[e + 13];
      const ry = g[e + 14];
      const rz = g[e + 15];
      const kx = ry * nz - rz * ny;
      const ky = rz * nx - rx * nz;
      const kz = rx * ny - ry * nx;
      const sn = Math.sqrt(kx * kx + ky * ky + kz * kz);
      if (sn > 1e-6) {
        const cs = rx * nx + ry * ny + rz * nz;
        const ux = kx / sn;
        const uy = ky / sn;
        const uz = kz / sn;
        const ug = (ux * gx + uy * gy + uz * gz) * (1 - cs);
        const wx = uy * gz - uz * gy;
        const wy = uz * gx - ux * gz;
        const wz = ux * gy - uy * gx;
        gx = gx * cs + wx * sn + ux * ug;
        gy = gy * cs + wy * sn + uy * ug;
        gz = gz * cs + wz * sn + uz * ug;
      }
      nx -= gx;
      ny -= gy;
      nz -= gz;
      const ml = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= ml;
      ny /= ml;
      nz /= ml;
    }
    at[q + 3] = nx;
    at[q + 4] = ny;
    at[q + 5] = nz;
  }
  // Written by index rather than pushed: the close armour is some 73 000 vertices.
  for (let n = 0, i = 0, c = 0; n < wall.length; n++, i += 3, c += 4) {
    if (view && past[x[i]] & past[x[i + 1]] & past[x[i + 2]]) {
      continue;
    }
    const p0 = x[i] * 6;
    const p1 = x[i + 1] * 6;
    const p2 = x[i + 2] * 6;
    let fx = 0;
    let fy = 0;
    let fz = 0;
    const flat = wall[n];
    if (flat) {
      // A wall: its own flat normal, as wound.
      const ax = at[p1] - at[p0];
      const ay = at[p1 + 1] - at[p0 + 1];
      const az = at[p1 + 2] - at[p0 + 2];
      const bx = at[p2] - at[p0];
      const by = at[p2 + 1] - at[p0 + 1];
      const bz = at[p2 + 2] - at[p0 + 2];
      fx = ay * bz - az * by;
      fy = az * bx - ax * bz;
      fz = ax * by - ay * bx;
      const fl = Math.sqrt(fx * fx + fy * fy + fz * fz);
      if (fl < 1e-12) {
        continue;
      }
      fx /= fl;
      fy /= fl;
      fz /= fl;
    }
    const cr = tint[c];
    const cg = tint[c + 1];
    const layer = tint[c + 2];
    const cb = tint[c + 3];
    for (let j = 0, q = p0; j < 3; j++, q = j == 1 ? p1 : p2, w += STRIDE) {
      a[w] = at[q];
      a[w + 1] = at[q + 1];
      a[w + 2] = at[q + 2];
      a[w + 3] = flat ? fx : at[q + 3];
      a[w + 4] = flat ? fy : at[q + 4];
      a[w + 5] = flat ? fz : at[q + 5];
      a[w + 6] = cr;
      a[w + 7] = cg;
      a[w + 8] = layer;
      a[w + 9] = cb;
    }
  }
  out.length = w;
};
