import type { Gait } from './types';
import { BOW } from './constants';
import { build } from './build';
import { createState } from './state';
import { update } from './update';

/**
 * `bow` is the guard's lean forward: none for the eye's own body, whose arms hold to the view and
 * which stands in no sword guard. `fidgets`: the gestures of one standing still (fidget.ts), which
 * the eye's own body does not make.
 *
 * What it keeps is one State (state.ts), made here once; update.ts moves it a frame on, reach.ts
 * and build.ts lay the pose over it.
 */
export const createGait = (bow = BOW, kind = 0, fidgets = bow > 0): Gait => {
  const me = createState(bow, kind, fidgets);
  return {
    update: (p, dt, floor, seat) => update(me, p, dt, floor, seat),
    pose: () => (me.dirty ? build(me) : me.out),
    get phase() {
      return me.ph;
    },
    get steps() {
      return me.steps;
    },
    get fidget() {
      return me.fid;
    },
    plant: me.plant,
  };
};
