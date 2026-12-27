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
import { body } from '../../skin/pose';
import { SHRED, cut, sever } from '../../skin/severed';
import { hidden } from '../mask';
import { FOREARM, GARB, GARB_LOOSE, WAIST } from './data';

const { PANTS, STRIPE_LOW } = REGION;
/** The suit's side stripes on the legs are plain trousers: their region of the palette is the ties' leather. */
const plain = (c: Uint8Array) => c.map(k => (k == STRIPE_LOW ? PANTS : k));

/** The levels no other sees: what is behind the guard and the forearms' guards is left out of the others'. */
const OWN = 2;
/** The skin `s` less the triangles that never show: the face behind the guard, the forearms in theirs, the waist under the belt. */
const veiled = (s: Skin): Skin => {
  const at = s.u ?? s.v;
  const keep: number[] = [];
  s.l!.forEach((l, i) => {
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
  });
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
};

/** Per dressed skin, or part of one, the one under its sewn pieces, every triangle on it: what its armour is cut out of. */
const unders = new WeakMap<Skin, Skin>();
/** What the armour of the dressed skin `s` is cut out of: the body in its loose cloth, whole. */
export const garbUnder = (s: Skin): Skin => unders.get(s) ?? s;

const made: Skin[] = [];
/** The dressed ninja at a level of detail (body()'s) in his build. Built once. */
export const garb = (lod: number, build = 0): Skin => {
  const k = lod + 4 * build;
  if (!made[k]) {
    // The own eye's keeps the marine's armpits, as body(2) (the armpits' floor is the others').
    const whole = body(lod, build, lod != OWN);
    const under: Skin = {
      ...loose(whole, GARB_LOOSE),
      c: plain(whole.c),
      c2: plain(whole.c2),
    };
    const s = { ...under, of: { s: under, k: Int32Array.from(under.l!, (_, i) => i) } };
    // The own eye's armour reads the skin's triangles as drawn: they all stay.
    made[k] = joined(lod == OWN ? s : bared(veiled(s), lod, GARB), sew(s, lod, GARB, false));
    if (lod != OWN) {
      unders.set(made[k], under);
    }
  }
  return made[k];
};

const halves: Skin[][] = [];
/** cut()'s two halves of the dressed ninja; a head off has no guard, so its face is whole. Built once. */
export const garbCut = (lod: number, limb: number, build = 0): Skin[] => {
  const k = (lod + 4 * build) * 8 + limb;
  if (!halves[k]) {
    const s = garb(lod, build);
    halves[k] = sever(s, limb);
    if (limb == LIMB.HEAD) {
      halves[k][1] = cut(lod, limb, build)[1];
    }
    if (lod != OWN) {
      unders.set(halves[k][0], sever(garbUnder(s), limb)[0]);
    }
  }
  return halves[k];
};

/** The skin `s` less every limb a shred loses. */
const shredded = (s: Skin) => SHRED.reduce((t, limb) => sever(t, limb)[0], s);
const trunks: Skin[] = [];
/** trunk()'s of the dressed ninja. Built once. */
export const garbTrunk = (lod: number, build = 0): Skin => {
  const k = lod + 4 * build;
  if (!trunks[k]) {
    const s = garb(lod, build);
    trunks[k] = shredded(s);
    if (lod != OWN) {
      unders.set(trunks[k], shredded(garbUnder(s)));
    }
  }
  return trunks[k];
};

/** The ties' leather, over a ninja's palette. */
export const dyed = (colors: number[][]) => {
  colors[REGION.STRIPE_LOW] = LEATHER;
};
