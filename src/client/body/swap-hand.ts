// The own left hand through the pistol's reload (the user, 2026-12-12, after the reference video):
// down to the pouch, in from the lower left with the new battery on the grip's line,
// pushing it in, slapping it home with the palm, then back to the lower left in sight and out of the view. Posed
// once the right hand has the gun, on the gun as it is drawn. No DOM.
import { feeding, pouchAt } from '../soldier/pouch';
import { PISTOL_STEPS, axes, grip, loadFrame, palming, swapOf } from '../gun/reload';
import { ease, span } from '../shape/ease';
import { add, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, slerp, solve } from '../rig';
import type { Pose } from '../rig';
import { across } from './reach';
import { palmed } from './slap';
import { wield } from './wield';
import { keyed } from './keyed';
import { pistolSwaps } from './reload-view';
import { holdWith } from './left-hand';
import type { BodyState } from './state';
import { FLAT_OPEN, LEFT_POLE, ON } from './data/left-hand';
import { PISTOL_HAND } from './data/pistol';

const ARM = [J.ARM_L - 1, J.ARM_L, J.FOREARM_L, J.HAND_L];

/** Poses the left arm of `q` at the moment of the swap, as much as it is `free`. */
export const swapHand = (
  st: BodyState,
  q: Pose,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  free: number,
) => {
  const sp = pistolSwaps(st) ? swapOf(st.me!) : -1;
  if (sp < 0 || free < ON) {
    return;
  }
  const { off, open, gone, path, fingers, faces, elbow, slant, strikes, square, loose } =
    PISTOL_HAND;
  const w = free * ease(span(sp, off[0], off[1])) * (1 - ease(span(sp, gone[0], gone[1])));
  if (w < ON) {
    return;
  }
  const s = solve(q);
  const [gp, ga] = [grip(s.pos[J.HAND_R], s.rot[J.HAND_R], 0), axes(s.rot[J.HAND_R], 0)];
  const seat = loadFrame(gp, ga, 0, Math.max(sp, PISTOL_STEPS.brought));
  const pole = turn(LEFT_POLE);
  const arm = { ...q, rot: q.rot.slice() };
  const out = ease(span(sp, open[0], open[1]));
  // In a fist round the battery's lower end (feeding()).
  const f = feeding(
    sp,
    pouchAt(s.pos[J.PELVIS], s.rot[J.PELVIS]),
    seat,
    s.pos[J.HAND_L],
    PISTOL_STEPS,
  );
  st.carried = f.carry;
  const lean =
    slant[0] + (slant[1] - slant[0]) * ease(span(sp, PISTOL_STEPS.taken, PISTOL_STEPS.brought));
  wield(arm, s, J.ARM_L, f.at, f.g, turn(elbow), undefined, undefined, [
    Math.sin(lean),
    Math.cos(lean),
  ]);
  let curl = f.curl;
  // The battery in but for its last 12 mm, the hand opens flat and slaps it home (palming()).
  const [tap, flat] = palming(sp);
  if (flat > 0) {
    const slap = palmed(q, s, seat[0], seat[1][2], ga[0], tap, turn(strikes), square);
    for (const j of ARM) {
      arm.rot[j] = slerp(arm.rot[j], slap.rot[j], flat);
    }
    curl += (1 - FLAT_OPEN - curl) * flat;
  }
  if (out > 0) {
    const at = keyed(path, sp) as Vec3;
    const along = unit(turn(fingers));
    const back = { ...q, rot: q.rot.slice() };
    holdWith(back, { at: add(eye, turn(at)), f: along, n: unit(across(turn(faces), along)) }, pole);
    for (const j of ARM) {
      arm.rot[j] = slerp(arm.rot[j], back.rot[j], out);
    }
    curl += (loose - curl) * out;
  }
  for (const j of ARM) {
    q.rot[j] = slerp(q.rot[j], arm.rot[j], w);
  }
  st.curls[0] += (curl - st.curls[0]) * w;
  st.cupping *= 1 - w;
};
