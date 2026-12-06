// The flak shotgun's shells: one, and the pair held by its clip. No DOM.
import { SHINE, dress, smooth } from '../../mesh';
import { flakClip } from './clip';
import { BARREL_X } from './constants';
import { grow } from './shape';
import { BASE, BRASS, HEAD, HULL, PRIMER, RED } from './data';

const dim = (k: number) => BRASS.map(c => k * c);

const one = (lod: number, x: number): number[] => {
  const sides = [5, 8, 12][Math.min(lod, 2)];
  const brass = dress(smooth(HEAD, sides, [x, 0, 0]), BRASS);
  // The brass polished: SHINE's layer.
  for (let i = 8; i < brass.length; i += 10) {
    brass[i] = SHINE;
  }
  // Its flat base apart, so that the rim stays sharp; matt: polished, it mirrored the sky whole.
  const base = dress(smooth(BASE, sides, [x, 0, 0]), dim(0.55));
  const primer = lod ? dress(smooth(PRIMER, sides, [x, 0, 0]), dim(0.25)) : [];
  return [...base, ...primer, ...brass, ...dress(smooth(HULL, sides, [x, 0, 0]), RED)];
};

const single: number[][] = [];
/** One shell, its head at the origin, its nose toward -z, as big as the gun's chambers are drawn. Made once a level. */
export const shell = (lod: number): number[] => {
  if (!single[lod]) {
    const out = one(lod, 0);
    grow(out);
    single[lod] = out;
  }
  return single[lod];
};

const pair: number[][] = [];
/**
 * Two shells side by side as they go into the chambers, `lod` 0 far to 2 close: their heads at the
 * origin, BARREL_X either side, their noses toward -z, held by their clip (flakClip(), the same 60
 * vertices at every level). The last one carried (`n` 1) is the left one, whose barrel fires last,
 * in the same clip. Made once a level.
 */
export const shells = (lod: number, n = 2): number[] => {
  const key = lod + 3 * +(n == 1);
  if (!pair[key]) {
    const out = [...one(lod, -BARREL_X), ...(n == 1 ? [] : one(lod, BARREL_X)), ...flakClip()];
    grow(out);
    pair[key] = out;
  }
  return pair[key];
};
