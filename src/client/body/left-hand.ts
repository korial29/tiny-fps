// The left hand's weapon work in first person, moved out of weapons.ts: the front grip, the
// battery, the capsule, the button and the flak shotgun's shells. No DOM.
import { frame } from '../gait/maths';
import { fetched, pouchAt } from '../soldier/pouch';
import { RIFLE_CURL, RIFLE_HOLD, RIFLE_TILT } from '../gun/rifle';
import { LONG_CURL, LONG_HOLD, kindOf } from '../gun/kinds';
import { buttonAt, poke, tune, loadFrame, TAP, BROUGHT, screwed, swapOf } from '../gun/reload';
import { ease, span } from '../shape/ease';
import { FLAK_CRADLE, FLAK_FETCH, FLAK_STEPS } from '../gun/flak';
import { C, S } from '../katana/constants';
import { add, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, REST, axis, mul, slerp, solve } from '../rig';
import type { Pose } from '../rig';
import { inv } from './constants';
import { FLAK_PINCH, flakCarry, flakGrip, flakHung } from './flak-hand';
import {
  CAPSULE_CURL,
  CAPSULE_HOLD,
  CAPSULE_UP,
  FIST,
  across,
  along,
  reach,
  shrug,
  twist,
} from './reach';
import { kin, pistolSwaps, rifleSwaps } from './reload-view';
import { rotate, wield } from './wield';
import type { BodyState } from './state';
import {
  BATTERY_CURL,
  DROP,
  FETCH,
  FETCH_BACK,
  FLAK_OFF,
  FLAK_PUSH,
  FLAT,
  FLAT_OPEN,
  HARPOON_CURL,
  HARPOON_LOCK,
  LEFT_POLE,
  LET_GO,
  OFF_FROM,
  OFF_TO,
  ON,
  ONTO,
  PRESS_BACK,
  PRESS_SIDE,
  RAIL_OFF,
  RAIL_ON,
  SEEN,
  SEEN_RAIL,
  SLAP,
  SLAP_FROM,
  SLAP_SHARP,
  SLAP_TO,
  UNDER,
} from './data/left-hand';

// The names importers take from here.
export { FLAK_PUSH } from './data/left-hand';

export type Solved = ReturnType<typeof solve>;
export interface Pat {
  w: number;
  tap: number;
  /** How free the left hand is for the pistol's or the rifle's swap, posed later (swapHand()). */
  free: number;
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
  /** How far the hand is off the flak shotgun's fore-end (handOff()). */
  hung: number;
}

/**
 * The left hand on the flak shotgun's shells whose heads' middle is `foot`: its grip point, the
 * fingers' way and the palm's normal, with `view` from the view's space to the shells' own.
 */
export const flakPush = (
  foot: Vec3,
  view: (v: Vec3) => Vec3 = v => v,
): { at: Vec3; f: Vec3; n: Vec3 } => {
  const { d, a } = FLAK_PUSH;
  const f = unit(view(FLAK_PUSH.view[0]));
  const n = unit(across(view(FLAK_PUSH.view[1]), f));
  return { at: along(along(foot, f, a), n, -d), f, n };
};

/**
 * The left arm of `q` put to hold the hand at `at`, its fingers along `f` and its palm toward `n`
 * (world): the wrist where wield() would put it (FLAK_PUSH.hold), the elbow toward `pole`, and the
 * hand turned on the forearm, the wrist bent as it must.
 */
export const pushWith = (q: Pose, at: Vec3, f: Vec3, n: Vec3, pole: Vec3) => {
  const [far, palm] = FLAK_PUSH.hold;
  reach(q, solve(q), J.ARM_L, along(along(at, f, -far), n, -palm), pole);
  q.rot[J.HAND_L] = mul(inv(solve(q).rot[J.FOREARM_L]), frame(n, f));
};

/** pushWith() with the elbow toward `pole` (world): the hand's turn about the forearm is the forearm's, as an arm's is. */
export const holdWith = (q: Pose, { at, f, n }: { at: Vec3; f: Vec3; n: Vec3 }, pole: Vec3) => {
  pushWith(q, at, f, n, pole);
  const bone = unit(REST[J.HAND_L]);
  const own = axis(bone, twist(q.rot[J.HAND_L], bone));
  q.rot[J.FOREARM_L] = mul(q.rot[J.FOREARM_L], own);
  q.rot[J.HAND_L] = mul(inv(own), q.rot[J.HAND_L]);
};

/** holdWith() for the own hand round the flak shotgun's shells. */
const holdShells = (q: Pose, on: { at: Vec3; f: Vec3; n: Vec3 }, turn: (v: Vec3) => Vec3) =>
  holdWith(q, on, turn(FLAK_PINCH.pole));

/**
 * Keeps the forearm of arm `j` of `q` from turning over as wield() laid it: the palm is up under the
 * harpoon, nearly half a turn from the elbow's hinge, and the half of that turn the forearm takes
 * jumped from one way round to the other (half a turn in a frame) where it passed it, at every
 * stride of a walk looking down. It goes on the way it was going.
 */
const unwrung = (q: Pose, j: number) => {
  const bone = unit(REST[j + 2]);
  if (twist(q.rot[j + 2], bone) > 0) {
    q.rot[j + 1] = mul(q.rot[j + 1], axis(bone, -Math.PI));
    q.rot[j + 2] = mul(axis(bone, Math.PI), q.rot[j + 2]);
  }
};

/** The left hand's weapon work: the front grip, the battery, the capsule and the button. */
export const leftHand = (st: BodyState, c: HandCtx) => {
  const { sd, free, q, s, arm, eye, turn, fu, fd, gp, ga, pk, pat, hung } = c;
  const fc = hung ? flakHung(c.fc, hung) : c.fc;
  // The ninja's weapons have their own hands, but for his crossbow, held as the rifle.
  const thrown = st.ninja && !st.me?.crossbow;
  // The rail gun takes the left hand too, on its front grip, the elbow down and out; the
  // rifle's handguard lies in its palm, a cup (RIFLE_HOLD).
  const two =
    sd < 0 &&
    !thrown &&
    ((st.me?.railed && !st.hunter) ||
      (st.me?.rifled && !st.hunter) ||
      st.me?.flaked ||
      st.me?.rocketed ||
      st.harpoonDraw)
      ? st.w.gun * free
      : 0;
  if (two > ON) {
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
      turn(LEFT_POLE),
      fu && turn(fu),
      // The Hunter's harpoon keeps the fist it had.
      fu ? RIFLE_HOLD : st.hunter ? FIST : LONG_HOLD,
      fu ? (st.me?.flaked ? FLAK_CRADLE.tilt : RIFLE_TILT) : undefined,
      false,
      // The rocket launcher's front grip is far too, low on the right.
      !!fu || !!st.me?.rocketed,
      st.me?.flaked ? FLAK_CRADLE.down : 0,
      st.harpoonDraw ? HARPOON_LOCK : undefined,
    );
    if (st.harpoonDraw) {
      unwrung(held, arm);
    }
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], two);
    }
    st.curls[0] +=
      ((fu
        ? st.me?.flaked
          ? FLAK_CRADLE.curl
          : RIFLE_CURL
        : st.hunter
          ? HARPOON_CURL
          : LONG_CURL) -
        st.curls[0]) *
      two;
  }
  if (sd < 0) {
    st.cupping = fu ? two * (1 - hung) : 0;
  }
  // In a swap the left hand brings the new battery up under the grip, or takes the capsule
  // off the top and screws the new one on.
  const sp = st.me ? swapOf(st.me, kin(st)) : -1;
  const rail = !!st.me?.railed;
  if (sd < 0 && sp >= 0 && (pistolSwaps(st) || rifleSwaps(st))) {
    // The pistol's and the rifle's swaps have their own hand, once the right one has the gun (swap-hand.ts).
    st.carried = undefined;
    st.pointing = 0;
    pat.free = st.w.gun * free;
    return;
  }
  // The flak shotgun's shells pushed home, the hand goes back to the fore-end to shut it.
  const fl = !!st.me?.flaked;
  const onLoad =
    sd < 0 && !thrown && !st.harpoonDraw && sp >= 0
      ? st.w.gun *
        free *
        (rail
          ? ease(span(sp, RAIL_ON[0], RAIL_ON[1])) * (1 - ease(span(sp, RAIL_OFF[0], RAIL_OFF[1])))
          : // The flak shotgun's hand takes over from fetch's at BROUGHT itself, where the two
            // agree: before it fetch's shells are still off the chambers (FLAK_PINCH.come).
            (fl ? +(sp >= FLAK_STEPS.brought) : ease(span(sp, BROUGHT - ONTO, BROUGHT))) *
            (1 -
              ease(
                fl
                  ? span(sp, FLAK_STEPS.home + FLAK_OFF, FLAK_STEPS.flick)
                  : span(sp, TAP + OFF_FROM, OFF_TO),
              )))
      : 0;
  // The gun's or the rifle's new battery from the pouch on the left hip (the user, 2026-11-09):
  // the hand off the gun down to it, into it and the battery out, then up with it under the
  // grip, where the gun takes it (above BROUGHT). The battery is drawn in the hand (carried).
  // The flak shotgun's hand keeps the shells until it has them at the breech (+(sp < BROUGHT)),
  // as onLoad takes it over: half off both, it went back toward the fore-end through the barrels.
  const fetch =
    sd < 0 && !thrown && !st.harpoonDraw && sp >= 0 && !rail
      ? st.w.gun *
        free *
        ease(fl ? span(sp, FLAK_STEPS.drop, FLAK_STEPS.open) : span(sp, FETCH[0], FETCH[1])) *
        (fl ? +(sp < FLAK_STEPS.brought) : 1 - ease(span(sp, BROUGHT - ONTO, BROUGHT)))
      : 0;
  if (sd < 0) {
    st.carried = undefined;
  }
  if (fetch > ON && st.me) {
    const [foot, ax] = loadFrame(gp, ga, kindOf(st.me), fl ? FLAK_STEPS.brought : BROUGHT);
    const f = fetched(
      sp,
      pouchAt(s.pos[J.PELVIS], s.rot[J.PELVIS]),
      [add(eye, turn(foot)), ax.map(turn)],
      add(eye, turn(along(gp, ga[1], -FETCH_BACK))),
      fl ? FLAK_FETCH : undefined,
    );
    // The flak shotgun's shells come in from the left of the view, over its open breech.
    if (st.me.flaked && f.carry) {
      f.carry = [flakCarry(sp, f.inside, add(eye, turn(foot)), turn), f.carry[1]];
    }
    // Out of the pouch the flak shotgun's shells are held in the hand (flakGrip()): turned off the
    // chambers' line on the way and lined up by the wrist, floating with it.
    const push = st.me.flaked && f.carry ? flakGrip(f.carry[0], ax.map(turn), sp, turn) : undefined;
    st.carried = push ? push.shells : f.carry;
    const held = { ...q, rot: q.rot.slice() };
    if (push) {
      holdShells(held, push, turn);
    } else {
      wield(held, s, arm, f.at, f.g, turn(LEFT_POLE));
    }
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], fetch);
    }
    st.curls[0] += ((push ? push.curl : f.curl) - st.curls[0]) * fetch;
    st.cupping *= 1 - fetch;
  }
  if (onLoad > ON) {
    // On the new battery or capsule, which comes with the hand. The capsule is held round its
    // side, the wrist turning about it as it screws it in.
    const [foot, [ra, su, up]] = loadFrame(
      gp,
      ga,
      st.me ? kindOf(st.me) : 0,
      Math.max(sp, rail ? SEEN_RAIL : SEEN),
    );
    // The battery in but for its last 12 mm, then slapped home (SLAP).
    // The flak shotgun's shells are pushed in by the hand that holds them (flakGrip()): no slap.
    const tap = fl
      ? 0
      : SLAP *
        (sp < TAP - SLAP_TO
          ? ease(span(sp, SLAP_FROM, TAP - SLAP_TO))
          : 1 - span(sp, TAP - SLAP_TO, TAP) ** SLAP_SHARP);
    const push = fl ? flakGrip(foot, [ra, su, up], sp) : undefined;
    // The shells home, the hand draws back off them, out to the gun's left, down and back
    // (FLAK_PINCH.away, metres), so that it goes round the barrels to the fore-end: out to the
    // left and back first, off the heads, and only then down, past the action's side.
    const off = push ? ease(span(sp, FLAK_STEPS.home, FLAK_STEPS.home + LET_GO)) : 0;
    const drop = push ? ease(span(sp, FLAK_STEPS.home + DROP[0], FLAK_STEPS.home + DROP[1])) : 0;
    const [left, down, back] = FLAK_PINCH.away;
    const mid = push
      ? along(along(along(push.at, ra, -left * off), su, -down * drop), up, -back * off)
      : ([0, 1, 2].map(i => foot[i] + up[i] * (rail ? CAPSULE_UP : -UNDER - tap)) as Vec3);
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
      holdShells(held, { at: add(eye, turn(mid)), f: turn(push.f), n: turn(push.n) }, turn);
    } else {
      wield(
        held,
        s,
        arm,
        add(eye, turn(mid)),
        unit(turn(up)),
        turn(LEFT_POLE),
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
    const flat = rail || fl ? 0 : ease(span(sp, FLAT[0], FLAT[1]));
    [pat.w, pat.tap] = [onLoad * flat, tap];
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], onLoad);
    }
    st.curls[0] +=
      ((rail ? CAPSULE_CURL : push ? push.curl : BATTERY_CURL) - FLAT_OPEN * flat - st.curls[0]) *
      onLoad;
    st.cupping *= 1 - onLoad;
  }
  // Each weapon comes on its own way (the user, 2026-11-09): the left index presses the laser
  // rifle's button, the hand off its front grip, flat, the index out, and back; the right thumb
  // presses the plasma gun's and the katana's (draw()); the left hand turns the rail gun's
  // capsule (below). The crossbow has no button.
  const pw =
    sd < 0 && st.me && !st.me.crossbow && sp < 0 && pk == 3
      ? poke(st.since, st.pressOf(pk)) * st.w.gun * free
      : 0;
  // The rail gun's capsule: the left hand off the front grip onto its side, turning it a
  // quarter of a turn with the wrist, as it screws a new one in, and back.
  const tw =
    sd < 0 && st.me && sp < 0 && pk == 2 ? poke(st.since, st.pressOf(2)) * st.w.gun * free : 0;
  if (tw > ON) {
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
      turn(LEFT_POLE),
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
  if (pw > ON) {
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
    wield(
      held,
      s,
      arm,
      along(along(b, fing, -PRESS_BACK), th, -PRESS_SIDE),
      g,
      turn(LEFT_POLE),
      into,
    );
    for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], pw);
    }
  }
};
