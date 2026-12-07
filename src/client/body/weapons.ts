import { smooth } from '../duel/clinch';
import { NEARER } from '../duel/own';
import type { Hold } from '../duel/own';
import { frame } from '../gait/maths';
import { wristEnds } from '../katana/wrist';
import { axes as gunAxes, grip as gunGrip, loadFrame, swapOf } from '../gun/reload';
import { RIFLE_HOLD } from '../gun/rifle';
import { kindOf } from '../gun/kinds';
import { FLAK_CRADLE, flakCradle } from '../gun/flak';
import { C, S, BEHIND as BACK } from '../katana/constants';
import { add, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, mul, slerp, solve } from '../rig';
import type { Pose } from '../rig';
import { ID } from '../render/store';
import { inv } from './constants';
import { CLAW_ROLL } from './fingers';
import { FIST, KATANA_LEFT, KATANA_TILT, across, along, reach, shrug } from './reach';
import { wield } from './wield';
import type { BodyState } from './state';
import type { Pat, Solved } from './left-hand';
import { LEFT_POLE, ON, SEEN } from './data/left-hand';
import {
  BLADES_LEAD,
  BLADES_MEET,
  BLADES_POLE,
  SLAP_BEND,
  SLAP_PALM,
  SLAP_PASSES,
  SLAP_SKIN,
  SWORD_POLE_X,
  SWORD_POLE_Y,
  SWORD_POLE_Z,
} from './data/weapons';

// The left hand's weapon work (leftHand(), FLAK_PUSH, flakPush(), pushWith()) lives in left-hand.ts.
export * from './left-hand';

interface SwordCtx {
  sd: number;
  arm: number;
  eye: Vec3;
  q: Pose;
  s: Solved;
  sw: Hold | undefined;
  onSword: number;
  keep: (v: Vec3) => Vec3;
  clear: Vec3;
  kq: Pose;
  grip0: Vec3;
  blade0: Vec3;
  /** The way the fingers point, the wrists straight (clasp()); in a saber lock the wrists give, and the blade stays on the foe's. */
  fingR?: Vec3;
  fingL?: Vec3;
}

/** Both hands on the katana, or the Hunter's right arm on its wrist blades. */
export const wieldSword = (st: BodyState, c: SwordCtx) => {
  const { sd, arm, eye, q, s, sw, onSword, keep, clear, kq, grip0, blade0, fingR, fingL } = c;
  if (st.hunter && sw && onSword > ON) {
    // Lead with the wrist. The elbow stays wide so the two blades cross into view.
    const at = add(eye, add(keep(add(sw.at, BLADES_LEAD)), clear));
    const held = { ...q, rot: q.rot.slice() };
    const hold = (to: Vec3) => {
      reach(held, s, arm, to, keep(BLADES_POLE));
      const solved = solve(held);
      const forearm = unit(sub(solved.pos[J.HAND_R], solved.pos[J.FOREARM_R]));
      // The back of the wrist rolled well over to the right: the blades lean on their side (the
      // user, 2026-11-23).
      const dorsal = unit(across(keep(CLAW_ROLL), forearm));
      held.rot[J.FOREARM_R] = mul(inv(solved.rot[arm]), frame(dorsal, forearm));
      held.rot[J.HAND_R] = ID;
    };
    hold(at);
    if (sw.meet) {
      // In a saber lock his blades are on the foe's, as the eye sees them (NEARER).
      const cross = along(eye, keep(sw.meet), NEARER);
      let to = at;
      for (let n = 0; n < 2; n++) {
        const now = solve(held);
        const [root, point] = wristEnds(now.pos[J.HAND_R], now.rot[J.FOREARM_R]);
        to = mix(to, add(to, sub(cross, mix(root, point, BLADES_MEET))), smooth(st.clinch.w));
        hold(to);
      }
    }
    for (const k of [arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], onSword);
    }
  } else if (sw && onSword > ON) {
    // Both hands round the grip, the left one BACK behind the right, the wrists straight.
    const at = along(grip0, blade0, sd > 0 ? 0 : -BACK);
    const held = { ...q, rot: q.rot.slice() };
    held.rot[arm - 1] = sw.meet ? held.rot[arm - 1] : kq.rot[arm - 1];
    wield(
      held,
      s,
      arm,
      at,
      blade0,
      keep([SWORD_POLE_X * sd, SWORD_POLE_Y, SWORD_POLE_Z]),
      sd > 0 ? fingR : fingL,
      sd > 0 ? FIST : KATANA_LEFT,
      sd > 0 ? [S, C] : KATANA_TILT,
      sd < 0,
      !!sw.meet,
    );
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], onSword);
    }
  }
};

/**
 * The left hand put back on the flak shotgun's fore-end where the right hand really holds the gun,
 * once it is posed (leftHand() comes first, from where the gun is meant to be): kicked back by a
 * shot, the gun stops short of that where the right arm folds, and the hand went into the wood
 * (flak.reload.test.ts). Weighed as the hand cups the fore-end (`cupping`).
 */
export const cradled = (st: BodyState, q: Pose, turn: (v: Vec3) => Vec3) => {
  if (!st.me?.flaked || st.hunter || st.harpoonDraw || st.cupping < ON) {
    return;
  }
  const r = solve(q);
  const [at, d, u] = flakCradle(
    gunGrip(r.pos[J.HAND_R], r.rot[J.HAND_R], 4),
    gunAxes(r.rot[J.HAND_R], 4),
    swapOf(st.me),
  );
  const held = { ...q, rot: q.rot.slice() };
  shrug(held, r, J.ARM_L, at);
  wield(
    held,
    r,
    J.ARM_L,
    at,
    unit(d),
    turn(LEFT_POLE),
    u,
    RIFLE_HOLD,
    FLAK_CRADLE.tilt,
    false,
    true,
    FLAK_CRADLE.down,
  );
  for (const k of [J.ARM_L - 1, J.ARM_L, J.FOREARM_L, J.HAND_L]) {
    q.rot[k] = slerp(q.rot[k], held.rot[k], st.cupping);
  }
};

/** The slap of the left hand on the gun's battery, once the right hand has the gun. */
export const slapped = (st: BodyState, q: Pose, turn: (v: Vec3) => Vec3, pat: Pat) => {
  // The slap, once the right hand has the gun (the user, 2026-11-09: the hand flat, the palm
  // striking the battery): on the battery as drawn, the palm's middle 5 cm along the fingers from
  // the wrist and its skin on the foot at TAP; the left hand's x, its palm side, up the battery.
  if (pat.w > ON && st.me) {
    const r = solve(q);
    const ax = gunAxes(r.rot[J.HAND_R], st.hunter ? 0 : kindOf(st.me));
    const [foot, [, , up]] = loadFrame(
      gunGrip(r.pos[J.HAND_R], r.rot[J.HAND_R], st.hunter ? 0 : kindOf(st.me)),
      ax,
      kindOf(st.me),
      Math.max(swapOf(st.me), SEEN),
    );
    // The hand straight on the forearm (the user, 2026-11-09): the fingers carry on its line, the
    // palm turned up the battery as far as that allows; the wrist set again from the forearm.
    const slap = { ...q, rot: q.rot.slice() };
    let d = unit(across(ax[0], up));
    let x = up;
    for (let k = 0; k < SLAP_PASSES; k++) {
      const palm = along(along(foot, up, -pat.tap), d, -SLAP_PALM);
      reach(slap, r, J.ARM_L, along(palm, x, -SLAP_SKIN), turn(LEFT_POLE));
      const t = solve(slap);
      d = unit(sub(t.pos[J.HAND_L], t.pos[J.FOREARM_L]));
      x = unit(across(up, d));
    }
    // The wrist bent a little, half the way to the fingers square to the battery, so that the
    // palm meets it flat and the hand still reads along the arm (the user, 2026-11-09).
    const f = unit(mix(d, unit(across(d, up)), SLAP_BEND));
    const xf = unit(across(up, f));
    reach(
      slap,
      r,
      J.ARM_L,
      along(along(along(foot, up, -pat.tap), f, -SLAP_PALM), xf, -SLAP_SKIN),
      turn(LEFT_POLE),
    );
    slap.rot[J.HAND_L] = mul(inv(solve(slap).rot[J.FOREARM_L]), frame(xf, f));
    for (const k of [J.ARM_L - 1, J.ARM_L, J.FOREARM_L, J.HAND_L]) {
      q.rot[k] = slerp(q.rot[k], slap.rot[k], pat.w);
    }
  }
};
