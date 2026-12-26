// The runners' natural gait on the rig (rig.ts). Walk, run and sprint are a few numbers per gait,
// blended by speed. A foot on the ground stays where it landed (two-bone IK), the pelvis sits where
// the stance legs put it, and a swing foot flies from where it left to where the stride will land
// it. The other moves are static poses (MOVES) eased in by critically damped springs, so a switch
// never pops. Everything is in the runner's frame: x right, y up, -z ahead. No DOM.

import type { Gait } from './types';
import { BOW, W } from './constants';
import { clamp } from './maths';
import { MOVE } from './moves';
import { build } from './build';
import { createState } from './state';
import { update } from './update';

/**
 * `bow` is the guard's lean forward: none for the eye's own body, whose arms hold to the view and
 * which stands in no sword guard. `fidgets`: the gestures of one standing still (fidget.ts), which
 * the eye's own body does not make. `own`: it is the eye's own body, whose trunk and arms a big
 * drop's landing leaves to the view (land.ts).
 *
 * What it keeps is one State (state.ts), made here once; update.ts moves it a frame on, reach.ts
 * and build.ts lay the pose over it.
 */
export const createGait = (bow = BOW, kind = 0, fidgets = bow > 0, own = false): Gait => {
  const me = createState(bow, kind, fidgets, own);
  return {
    update: (p, dt, floor, seat, world) => update(me, p, dt, floor, seat, world),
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
    get mount() {
      return me.mount;
    },
    get slid() {
      return clamp(me.sp[W + 2 * MOVE.SLIDE]);
    },
    get stance() {
      return me.stance;
    },
    set stance(to) {
      me.stance = bow > 0 ? to : undefined;
    },
    get deck() {
      return me.deck;
    },
    set deck(to) {
      me.deck = to;
    },
    get aboard() {
      return me.aboard;
    },
    get taut() {
      return me.stance ? me.sp[me.READY] : 0;
    },
    get ready() {
      return me.stance ? clamp(me.sp[me.READY] * (1 - me.gate)) : 0;
    },
    plant: me.plant,
    leap: me.leap,
    land: me.land,
    vault: me.vault,
    ledge: me.ledge,
    stagger: me.stagger,
    get fallen() {
      return me.fallen;
    },
  };
};
