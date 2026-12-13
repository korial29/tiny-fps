// The left hand flat under a battery to slap it home with its palm, in the own view and seen by
// others. No DOM.
import { frame } from '../gait/maths';
import { mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, mul, slerp, solve } from '../rig';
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

/**
 * `from` turned into `to` by `k`, two poses of the left arm: the wrist goes the straight way but for
 * `round` at the middle, the elbow with it, the forearm and the hand roll about their own lines.
 * The joints turned each on its own would swing a hand that turns over across the view.
 */
export const rolled = (from: Pose, to: Pose, k: number, round: Vec3): Pose => {
  const [a, b] = [solve(from), solve(to)];
  const bow = Math.sin(Math.PI * k);
  const wrist = along(mix(a.pos[J.HAND_L], b.pos[J.HAND_L], k), round, bow);
  const pole = sub(
    mix(a.pos[J.FOREARM_L], b.pos[J.FOREARM_L], k),
    mix(mix(a.pos[J.ARM_L], b.pos[J.ARM_L], k), wrist, 0.5),
  );
  const [p, q] = [from, to].map(v => ({ ...v, rot: v.rot.slice() }));
  reach(p, a, J.ARM_L, wrist, pole);
  reach(q, b, J.ARM_L, wrist, pole);
  const [c, d] = [solve(p), solve(q)];
  for (const j of [J.ARM_L, J.FOREARM_L]) {
    c.rot[j] = slerp(c.rot[j], d.rot[j], k);
  }
  p.rot[J.ARM_L] = mul(inv(c.rot[J.ARM_L - 1]), c.rot[J.ARM_L]);
  p.rot[J.FOREARM_L] = mul(inv(c.rot[J.ARM_L]), c.rot[J.FOREARM_L]);
  p.rot[J.HAND_L] = mul(inv(c.rot[J.FOREARM_L]), slerp(a.rot[J.HAND_L], b.rot[J.HAND_L], k));
  return p;
};
