// The own left hand through the pistol's reload and the rifle's (the user, 2026-12-12, after the
// reference video); the rifle's first pulls the old cell out, and goes back to the handguard:
// down to the pouch, in from the lower left with the new battery on the grip's line,
// pushing it in, slapping it home with the palm, then back to the lower left in sight and out of the view. Posed
// once the right hand has the gun, on the gun as it is drawn. No DOM.
import { handling, pouchAt, seatAt } from '../soldier/pouch';
import { axes, grip, loadFrame, palming, stepsOf, swapOf } from '../gun/reload';
import { ease, span } from '../shape/ease';
import { add, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, slerp, solve } from '../rig';
import type { Pose } from '../rig';
import { RIFLE_HOLD, RIFLE_TILT } from '../gun/rifle';
import { curled, handled, swapping } from '../ninja/crossbow/swap/hand';
import { across, shrug } from './reach';
import { palmed, rolled } from './slap';
import { wield } from './wield';
import { keyed } from './keyed';
import { pistolSwaps, rifleSwaps } from './reload-view';
import { holdWith } from './left-hand';
import type { BodyState } from './state';
import { FLAT_OPEN, LEFT_POLE, ON } from './data/left-hand';
import { PISTOL_HAND } from './data/pistol';
import { RIFLE_HAND, TURN_ROUND } from './data/rifle';

const ARM = [J.ARM_L - 1, J.ARM_L, J.FOREARM_L, J.HAND_L];

/** The left arm of `q` swapping the ninja's crossbow's magazine at `sp`, as much as it is `free` (ninja/crossbow/swap/hand.ts). */
const boltHand = (st: BodyState, q: Pose, turn: (v: Vec3) => Vec3, free: number, sp: number) => {
  const s = solve(q);
  const [at, ax] = [grip(s.pos[J.HAND_R], s.rot[J.HAND_R], 3), axes(s.rot[J.HAND_R], 3)];
  const h = swapping(sp, at, ax, pouchAt(s.pos[J.PELVIS], s.rot[J.PELVIS]));
  st.carried = h.carry;
  st.curls[0] += (curled(sp) - st.curls[0]) * free;
  const w = free * handled(sp);
  if (w < ON) {
    return;
  }
  // The fore stock held the shoulder forward: it goes with the hand's own reach.
  const arm = { ...q, rot: q.rot.slice() };
  arm.rot[J.ARM_L - 1] = [0, 0, 0, 1];
  const sr = solve(arm);
  shrug(arm, sr, J.ARM_L, h.at);
  wield(
    arm,
    sr,
    J.ARM_L,
    h.at,
    h.thumb,
    turn(LEFT_POLE),
    h.fingers,
    RIFLE_HOLD,
    RIFLE_TILT,
    false,
    true,
  );
  for (const j of ARM) {
    q.rot[j] = slerp(q.rot[j], arm.rot[j], w);
  }
};

/** Poses the left arm of `q` at the moment of the swap, as much as it is `free`. */
export const swapHand = (
  st: BodyState,
  q: Pose,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  free: number,
) => {
  const rifle = rifleSwaps(st);
  const sp = rifle || pistolSwaps(st) ? swapOf(st.me!) : -1;
  if (sp < 0 || free < ON) {
    return;
  }
  if (st.me!.crossbow) {
    boltHand(st, q, turn, free, sp);
    return;
  }
  const [kind, own] = rifle ? [3, RIFLE_HAND] : [0, PISTOL_HAND];
  const { off, gone, elbow, slant, strikes, square } = own;
  const steps = stepsOf(kind);
  const w = free * ease(span(sp, off[0], off[1])) * (1 - ease(span(sp, gone[0], gone[1])));
  if (w < ON) {
    return;
  }
  const s = solve(q);
  const [gp, ga] = [grip(s.pos[J.HAND_R], s.rot[J.HAND_R], kind), axes(s.rot[J.HAND_R], kind)];
  const seat = loadFrame(gp, ga, kind, seatAt(sp, steps));
  const pole = turn(LEFT_POLE);
  // The rifle's handguard held the shoulder forward: let go of, it comes back.
  const rest = rifle ? { ...q, rot: q.rot.slice() } : q;
  if (rifle) {
    rest.rot[J.ARM_L - 1] = [0, 0, 0, 1];
  }
  const sr = rifle ? solve(rest) : s;
  const arm = { ...rest, rot: rest.rot.slice() };
  // In a fist round the battery's lower end (handling()).
  const f = handling(sp, pouchAt(s.pos[J.PELVIS], s.rot[J.PELVIS]), seat, s.pos[J.HAND_L], steps);
  st.carried = f.carry;
  const lean = slant[0] + (slant[1] - slant[0]) * ease(span(sp, steps.taken, steps.brought));
  wield(arm, sr, J.ARM_L, f.at, f.g, turn(elbow), undefined, undefined, [
    Math.sin(lean),
    Math.cos(lean),
  ]);
  let curl = f.curl;
  // The battery in but for its last 12 mm, the hand opens flat and slaps it home (palming()).
  const [tap, flat] = palming(sp, kind);
  if (flat > 0) {
    const slap = palmed(rest, sr, seat[0], seat[1][2], ga[0], tap, turn(strikes), square);
    const over = rifle && flat < 1 ? rolled(arm, slap, flat, turn(TURN_ROUND)) : undefined;
    for (const j of ARM) {
      arm.rot[j] = over ? over.rot[j] : slerp(arm.rot[j], slap.rot[j], flat);
    }
    curl += (1 - FLAT_OPEN - curl) * flat;
  }
  const { open, path, fingers, faces, loose } = PISTOL_HAND;
  const out = rifle ? 0 : ease(span(sp, open[0], open[1]));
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
