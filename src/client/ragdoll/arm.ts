// The arm a rifle's round burst off a xeno that lives on (PlayerState.lost on one who is up, room/maim.ts
// in shared): its stump on the runner, its acid blood at the hit and the drops after it. It stays off once
// he is down, whatever limb the killing shot takes then (limbs.ts): the wire has room for one limb, so the
// arm is remembered here. No DOM.
import { ROLE } from '../../shared/kit';
import type { Choice, PlayerState } from '../../shared/types';
import type { Tracer } from '../beams';
import type { Gait } from '../gait/types';
import { solve } from '../rig';
import { gash } from '../skin/gash';
import { BURST_DROPS, BURST_SPRAY, SPIT, SPITS } from './data';
import { stump } from './limbs';
import { armLeft, noted } from './off';
import type { Piece } from './limbs';

/**
 * Keeps the stump of the arm the runner `r` lives without in step with its player, over `dt` seconds: made
 * as the arm goes, with a burst of blood unless the runner is `fresh` (first seen so) or down already.
 */
export const oneArmed = (
  r: {
    p: PlayerState;
    gait: Pick<Gait, 'pose'>;
    arm?: Piece;
    look?: Choice;
    s?: ReturnType<typeof solve>;
  },
  dt: number,
  fresh: boolean,
  tracer?: Partial<Pick<Tracer, 'gore'>>,
) => {
  noted(r.p);
  const limb = r.look?.role === ROLE.XENO ? armLeft(r.p.id) : undefined;
  if (!limb) {
    r.arm = undefined;
    return;
  }
  if (r.arm?.limb !== limb) {
    r.arm = stump(limb, r.s ?? solve(r.gait.pose()), gash(1, limb)[0]);
    if (fresh || r.p.down) {
      r.arm.age = SPIT;
    } else {
      tracer?.gore?.(r.arm.at, BURST_DROPS, BURST_SPRAY, undefined, true);
    }
  }
  const t = r.arm.age;
  r.arm.age += dt;
  if (t < SPIT && Math.floor(r.arm.age * SPITS) > Math.floor(t * SPITS)) {
    tracer?.gore?.(r.arm.at, 1, 1, undefined, true);
  }
};
