import { frame } from '../gait';
import { fetched, pouchAt } from '../pouch';
import {
  axes as gunAxes,
  RIFLE_CURL,
  RIFLE_HOLD,
  RIFLE_TILT,
  LONG_CURL,
  LONG_HOLD,
  grip as gunGrip,
  buttonAt,
  poke,
  tune,
  ease,
  kindOf,
  loadFrame,
  TAP,
  BROUGHT,
  TAKEN,
  screwed,
  span,
  swapOf,
  FLAK_CRADLE,
  FLAK_STEPS,
  flakCradle,
} from '../gun';
import { C, S, BEHIND as BACK } from '../katana';
import { add, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, mul, slerp, solve } from '../rig';
import type { Pose } from '../rig';
import { ID } from '../store';
import { inv } from './constants';
import { CLAW_ROLL } from './fingers';
import {
  CAPSULE_CURL,
  CAPSULE_HOLD,
  CAPSULE_UP,
  FIST,
  KATANA_LEFT,
  KATANA_TILT,
  across,
  along,
  reach,
  shrug,
} from './reach';
import { rotate, wield } from './wield';
import type { BodyState } from './state';

export type Solved = ReturnType<typeof solve>;
export interface Pat {
  w: number;
  tap: number;
}
interface SwordCtx {
  sd: number;
  arm: number;
  eye: Vec3;
  q: Pose;
  s: Solved;
  sw: { at: Vec3; g: Vec3 } | undefined;
  onSword: number;
  keep: (v: Vec3) => Vec3;
  clear: Vec3;
  kq: Pose;
  grip0: Vec3;
  blade0: Vec3;
  fingR: Vec3;
  fingL: Vec3;
}
interface HandCtx {
  sd: number;
  free: number;
  q: Pose;
  s: Solved;
  arm: number;
  eye: Vec3;
  turn: (v: Vec3) => Vec3;
  fu: Vec3 | undefined;
  fc: Vec3;
  fd: Vec3;
  gp: Vec3;
  ga: Vec3[];
  pk: number;
  pat: Pat;
}

/** Both hands on the katana, or the Hunter's right arm on its wrist blades. */
export const wieldSword = (st: BodyState, c: SwordCtx) => {
  const { sd, arm, eye, q, s, sw, onSword, keep, clear, kq, grip0, blade0, fingR, fingL } = c;
  if (st.hunter && sw && onSword > 0.002) {
    // Lead with the wrist. The elbow stays wide so the two blades cross into view.
    const at = add(eye, add(keep(add(sw.at, [0.1, 0.12, -0.14])), clear));
    const held = { ...q, rot: q.rot.slice() };
    reach(held, s, arm, at, keep([1, -0.8, 0.25]));
    const solved = solve(held);
    const forearm = unit(sub(solved.pos[J.HAND_R], solved.pos[J.FOREARM_R]));
    // The back of the wrist rolled well over to the right: the blades lean on their side (the
    // user, 2026-11-23).
    const dorsal = unit(across(keep(CLAW_ROLL), forearm));
    held.rot[J.FOREARM_R] = mul(inv(solved.rot[arm]), frame(dorsal, forearm));
    held.rot[J.HAND_R] = ID;
    for (const k of [arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], onSword);
    }
  } else if (sw && onSword > 0.002) {
    // Both hands round the grip, the left one BACK behind the right, the wrists straight.
    const at = along(grip0, blade0, sd > 0 ? 0 : -BACK);
    const held = { ...q, rot: q.rot.slice() };
    held.rot[arm - 1] = kq.rot[arm - 1];
    wield(
      held,
      s,
      arm,
      at,
      blade0,
      keep([0.5 * sd, -1, -0.35]),
      sd > 0 ? fingR : fingL,
      sd > 0 ? FIST : KATANA_LEFT,
      sd > 0 ? [S, C] : KATANA_TILT,
      sd < 0,
    );
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], onSword);
    }
  }
};

/**
 * How the left hand carries the flak shotgun's two shells and pushes them home (the user,
 * 2026-12-01): the fingers laid along them toward the chambers, turned `yaw` radians across them
 * to the right; the palm on their upper left (turned `tilt` from facing right toward facing down),
 * the back of the hand to the eye; the wrist bent, the forearm coming from the left and below, so
 * that it stays off the open breech. Its grip point `d` from the middle of their heads along the
 * palm's normal and `a` along the fingers; `hold` its reach and palm (wield()); how far the fingers
 * close; and how far the hand draws back off the shells once they are home.
 */
export const FLAK_PUSH = {
  yaw: 0,
  rise: 0.5,
  tilt: 0.65,
  d: 0.032,
  a: -0.06,
  hold: [0.08, 0.02],
  curl: 0,
  away: [0.08, 0.04, 0],
  come: [0, 0.06],
};

/** The left hand on the flak shotgun's shells whose heads' middle is `foot`, axes [right, up, forward into the chambers]: its grip point, the fingers' way and the palm's normal. */
const flakPush = (foot: Vec3, [r, up, fw]: Vec3[]): { at: Vec3; f: Vec3; n: Vec3 } => {
  const { yaw, rise, tilt, d, a } = FLAK_PUSH;
  const f = unit(
    [0, 1, 2].map(
      i => fw[i] * Math.cos(yaw) * Math.cos(rise) + r[i] * Math.sin(yaw) + up[i] * Math.sin(rise),
    ) as Vec3,
  );
  const n = unit(
    across([0, 1, 2].map(i => r[i] * Math.cos(tilt) - up[i] * Math.sin(tilt)) as Vec3, f),
  );
  return { at: along(along(foot, f, a), n, -d), f, n };
};

/**
 * The left arm of `q` put to hold the hand at `at`, its fingers along `f` and its palm toward `n`
 * (world): the wrist where wield() would put it (FLAK_PUSH.hold), the elbow toward `pole`, and the
 * hand turned on the forearm, the wrist bent as it must.
 */
const pushWith = (q: Pose, at: Vec3, f: Vec3, n: Vec3, pole: Vec3) => {
  const [far, palm] = FLAK_PUSH.hold;
  reach(q, solve(q), J.ARM_L, along(along(at, f, -far), n, -palm), pole);
  q.rot[J.HAND_L] = mul(inv(solve(q).rot[J.FOREARM_L]), frame(n, f));
};

/** The left hand's weapon work: the front grip, the battery, the capsule and the button. */
export const leftHand = (st: BodyState, c: HandCtx) => {
  const { sd, free, q, s, arm, eye, turn, fu, fc, fd, gp, ga, pk, pat } = c;
  // The rail gun takes the left hand too, on its front grip, the elbow down and out; the
  // rifle's handguard lies in its palm, a cup (RIFLE_HOLD).
  const two =
    sd < 0 &&
    !st.ninja &&
    ((st.me?.railed && !st.hunter) ||
      (st.me?.rifled && !st.hunter) ||
      st.me?.flaked ||
      st.harpoonDraw)
      ? st.w.gun * free
      : 0;
  if (two > 0.002) {
    const held = { ...q, rot: q.rot.slice() };
    if (fu) {
      shrug(held, s, arm, add(eye, turn(fc)));
    }
    wield(
      held,
      s,
      arm,
      add(eye, turn(fc)),
      unit(turn(fd)),
      turn([-0.5, -1, -0.35]),
      fu && turn(fu),
      // The Hunter's harpoon keeps the fist it had.
      fu ? RIFLE_HOLD : st.hunter ? FIST : LONG_HOLD,
      fu ? RIFLE_TILT : undefined,
      false,
      !!fu,
    );
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], two);
    }
    st.curls[0] +=
      ((fu ? (st.me?.flaked ? FLAK_CRADLE.curl : RIFLE_CURL) : st.hunter ? 0.9 : LONG_CURL) -
        st.curls[0]) *
      two;
  }
  if (sd < 0) {
    st.cupping = fu ? two : 0;
  }
  // In a swap the left hand brings the new battery up under the grip, or takes the capsule
  // off the top and screws the new one on.
  const sp = st.me ? swapOf(st.me) : -1;
  const rail = !!st.me?.railed;
  // The flak shotgun's shells pushed home, the hand goes back to the fore-end to shut it.
  const fl = !!st.me?.flaked;
  const onLoad =
    sd < 0 && !st.ninja && !st.harpoonDraw && sp >= 0
      ? st.w.gun *
        free *
        (rail
          ? ease(span(sp, 0.34, 0.46)) * (1 - ease(span(sp, 0.88, 0.96)))
          : ease(span(sp, BROUGHT - 0.03, BROUGHT)) *
            (1 -
              ease(
                fl
                  ? span(sp, FLAK_STEPS.home + 0.03, FLAK_STEPS.shut - 0.08)
                  : span(sp, TAP + 0.03, 0.9),
              )))
      : 0;
  // The gun's or the rifle's new battery from the pouch on the left hip (the user, 2026-11-09):
  // the hand off the gun down to it, into it and the battery out, then up with it under the
  // grip, where the gun takes it (above BROUGHT). The battery is drawn in the hand (carried).
  // The flak shotgun's hand keeps the shells until it has them at the breech (+(sp < BROUGHT)),
  // as onLoad takes it over: half off both, it went back toward the fore-end through the barrels.
  const fetch =
    sd < 0 && !st.ninja && !st.harpoonDraw && sp >= 0 && !rail
      ? st.w.gun *
        free *
        ease(span(sp, 0.12, 0.2)) *
        (fl ? +(sp < BROUGHT) : 1 - ease(span(sp, BROUGHT - 0.03, BROUGHT)))
      : 0;
  if (sd < 0) {
    st.carried = undefined;
  }
  if (fetch > 0.002 && st.me) {
    const [foot, ax] = loadFrame(gp, ga, kindOf(st.me), BROUGHT);
    const f = fetched(
      sp,
      pouchAt(s.pos[J.PELVIS], s.rot[J.PELVIS]),
      [add(eye, turn(foot)), ax.map(turn)],
      add(eye, turn(along(gp, ga[1], -0.12))),
    );
    // The flak shotgun's shells come to the breech from behind it and its left (FLAK_PUSH.come,
    // metres at most), not down onto its open barrels nor up through its action.
    if (st.me.flaked && f.carry) {
      const k = Math.sin(Math.PI * ease(span(sp, TAKEN, BROUGHT))) ** 0.5;
      const [back, left] = FLAK_PUSH.come;
      f.carry = [
        along(along(f.carry[0], f.carry[1][2], -back * k), turn(ga[0]), -left * k),
        f.carry[1],
      ];
    }
    st.carried = f.carry;
    const held = { ...q, rot: q.rot.slice() };
    // Out of the pouch the flak shotgun's shells lie along the fingers, the palm on them. The
    // carried frame's second axis is their down (fetched(): forward × right).
    const push =
      st.me.flaked && f.carry
        ? flakPush(f.carry[0], [f.carry[1][0], mix([0, 0, 0], f.carry[1][1], -1), f.carry[1][2]])
        : undefined;
    if (push) {
      pushWith(held, push.at, push.f, push.n, turn([-0.5, -1, -0.35]));
    } else {
      wield(held, s, arm, f.at, f.g, turn([-0.5, -1, -0.35]));
    }
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], fetch);
    }
    st.curls[0] += ((push ? FLAK_PUSH.curl : f.curl) - st.curls[0]) * fetch;
    st.cupping *= 1 - fetch;
  }
  if (onLoad > 0.002) {
    // On the new battery or capsule, which comes with the hand. The capsule is held round its
    // side, the wrist turning about it as it screws it in.
    const [foot, [ra, su, up]] = loadFrame(
      gp,
      ga,
      st.me ? kindOf(st.me) : 0,
      Math.max(sp, rail ? 0.42 : 0.4),
    );
    // The battery in but for its last 12 mm, held there a moment; then the palm drops 12 cm off
    // it and slaps it home at TAP, faster and faster (the user, 2026-11-09).
    // The flak shotgun's shells are pushed in by the hand laid along them: no slap.
    const tap = fl
      ? 0
      : 0.12 *
        (sp < TAP - 0.04 ? ease(span(sp, 0.64, TAP - 0.04)) : 1 - span(sp, TAP - 0.04, TAP) ** 3);
    const push = fl ? flakPush(foot, [ra, su, up]) : undefined;
    // The shells home, the hand draws back off them, out to the gun's left, down and back
    // (FLAK_PUSH.away, metres), so that it goes round the barrels to the fore-end.
    const off = push ? ease(span(sp, FLAK_STEPS.home, FLAK_STEPS.home + 0.05)) : 0;
    const [left, down, back] = FLAK_PUSH.away;
    const mid = push
      ? along(along(along(push.at, ra, -left * off), su, -down * off), up, -back * off)
      : ([0, 1, 2].map(i => foot[i] + up[i] * (rail ? CAPSULE_UP : -0.01 - tap)) as Vec3);
    let fing: Vec3 | undefined;
    if (rail) {
      // From the capsule's axis out to its left, turned with the wrist.
      const o = rotate(mix([0, 0, 0], ga[0], -1), mix([0, 0, 0], up, screwed(sp)[1]));
      fing = turn(mix([0, 0, 0], o, -1));
    }
    const held = { ...q, rot: q.rot.slice() };
    if (fing) {
      shrug(held, s, arm, add(eye, turn(mid)));
    }
    if (push) {
      pushWith(held, add(eye, turn(mid)), turn(push.f), turn(push.n), turn([-0.5, -1, -0.35]));
    } else {
      wield(
        held,
        s,
        arm,
        add(eye, turn(mid)),
        unit(turn(up)),
        turn([-0.5, -1, -0.35]),
        fing,
        rail ? CAPSULE_HOLD : FIST,
        undefined,
        false,
        rail,
      );
    }
    // The battery in, the hand lets go of it and opens flat, the palm up to its foot, the
    // fingers along the gun, to slap it home with the palm (the user, 2026-11-09).
    // The battery in, the hand lets go of it and opens flat to slap it home (below).
    const flat = rail || fl ? 0 : ease(span(sp, 0.6, 0.64));
    [pat.w, pat.tap] = [onLoad * flat, tap];
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], onLoad);
    }
    st.curls[0] +=
      ((rail ? CAPSULE_CURL : fl ? FLAK_PUSH.curl : 0.9) - 0.85 * flat - st.curls[0]) * onLoad;
    st.cupping *= 1 - onLoad;
  }
  // Each weapon comes on its own way (the user, 2026-11-09): the left index presses the laser
  // rifle's button, the hand off its front grip, flat, the index out, and back; the right thumb
  // presses the plasma gun's and the katana's (draw()); the left hand turns the rail gun's
  // capsule (below).
  const pw =
    sd < 0 && st.me && sp < 0 && pk == 3 ? poke(st.since, st.pressOf(pk)) * st.w.gun * free : 0;
  // The rail gun's capsule: the left hand off the front grip onto its side, turning it a
  // quarter of a turn with the wrist, as it screws a new one in, and back.
  const tw =
    sd < 0 && st.me && sp < 0 && pk == 2 ? poke(st.since, st.pressOf(2)) * st.w.gun * free : 0;
  if (tw > 0.002) {
    const th = tune(st.since, st.pressOf(2));
    const [foot, [, , up]] = loadFrame(gp, ga, 2, -1, 1, 0, th);
    const mid = [0, 1, 2].map(i => foot[i] + up[i] * CAPSULE_UP) as Vec3;
    const o = rotate(mix([0, 0, 0], ga[0], -1), mix([0, 0, 0], up, th));
    const held = { ...q, rot: q.rot.slice() };
    shrug(held, s, arm, add(eye, turn(mid)));
    wield(
      held,
      s,
      arm,
      add(eye, turn(mid)),
      unit(turn(up)),
      turn([-0.5, -1, -0.35]),
      turn(mix([0, 0, 0], o, -1)),
      CAPSULE_HOLD,
      undefined,
      false,
      true,
    );
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], tw);
    }
    st.curls[0] += (CAPSULE_CURL - st.curls[0]) * tw;
  }
  if (sd < 0) {
    st.pointing = pw;
    st.cupping *= 1 - pw;
  }
  if (pw > 0.002) {
    // The gun's model frame in the world, from the holster.
    const [bat, bax]: [Vec3, Vec3[]] = [add(eye, turn(gp)), ga.map(turn)];
    const [b, n] = buttonAt(pk, bat, bax);
    // The index level with the gun, into the button, the thumb back toward the player: the hand
    // flat, its back up (the user, 2026-11-09).
    const into = unit(across(mix([0, 0, 0], n, -1), bax[1]));
    const g = unit(across(mix([0, 0, 0], bax[2], -1), into));
    const sid = unit(along(into, g, -S));
    const fing = along(mix([0, 0, 0], g, S), sid, C);
    const th = along(mix([0, 0, 0], g, C), sid, -S);
    const held = { ...q, rot: q.rot.slice() };
    wield(held, s, arm, along(along(b, fing, -0.1), th, -0.034), g, turn([-0.5, -1, -0.35]), into);
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], pw);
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
  if (!st.me?.flaked || st.hunter || st.harpoonDraw || st.cupping < 0.002) {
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
    turn([-0.5, -1, -0.35]),
    u,
    RIFLE_HOLD,
    RIFLE_TILT,
    false,
    true,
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
  if (pat.w > 0.002 && st.me) {
    const r = solve(q);
    const ax = gunAxes(r.rot[J.HAND_R], st.hunter ? 0 : kindOf(st.me));
    const [foot, [, , up]] = loadFrame(
      gunGrip(r.pos[J.HAND_R], r.rot[J.HAND_R], st.hunter ? 0 : kindOf(st.me)),
      ax,
      kindOf(st.me),
      Math.max(swapOf(st.me), 0.4),
    );
    // The hand straight on the forearm (the user, 2026-11-09): the fingers carry on its line, the
    // palm turned up the battery as far as that allows; the wrist set again from the forearm.
    const slap = { ...q, rot: q.rot.slice() };
    let d = unit(across(ax[0], up));
    let x = up;
    for (let k = 0; k < 3; k++) {
      const palm = along(along(foot, up, -pat.tap), d, -0.05);
      reach(slap, r, J.ARM_L, along(palm, x, -0.012), turn([-0.5, -1, -0.35]));
      const t = solve(slap);
      d = unit(sub(t.pos[J.HAND_L], t.pos[J.FOREARM_L]));
      x = unit(across(up, d));
    }
    // The wrist bent a little, half the way to the fingers square to the battery, so that the
    // palm meets it flat and the hand still reads along the arm (the user, 2026-11-09).
    const f = unit(mix(d, unit(across(d, up)), 0.5));
    const xf = unit(across(up, f));
    reach(
      slap,
      r,
      J.ARM_L,
      along(along(along(foot, up, -pat.tap), f, -0.05), xf, -0.012),
      turn([-0.5, -1, -0.35]),
    );
    slap.rot[J.HAND_L] = mul(inv(solve(slap).rot[J.FOREARM_L]), frame(xf, f));
    for (const k of [J.ARM_L - 1, J.ARM_L, J.FOREARM_L, J.HAND_L]) {
      q.rot[k] = slerp(q.rot[k], slap.rot[k], pat.w);
    }
  }
};
