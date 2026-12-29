// The xeno's skin less a limb a shot burst (PlayerState.lost, limbs.ts). Its lofts are not
// labelled as the man's: its head is the trunk's loft run up into the dome (PROFILE), so each
// triangle is labelled here by the limb its corners hang on most. No DOM.
import { LIMB } from '../../shared/types';
import type { Skin } from './lofts';
import { beast } from './pose';
import { parts, sever, shredding } from './severed';
import { kept, whole } from '../shape/slices';
import type { Slices } from '../shape/slices';

const { NONE, HEAD, ARM_L, ARM_R, LEG_L, LEG_R } = LIMB;
/** Per joint (JOINT in rig.ts) the LIMB it belongs to: the pelvis, spine, chest, neck and collarbones none. */
export const OWNER = [
  ...[NONE, NONE, NONE, NONE, HEAD],
  ...[NONE, ARM_L, ARM_L, ARM_L, NONE, ARM_R, ARM_R, ARM_R],
  ...[LEG_L, LEG_L, LEG_L, LEG_L, LEG_R, LEG_R, LEG_R, LEG_R],
];

/**
 * The skin with each triangle labelled by the limb all three corners hang on most, else none; the
 * trunk's triangles first, then each limb's together (maimed()).
 */
export const sorted = (s: Skin): Skin => {
  const at = (k: number) => OWNER[s.j[2 * k + +(s.w[k] >= 0.5)]] ?? NONE;
  const n = s.t.length / 3;
  const by: number[][] = Array.from({ length: LEG_R + 1 }, () => []);
  for (let i = 0; i < n; i++) {
    const a = at(s.t[i * 3]);
    by[a == at(s.t[i * 3 + 1]) && a == at(s.t[i * 3 + 2]) ? a : NONE].push(i);
  }
  const order = by.flat();
  /** The corners of `from` in that order, into `to`. */
  const laid = <T extends Uint16Array | Uint8Array | Float32Array>(from: T, to: T): T => {
    order.forEach((i, k) => {
      for (let e = 0; e < 3; e++) {
        to[k * 3 + e] = from[i * 3 + e];
      }
    });
    return to;
  };
  return {
    ...s,
    l: Uint8Array.from(by.flatMap((is, limb) => is.map(() => limb))),
    t: laid(s.t, new Uint16Array(n * 3)),
    c: laid(s.c, new Uint8Array(n * 3)),
    c2: laid(s.c2, new Uint8Array(n * 3)),
    cm: laid(s.cm, new Float32Array(n * 3)),
  };
};

/** The xeno's skin at a level of detail without the LIMB `limb`, then the limb alone, as cut()'s. Built once. */
export const gash = (lod: number, limb: number) =>
  // After the two builds' cuts in `parts`.
  (parts[(lod + 8) * 8 + limb] ??= sever(sorted(beast(lod)), limb));

const maims: Skin[][] = [];
/**
 * The xeno's skin at a level of detail without the arm `arm`, a living one's burst by the rifle, nor the
 * LIMB `limb` the shot that killed it then took: gash()'s of the two, in runs of their triangles, so
 * that the frame of the kill builds nothing and the GPU holds nothing more. Kept.
 */
export const maimed = (lod: number, arm: number, limb: number): Skin[] =>
  (maims[(lod * 8 + arm) * 8 + limb] ??= [
    ...runs(gash(lod, limb)[0], l => l !== arm),
    // The arm's own cut face, the last triangles of the body without it.
    capping(gash(lod, arm)[0]),
  ]);

/** The triangles of `s` from `from` to `to`, as a skin on the same vertices. */
const share = (s: Skin, from: number, to: number): Skin => {
  const [a, b] = [from * 3, to * 3];
  return {
    ...s,
    t: s.t.subarray(a, b),
    c: s.c.subarray(a, b),
    c2: s.c2.subarray(a, b),
    cm: s.cm.subarray(a, b),
    l: s.l!.subarray(from, to),
    part: { s, at: a },
  };
};

/** The runs of triangles of `s` whose label `has` takes: few, sorted() keeps each limb's together. */
const runs = (s: Skin, has: (limb: number) => boolean): Skin[] => {
  const out: Skin[] = [];
  const l = s.l!;
  for (let i = 0, from = 0; i <= l.length; i++) {
    if (i === l.length || !has(l[i])) {
      if (i > from) {
        out.push(share(s, from, i));
      }
      from = i + 1;
    }
  }
  return out;
};

/** The cut face of a body less a limb (sever()): its last triangles, on no triangle of the whole one. */
const capping = (s: Skin): Skin => {
  const { k } = s.of!;
  let from = k.length;
  while (from && k[from - 1] < 0) {
    from--;
  }
  return share(s, from, k.length);
};

const husks: Skin[] = [];
/** The xeno's skin at a level of detail without its head and four limbs, as trunk()'s. Built once. */
export const husk = (lod: number) => husks[lod] ?? whole(husking(lod));
/** husk(), in slices. */
export const husking = (lod: number): Slices<Skin> =>
  kept(husks, lod, () => shredding(sorted(beast(lod))));
