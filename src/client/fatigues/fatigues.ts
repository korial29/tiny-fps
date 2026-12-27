// The marine's combat uniform (the user, 2026-12-21), worn wherever he has no plates: his body with
// its cloth hung loose and the pieces of data.ts sewn on, one skin a level of detail and build, made
// once, which draws as the bare body does.
import { LIMB } from '../../shared/types';
import { REGION } from '../skin/head';
import { body, normals } from '../skin/pose';
import { SHRED, sever } from '../skin/severed';
import type { Skin } from '../skin/lofts';
import { along } from './cloth';
import type { Hang } from './data';
import { LEATHER, LOOSE, RUBBER, TROUSERS, WEBBING, YOKE, YOKE_FOOT } from './data';
import { bared, joined, sew } from './sew';

/** The skin `s` with its cloth hanging `hang` (LOOSE) off the body, its own vertices and triangles otherwise. */
export const loose = (s: Skin, hang: Hang = LOOSE): Skin => {
  const v = s.v.slice();
  const at = s.u ?? s.v;
  const { JACKET, PANTS, BELT, STRIPE, STRIPE_LOW } = REGION;
  const cloth = new Set<number>([JACKET, PANTS, BELT, STRIPE, STRIPE_LOW]);
  // A vertex that skin, a glove or a boot has too stays where it is: no gap opens at their seam.
  const by = new Int8Array(s.w.length).fill(-1);
  const fixed = new Uint8Array(s.w.length);
  s.t.forEach((k, h) => {
    fixed[k] |= +!cloth.has(s.c[h]);
    const l = s.l![Math.floor(h / 3)];
    by[k] = by[k] < 0 ? l : Math.min(by[k], l);
  });
  const moved = new Uint8Array(s.w.length);
  for (let k = 0; k < s.w.length; k++) {
    if (fixed[k] || by[k] < 0 || by[k] == LIMB.HEAD) {
      continue;
    }
    const part = by[k] == LIMB.NONE ? 'trunk' : by[k] >= LIMB.LEG_L ? 'leg' : 'arm';
    const by1 = along(hang[part], at[k * 6 + 1]);
    for (let r = 0; r < 3; r++) {
      v[k * 6 + r] += by1 * s.v[k * 6 + 3 + r];
    }
    moved[k] = 1;
  }
  const fresh = v.slice();
  normals(s, fresh);
  moved.forEach((m, k) => m && v.set(fresh.subarray(k * 6 + 3, k * 6 + 6), k * 6 + 3));
  return { ...s, v, u: at };
};

/**
 * The own eye's body with its shoulders in the yoke's colour: the yoke itself would come in front
 * of the near plane (Piece.others).
 */
const yoked = (s: Skin): Skin => {
  const [c, c2, cm] = [s.c.slice(), s.c2.slice(), s.cm.slice()];
  const at = s.u ?? s.v;
  s.l!.forEach((l, i) => {
    const three = [i * 3, i * 3 + 1, i * 3 + 2];
    if (l == LIMB.NONE && three.every(h => at[s.t[h] * 6 + 1] > YOKE_FOOT)) {
      three.forEach(h => ([c[h], c2[h], cm[h]] = YOKE));
    }
  });
  return { ...s, c, c2, cm };
};

const made: Skin[] = [];
/** The uniformed marine at a level of detail (body()'s) in his build. Built once. */
export const fatigues = (lod: number, build = 0): Skin => {
  const k = lod + 4 * build;
  if (!made[k]) {
    const bare = loose(body(lod, build));
    const s = lod == 2 ? yoked(bare) : bare;
    made[k] = joined(bared(s, lod), sew(s, lod));
  }
  return made[k];
};

const halves: Skin[][] = [];
/** cut()'s two halves of the uniformed marine. Built once. */
export const fatiguesCut = (lod: number, limb: number, build = 0): Skin[] =>
  (halves[(lod + 4 * build) * 8 + limb] ??= sever(fatigues(lod, build), limb));

const trunks: Skin[] = [];
/** trunk()'s of the uniformed marine. Built once. */
export const fatiguesTrunk = (lod: number, build = 0): Skin =>
  (trunks[lod + 4 * build] ??= SHRED.reduce((s, limb) => sever(s, limb)[0], fatigues(lod, build)));

/** The uniform's own colours over a marine's palette: the trousers, the webbing, the boots and their soles. */
export const dye = (colors: number[][]) => {
  colors[REGION.BELT] = WEBBING;
  colors[REGION.UPPER] = LEATHER;
  colors[REGION.SOLE] = RUBBER;
  colors[REGION.PANTS] = colors[REGION.PANTS].map(v => v * TROUSERS);
  colors[REGION.STRIPE_LOW] = colors[REGION.PANTS];
};
