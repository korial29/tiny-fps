// The ninja's clothes on his arms and legs (the user, 2026-12-25), worn from rank 1: his body with
// its trousers hung loose and the pieces of data.ts sewn on, one skin a level of detail and build,
// made once, which draws as the bare body does. The armour is cut out of the body under them (Skin.of).
import { LEATHER } from '../../armor/data/ninja';
import { KIND } from '../../face/features';
import { loose } from '../../fatigues/fatigues';
import { bared, joined, sew } from '../../fatigues/sew';
import { REGION } from '../../skin/head';
import type { Skin } from '../../skin/lofts';
import { LIMB } from '../../../shared/types';
import { bodied } from '../../skin/pose';
import { cutting, severing, shredding } from '../../skin/severed';
import { kept, whole } from '../../shape/slices';
import type { Slices } from '../../shape/slices';
import { hidden } from '../mask';
import { FOREARM, GARB, GARB_LOOSE, WAIST } from './data';

const { PANTS, STRIPE_LOW } = REGION;
/** The suit's side stripes on the legs are plain trousers: their region of the palette is the ties' leather. */
const plain = (c: Uint8Array) => c.map(k => (k == STRIPE_LOW ? PANTS : k));

/** The levels no other sees: what is behind the guard and the forearms' guards is left out of the others'. */
const OWN = 2;
/** Triangles veiled() sorts between two pauses. */
const SLICE = 1500;
/** In slices, the skin `s` less the triangles that never show: the face behind the guard, the forearms in theirs, the waist under the belt. */
function* veiled(s: Skin): Slices<Skin> {
  const at = s.u ?? s.v;
  const keep: number[] = [];
  for (const [i, l] of s.l!.entries()) {
    if (i % SLICE == SLICE - 1) {
      yield;
    }
    const p = [0, 1, 2].map(e => at.subarray(s.t[i * 3 + e] * 6, s.t[i * 3 + e] * 6 + 3));
    const [low, high] = [Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))];
    const under =
      l == LIMB.HEAD
        ? hidden(p) || s.g[s.t[i * 3]] == KIND.TEETH
        : l == LIMB.ARM_L || l == LIMB.ARM_R
          ? low > FOREARM[0] && high < FOREARM[1]
          : l == LIMB.NONE && low > WAIST[0] && high < WAIST[1];
    if (!under) {
      keep.push(i);
    }
  }
  yield;
  const three = <T extends Uint8Array | Uint16Array | Float32Array>(a: T): T => {
    const b = a.slice(0, keep.length * 3) as T;
    keep.forEach((i, k) => b.set(a.subarray(i * 3, i * 3 + 3), k * 3));
    return b;
  };
  return {
    ...s,
    ...{ t: three(s.t), c: three(s.c), c2: three(s.c2), cm: three(s.cm) },
    l: Uint8Array.from(keep, i => s.l![i]),
    of: { s: s.of!.s, k: Int32Array.from(keep, i => s.of!.k[i]) },
  };
}

/** Per dressed skin, or part of one, the one under its sewn pieces, every triangle on it: what its armour is cut out of. */
const unders = new WeakMap<Skin, Skin>();
/** What the armour of the dressed skin `s` is cut out of: the body in its loose cloth, whole. */
export const garbUnder = (s: Skin): Skin => unders.get(s) ?? s;

const made: Skin[] = [];
/** The dressed ninja at a level of detail (body()'s) in his build. Built once. */
export const garb = (lod: number, build = 0): Skin =>
  made[lod + 4 * build] ?? whole(garbed(lod, build));
/** garb(), if it is built already. */
export const garbMade = (lod: number, build = 0): Skin | undefined => made[lod + 4 * build];
/** garb(), in slices. */
export const garbed = (lod: number, build = 0): Slices<Skin> =>
  kept(made, lod + 4 * build, function* () {
    // The own eye's keeps the marine's armpits, as body(2) (the armpits' floor is the others').
    const skin = yield* bodied(lod, build, lod != OWN);
    const under: Skin = {
      ...(yield* loose(skin, GARB_LOOSE)),
      c: plain(skin.c),
      c2: plain(skin.c2),
    };
    yield;
    const s = { ...under, of: { s: under, k: Int32Array.from(under.l!, (_, i) => i) } };
    // The own eye's armour reads the skin's triangles as drawn: they all stay.
    let shown: Skin = s;
    if (lod != OWN) {
      shown = yield* veiled(s);
      yield;
      shown = yield* bared(shown, lod, GARB);
      yield;
    }
    const add = yield* sew(s, lod, GARB, false);
    yield;
    const all = joined(shown, add);
    if (lod != OWN) {
      unders.set(all, under);
    }
    return all;
  });

const halves: Skin[][] = [];
/** cut()'s two halves of the dressed ninja; a head off has no guard, so its face is whole. Built once. */
export const garbCut = (lod: number, limb: number, build = 0): Skin[] =>
  halves[(lod + 4 * build) * 8 + limb] ?? whole(garbCutting(lod, limb, build));
/** garbCut(), in slices. */
export const garbCutting = (lod: number, limb: number, build = 0): Slices<Skin[]> =>
  kept(halves, (lod + 4 * build) * 8 + limb, function* () {
    const s = yield* garbed(lod, build);
    const two = yield* severing(s, limb);
    if (limb == LIMB.HEAD) {
      two[1] = (yield* cutting(lod, limb, build))[1];
    }
    if (lod != OWN) {
      unders.set(two[0], (yield* severing(garbUnder(s), limb))[0]);
    }
    return two;
  });

const trunks: Skin[] = [];
/** trunk()'s of the dressed ninja. Built once. */
export const garbTrunk = (lod: number, build = 0): Skin =>
  trunks[lod + 4 * build] ?? whole(garbTrunking(lod, build));
/** garbTrunk(), in slices. */
export const garbTrunking = (lod: number, build = 0): Slices<Skin> =>
  kept(trunks, lod + 4 * build, function* () {
    const s = yield* garbed(lod, build);
    const left = yield* shredding(s);
    if (lod != OWN) {
      unders.set(left, yield* shredding(garbUnder(s)));
    }
    return left;
  });

/** The ties' leather, over a ninja's palette. */
export const dyed = (colors: number[][]) => {
  colors[REGION.STRIPE_LOW] = LEATHER;
};
