// The left hand flat under a battery to slap it home with its palm, in the own view and seen by
// others. No DOM.
import { frame } from '../gait/maths';
import { mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, mul, solve } from '../rig';
import type { Pose } from '../rig';
import { inv } from './constants';
import { across, along, reach } from './reach';
import { SLAP_BEND, SLAP_PALM, SLAP_PASSES, SLAP_SKIN } from './data/weapons';

/**
 * `q` (solved as `r`) with the left palm `tap` metres down the line `up` from the battery's foot,
 * `side` the gun's right, the elbow toward `pole`, the wrist
 * bent `bend` of the way to the fingers square to the battery.
 */
export const palmed = (
  q: Pose,
  r: ReturnType<typeof solve>,
  foot: Vec3,
  up: Vec3,
  side: Vec3,
  tap: number,
  pole: Vec3,
  bend = SLAP_BEND,
): Pose => {
  // The hand straight on the forearm (the user, 2026-11-09): the fingers carry on its line, the
  // palm turned up the battery as far as that allows; the wrist set again from the forearm.
  const slap = { ...q, rot: q.rot.slice() };
  let d = unit(across(side, up));
  let x = up;
  for (let k = 0; k < SLAP_PASSES; k++) {
    const palm = along(along(foot, up, -tap), d, -SLAP_PALM);
    reach(slap, r, J.ARM_L, along(palm, x, -SLAP_SKIN), pole);
    const t = solve(slap);
    d = unit(sub(t.pos[J.HAND_L], t.pos[J.FOREARM_L]));
    x = unit(across(up, d));
  }
  // The wrist bent a little, half the way to the fingers square to the battery, so that the
  // palm meets it flat and the hand still reads along the arm (the user, 2026-11-09).
  const f = unit(mix(d, unit(across(d, up)), bend));
  const xf = unit(across(up, f));
  reach(slap, r, J.ARM_L, along(along(along(foot, up, -tap), f, -SLAP_PALM), xf, -SLAP_SKIN), pole);
  slap.rot[J.HAND_L] = mul(inv(solve(slap).rot[J.FOREARM_L]), frame(xf, f));
  return slap;
};
