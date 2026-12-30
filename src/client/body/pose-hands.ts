import { VIEW_APART, VIEW_LOW, VIEW_NEAR } from '../clip/vault';
import { BLOW } from '../../shared/constants/health';
import { TAU, speedOf } from '../../shared/physics';
import { strokeShare } from '../gait/moves';
import { PUSH } from '../duel/own';
import type { Hold } from '../duel/own';
import { SIDE, blowOf, clawSide, thrown } from '../gait/fists';
import { frame, perp } from '../gait/maths';
import { curlOf } from '../gun/kinds';
import { PLASMA_FIST } from '../gun/plasma/constants';
import { ease } from '../shape/ease';
import { add, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn as spin } from '../rig';
import type { Pat, Solved } from './left-hand';
import type { Pose, Quat } from '../rig';
import { ID } from '../render/store';
import { POLE, Y, clamp, dist, inv } from './constants';
import {
  COMPUTER,
  COMPUTER_POLE,
  GUARD,
  GUARD_CURL,
  LUNGE_L,
  POKE,
  TUCK,
  counter,
} from './fingers';
import { CURLS, ROLLS, devour, loop, strokeHand } from './motion';
import { across, along, reach } from './reach';
import type { BodyState } from './state';
import { leftHand, wieldSword } from './weapons';
import { leapHand } from './leap';
import { landHand } from './land';
import { ledgeBend, ledgeHand, ledgeShare, ledgeWrist } from './ledge';
import { pushAt } from '../gait/kick';
import { pushOf } from '../gait/push';
import { PALM_TRAIL_FP, PUSH_VIEW } from '../clip/kick';
import {
  AIR,
  BITE_X,
  BITE_Y,
  BITE_Z,
  BRACER_DOWN,
  CURL,
  CURL_SPRINT,
  DASH,
  DISC_OFF,
  DRAWN,
  FEAST_X,
  FEAST_Y,
  FEAST_Z,
  FLAIL_HZ,
  GRIP_CURL,
  GUARD_BOB,
  HALT_HZ,
  HALT_TREMBLE,
  HANG_IN,
  HANG_SHARP,
  HANG_SWING,
  HANG_UP,
  HANG_X,
  HANG_Y,
  HANG_Z,
  HOOK_SWING,
  HOOK_X,
  HOOK_Y,
  HOOK_Z,
  HOVER,
  INDEX,
  JAB,
  KEY_CURL,
  LUNGE,
  OPEN_AIR,
  OPEN_DASH,
  OPEN_FEAST,
  OPEN_FLAT,
  OPEN_REEL,
  PALM_FLAT,
  PRESS_COOL,
  PRESS_IN,
  PRESS_OVER,
  RAKE_HOOK,
  READ_CURL,
  REEL_FLAIL_Y,
  REEL_FLAIL_Z,
  REEL_X,
  REEL_Y,
  REEL_Z,
  RISE,
  SLIDE_L,
  SLIDE_R,
  SWING_PACE,
  SWING_SPRINT,
  TUCK_CURL,
  WALL,
  WALL_OFF,
} from './data/pose';
import { brushOf } from '../gait/wallrun';
import { ON } from './data/left-hand';
import { EYE_IN, HANDS } from '../assault/gun/data';
import { GUN_ELBOW, GUN_KNUCKLES, GUN_PALM } from '../gait/data/gun';
import { SPRINT_SWAY } from './data/aim';
import { FIRE_KEY } from '../hunter/data/computer';
import { DISC_CURL } from '../hunter/data/disc';
import { kit } from '../classes/kit';
import {
  GUARD_BACK,
  GUARD_TIPS,
  RAKE_BACK as RAKE_END_T,
  RAKE_FACE,
  RAKE_LET,
  RAKE_LINGER,
  RAKE_RISE,
  RAKE_ROLL,
  RAKE_TIPS,
  SPREAD,
  VIEW_TENSE,
} from '../xeno/swipe/data';

/** The right fist on its grip in the gunner's view (right, up, ahead of the eye); the left's mirrored. */
const GUN_VIEW: Vec3 = [
  HANDS[1][0] - EYE_IN[0],
  HANDS[1][1] - EYE_IN[1] - GUN_KNUCKLES[1] * GUN_PALM,
  EYE_IN[2] - HANDS[1][2] + GUN_KNUCKLES[2] * GUN_PALM,
];
/** The own view's swipe hands (rakeHands()), written each frame; none when no swipe plays. */
const RAKED = [0, 0, 0, 0, 0];
const NO_RAKE = [0, 0, 0, 0, 0];
/** The same with a charge in it (chargeHand()). */
const CHARGED = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const NO_GUARD = [0, 0, 0, 0, 0, 0, 0, 0];
/** The xeno's guard (guardAt(), guardHand()), written each frame. */
const GUARDED: Vec3 = [0, 0, 0];
const GUARD_HAND = [0, 0, 0, 0, 0, 0, 0, 0];

/** What the arms' loop reads of the pose's trunk part, and the right hand's computer key it passes on. */
export interface HandCtx {
  eye: Vec3;
  r: Vec3;
  q: Pose;
  s: Solved;
  pawed: Quat[];
  wf: number;
  turn: (v: Vec3) => Vec3;
  view: (v: Vec3) => Vec3;
  stroke: (v: Vec3) => Vec3;
  sw: Hold | undefined;
  lock: number;
  keep: (v: Vec3) => Vec3;
  clear: Vec3;
  kq: Pose;
  grip0: Vec3;
  blade0: Vec3;
  fingR?: Vec3;
  fingL?: Vec3;
  pk: number;
  gp: Vec3;
  ga: Vec3[];
  fh: Vec3;
  wrist: Vec3;
  /** Where the gun arm's elbow goes from its line, in the view: POLE, but where a reload tucks it (RIFLE_TUCK). */
  pole: Vec3;
  /** Where keepWrist() puts the gun hand's elbow, in the world, when it moved the gun. */
  elbow?: Vec3;
  slip: Vec3 | false;
  fu: Vec3 | undefined;
  fc: Vec3;
  fd: Vec3;
  hung: number;
  pat: Pat;
  /** The wrist computer's fire key in the world and how far up it is read, once the left arm is posed. */
  key: Vec3;
  keyW: number;
}

/** The right arm of `q` laid `w` of the way (Lift.w) to firing the Hunter's wrist laser, as far as the hand is `free`. */
const aimLaser = (
  st: BodyState,
  q: Pose,
  s: Solved,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  free: number,
  w: Readonly<Vec3>,
) =>
  kit.hunter.aimArm(q, s, eye, turn, st.target, w.map(v => v * free) as Vec3, {
    phase: st.gait.phase,
    amp: st.w.amp * (1 + SPRINT_SWAY * st.w.sprint),
    clock: st.clock,
    since: st.loosed,
    rocket: st.rocketed,
  });

/** One arm of the first-person pose: sd is -1 for the left, 1 for the right. */
export const poseHand = (st: BodyState, c: HandCtx, sd: number) => {
  const { eye, r, q, s, pawed, wf, turn, view, stroke, sw, lock, keep, clear, kq } = c;
  const { grip0, blade0, fingR, fingL, pk, gp, ga, fh, wrist, elbow, slip, fu, fc, fd, hung, pat } =
    c;
  let { key, keyW } = c;

  const k = Math.cos(TAU * st.gait.phase) * sd;
  // The numbers are for the right hand, mirrored below. The arms hang along the body, out of
  // view; in a stride each swings like a pendulum, up into the lower view ahead and out of it
  // behind, more with speed and highest in a sprint.
  const g = clamp(st.w.amp * SWING_PACE) + SWING_SPRINT * st.w.sprint;
  let h: Vec3 = [
    HANG_X - HANG_IN * g,
    HANG_Y + HANG_UP * g * ((k + 1) / 2) ** HANG_SHARP,
    HANG_Z + HANG_SWING * g * k,
  ];
  h = mix(h, AIR, st.w.air);
  h = mix(h, RISE, st.w.rise);
  // A jump's own swing of the arms covers the air's (body/leap.ts).
  const lp = leapHand(st.gait.leap, sd, Math.max(st.w.gun, st.w.blade));
  h = mix(h, [lp[0], lp[1], lp[2]], lp[4]);
  // A big drop's roll or hard landing: the hands to the floor (body/land.ts).
  const ld = landHand(st.gait.land, sd, st.w.gun);
  h = mix(h, [ld[0], ld[1], ld[2]], ld[4]);
  h = mix(h, DASH, st.w.dash);
  // The xeno holds both clawed hands up in guard instead, on the floor and in the air, one in each
  // lower corner of the view, open, ready to strike (the user, 2026-12-22; xeno/swipe/guard.ts),
  // bobbing with the stride; a dash, a wall, a slide, the water, a ledge, a feast or a reel take them.
  // Running, it yields to the bare hands' swing under it (the user, 2026-12-30; xeno/swipe/lope.ts),
  // through a jump from the run too.
  const loped = st.xeno ? st.lope.w[(sd + 1) / 2] : 0;
  const guarded = st.xeno ? kit.xeno.guardAt(st.clock, sd, g, k, GUARDED) : undefined;
  if (guarded) {
    h = mix(h, guarded, (1 - st.w.dash) * (1 - loped));
  }
  // Firing the rail gun on a wall takes both hands off it.
  const toWall = st.w.wall * clamp(st.side * sd) * (st.me?.railed ? 1 - st.w.gun : 1);
  // On it once a stride as the third person's (gait/wallrun.ts), sliding back along it.
  const [onIt, slid] = brushOf(st.gait.phase);
  const brush: Vec3 = [
    WALL[0] - WALL_OFF[0] * (1 - onIt),
    WALL[1] - WALL_OFF[1] * (1 - onIt),
    WALL[2] + WALL_OFF[2] * slid,
  ];
  h = mix(h, brush, toWall);
  h = mix(h, sd > 0 ? SLIDE_R : SLIDE_L, st.w.slide);
  // Its wrist and claws keep the guard but where the hand dashes, clings, slides, swims, feasts or reels.
  const open = guarded
    ? clamp(1 - st.w.dash - toWall - st.w.slide - st.w.swim - st.w.plant - st.w.feast - st.w.stun)
    : 0;
  const held = open * (1 - loped);
  // The xeno swims as an eel, its arms back along its flanks (xeno/swim/hand.ts).
  const swum = st.xeno
    ? kit.xeno.swimHand(st.swim, sd)
    : strokeHand(st.swimPh, sd, strokeShare(st.me ? speedOf(st.me) : 0));
  h = mix(h, swum, st.w.swim);
  // Reeling from a tackle: the hands thrown out and up, flailing against each other.
  const flail = Math.sin(st.clock * FLAIL_HZ + (sd > 0 ? Math.PI : 0));
  // A punch (no weapon at all, FIRE) drives the striking fist of its blow (SIDE) up to the
  // middle of the view and brings the other into its lower corner, drawn back. A hook comes
  // round from the side, a lunge goes further out.
  const jab = st.me ? thrown(st.me, st.xeno) : 0;
  const blow = st.me ? blowOf(st.me, st.xeno) : 0;
  const strikes = sd == ((st.xeno && st.me && clawSide(st.me)) || SIDE[blow]);
  const fist: Vec3 =
    blow == BLOW.HOOK
      ? [HOOK_X + HOOK_SWING * Math.sin(Math.PI * jab), HOOK_Y, HOOK_Z]
      : blow == BLOW.LUNGE
        ? LUNGE
        : JAB;
  // The xeno's claws swipe as a predator's (the user, 2026-12-15, xeno/swipe/): the striking
  // hand rises out of the view's upper corner on its side, claws spread, slashes along an arc
  // down and across the view, the wrist flexing through it, then comes back; the other stays low
  // ahead as a forepaw. `clutch`: the striking hand's share of the swipe, `paw` the other's.
  // The swipe before, still coming back as the next starts (FIRE held), keeps its hand's path.
  const sw0 = st.swipe;
  // Its play head as drawn: held at the impact through the own hit's hold (Body.halt()), the hand
  // trembling a little there, then making the lag up; the linger at the impact (RAKE_HOLD) plays
  // inside that hold, not after it (RAKE_LINGER).
  const now = st.xeno ? sw0.t - Math.max(st.halt.lag - RAKE_LINGER, 0) : sw0.t;
  // Charged (the user, 2026-12-22, xeno/swipe/charge/), held, dropped or let go: the hand, and all
  // that is read below, are chargeHand()'s.
  const charged = st.xeno && kit.xeno.loaded(sw0);
  if (charged) {
    kit.xeno.chargeHand(sw0, st.halt.lag, st.clock, sd, h, CHARGED);
  }
  const swipe = !charged && st.xeno && Math.min(now, sw0.was) < RAKE_END_T;
  const raking = charged ? CHARGED[5] > 0 : swipe && sd == sw0.side && now < RAKE_END_T;
  const [flex, spread, hooked, paw, aim] = charged
    ? CHARGED
    : swipe
      ? kit.xeno.rakeHands(now, RAKED, sw0.side)
      : NO_RAKE;
  // The striking hand's share of the swipe: eased in as it rises out of the guard and out on its
  // way back to it, so that its palm turns without a snap.
  const clutch = charged
    ? CHARGED[5]
    : raking
      ? ease(Math.min(now / RAKE_RISE, (RAKE_END_T - now) / (RAKE_END_T - RAKE_LET), 1))
      : 0;
  // The strike has its whole set and spread from a run too, where no guard is left.
  const struck = held + (open - held) * clutch;
  st.splay = struck;
  // The guard's wrist and claws: the striking hand drops any gesture as fast as it winds up.
  const guardian = guarded
    ? kit.xeno.guardHand(st.clock, sd, ease(st.calm) * (1 - clutch), GUARD_HAND)
    : NO_GUARD;
  const cock =
    guardian[0] * held +
    (loped ? kit.xeno.flap(st.gait.phase, sd) * open * loped * g * (1 - clutch) : 0);
  const digits = st.digits[(sd + 1) / 2];
  for (let d = 0; d < 5; d++) {
    // Nothing of a digit's own once the claws are spread or strike.
    digits[d] =
      guardian[3 + d] * held * (1 - clutch) * (1 - spread) + (charged ? CHARGED[6 + d] : 0);
  }
  if (raking) {
    if (!charged) {
      if (sd == sw0.wasSide) {
        // Its only arm: the swipe before is still coming back under this one.
        h = kit.xeno.rakeAt(sw0.was, h, h, sd, st.clock - sw0.was);
      }
      h = kit.xeno.rakeAt(now, h, h, sd, st.clock - sw0.t);
    }
    if (st.halt.left > 0 && sd == sw0.side) {
      const [a, b] = HALT_HZ;
      h[0] += HALT_TREMBLE * Math.sin(TAU * a * st.clock);
      h[1] += HALT_TREMBLE * 0.7 * Math.sin(TAU * b * st.clock + 1.3);
    }
  } else if (swipe) {
    h = [h[0] + VIEW_TENSE[0] * paw, h[1] + VIEW_TENSE[1] * paw, h[2] + VIEW_TENSE[2] * paw];
    if (sd == sw0.wasSide && sw0.was < RAKE_END_T) {
      h = kit.xeno.rakeAt(sw0.was, h, h, sd, st.clock - sw0.was);
    }
  } else if (!charged) {
    h = mix(h, strikes ? fist : DRAWN, jab);
  }
  // Parried, his right hand keeps the katana, flung aside with it (katana/ward/); the left lets go.
  const reeling = sd > 0 && !st.hunter && st.ward.kept ? 0 : st.w.stun;
  h = mix(h, [REEL_X, REEL_Y + REEL_FLAIL_Y * flail, REEL_Z + REEL_FLAIL_Z * flail], reeling);
  // A glory kill: both claws up in the view holding the prey, torn apart as the bite goes in.
  const bite = st.me?.lock ? Math.max(devour(st.me.lock), 0) : 0;
  h = mix(
    h,
    [FEAST_X + BITE_X * bite, FEAST_Y - BITE_Y * bite, FEAST_Z - BITE_Z * bite],
    st.w.feast,
  );
  const vault = st.gait.vault;
  const ledge = vault.on ? 0 : ledgeShare(st);
  /** The fingers flat on a vault's top, or as a ledge has them. */
  let flatCurl = OPEN_FLAT;
  if (vault.on && sd > 0) {
    // The right hand on a vault's top, where the gait plants it (gait/vault.ts): drawn on the
    // line from the eye to that place, VIEW_NEAR ahead, so that it lies on the top in the view;
    // as the eye goes over it and its top leaves the view, it goes down out of it.
    const [px, py, pz] = view(sub(vault.hand, eye));
    const s = VIEW_NEAR / Math.max(pz, VIEW_NEAR);
    h = mix(h, [Math.max(px * s, VIEW_APART), Math.max(py * s, VIEW_LOW), VIEW_NEAR], vault.view);
  } else if (ledge > ON) {
    // On a ledge's top (body/ledge.ts).
    const [on, c] = ledgeHand(st, sd, eye, r, view, h);
    h = mix(h, on, ledge);
    flatCurl = c;
  }
  // A wall jump: the hand on the wall's side pushes off it, flat on it (gait/kick.ts); a gun in
  // the right hand keeps it, the left pushes only off a wall on the left.
  const lw = st.gait.leap;
  const push = sd == lw.wall ? pushOf(lw) * (sd > 0 ? 1 - Math.max(st.w.gun, st.w.blade) : 1) : 0;
  let palm: Vec3[] | undefined;
  if (push > ON) {
    const sh = s.pos[sd < 0 ? J.ARM_L : J.ARM_R];
    const len =
      dist(sh, s.pos[sd < 0 ? J.FOREARM_L : J.FOREARM_R]) +
      dist(s.pos[sd < 0 ? J.FOREARM_L : J.FOREARM_R], s.pos[sd < 0 ? J.HAND_L : J.HAND_R]);
    palm = pushAt(
      lw,
      sh,
      len,
      unit(across(turn([0, 0, 1]), [0, 1, 0])),
      add(eye, stroke([WALL[0] * sd, WALL[1], WALL[2]])),
      PALM_TRAIL_FP,
    );
    // Off the wall, the hand stays in the view's corner as the arm straightens toward it.
    const [px, py, pz] = view(sub(palm[0], eye));
    h = mix(
      h,
      [Math.min(px * sd, PUSH_VIEW[0]), Math.max(py, PUSH_VIEW[1]), Math.max(pz, PUSH_VIEW[2])],
      push,
    );
  }
  // The weapons take the hand unless it is on a ledge or a wall or reeling. The katana takes
  // both hands.
  const free = 1 - clamp(st.w.plant + toWall + reeling + push);
  const onSword = sw ? st.w.blade * free * (st.hunter && sd < 0 ? 0 : 1) : 0;
  // With his wrist blades out the Hunter's left arm comes up into view in a guard, balanced
  // against the right, its hand open, ready to fight (the user, 2026-11-23).
  const guard = st.hunter && sd < 0 && sw ? st.w.blade * free : 0;
  // In a cut it fights too (the user, 2026-11-23): it reaches out ahead through the wind-up,
  // the swing's momentum, then snaps back in tight to the belly on the strike, and returns.
  const [reached, tucked] = guard > 0 && st.me ? counter(st.me, st.prog) : [0, 0];
  h = mix(h, mix(mix(GUARD, LUNGE_L, reached), TUCK, tucked), guard);
  h[1] += GUARD_BOB * k * guard * (1 - reached - tucked);
  // In a saber lock it pushes behind the right wrist.
  if (guard > 0 && sw?.meet) {
    h = mix(h, [-sw.meet[0] + PUSH[0], sw.meet[1] + PUSH[1], sw.meet[2] + PUSH[2]], lock);
  }
  // With the shoulder cannon out, the left forearm comes up across the view, the computer on
  // the bracer turned to the eye, as the cannon unfolds (handsFree() took `railed` off `me`).
  const reading = st.hunter && sd < 0 && st.railed ? ease(st.cannon) * free : 0;
  h = mix(h, COMPUTER, reading);
  let taken = onSword;
  if (sd > 0) {
    st.hold = st.w.gun * free;
    h = mix(h, wrist, st.hold);
    st.grasp = onSword;
    taken = Math.max(st.hold, st.grasp);
  }
  // A loose fist, tighter as the pace goes up; open to catch the air, flat on a ledge, a wall or the floor.
  let curl = CURL + CURL_SPRINT * st.w.sprint;
  for (const [open, t] of [
    [OPEN_AIR, st.w.air],
    [OPEN_FLAT, st.w.rise],
    [lp[3], lp[4]],
    [ld[3], ld[4]],
    [OPEN_DASH, st.w.dash],
    [OPEN_FLAT, toWall],
    [OPEN_FLAT, push],
    [OPEN_FLAT, st.w.slide],
    [loop(CURLS, st.swimPh), st.w.swim],
    [flatCurl, st.w.plant],
    [OPEN_REEL, reeling],
    [OPEN_FEAST, st.w.feast],
  ]) {
    curl += (open - curl) * t;
  }
  if (loped) {
    // Its swinging claws hang half open, no fist.
    const rest = clamp(1 - st.w.air - st.w.rise - lp[4] - ld[4]) * open * loped;
    curl += (kit.xeno.LOPE_CURL[sd > 0 ? 0 : 1] - curl) * rest;
  }
  // The guard's claws, open, flexing now and then.
  curl += (guardian[2] - curl) * held;
  // Swiping, the claws spread wide up to the strike, then the striking hand's hook in as it tears
  // through.
  curl += (SPREAD - curl) * spread;
  curl += (RAKE_HOOK - curl) * hooked * clutch;
  // The Hunter's blades come out of the bracer over a clenched fist (the user, 2026-11-23).
  st.curls[(sd + 1) / 2] =
    curl +
    ((st.hunter && onSword
      ? 1
      : st.hunter && st.me?.rifled && sd > 0
        ? st.discIn()
          ? DISC_CURL
          : DISC_OFF
        : !st.hunter && pk >= 2 && sd > 0
          ? curlOf(pk)
          : !st.hunter && !st.ninja && !st.xeno && pk == 0 && sd > 0
            ? PLASMA_FIST.curl
            : GRIP_CURL) -
      curl) *
      taken +
    (GUARD_CURL + TUCK_CURL * tucked - curl) * guard +
    (READ_CURL - curl) * reading;
  // At a bunker's gun the fists close round its spade grips (assault/gun/): the eye rides with its
  // cradle, so they lie at one place in the view.
  const gunned = st.gait.mount;
  if (gunned > ON) {
    h = mix(h, GUN_VIEW, gunned);
    st.curls[(sd + 1) / 2] += (GRIP_CURL - st.curls[(sd + 1) / 2]) * gunned;
  }
  let to = add(eye, stroke([h[0] * sd, h[1], h[2]]));
  // The right hand over the wrist computer, its fingers on the fire key: pressed in the first
  // 4 ticks of the cannon's 15 between shots (`cool`), let go over the next 6, else hovering
  // 3 cm off it.
  const typing = sd > 0 ? keyW * free : 0;
  /** Where the index's tip goes: on the fire key, or hovering off it. */
  let tip = key;
  if (sd > 0) {
    st.poking = typing;
    // The other fingers loosely bent under the index.
    st.curls[1] += (KEY_CURL - st.curls[1]) * typing;
  }
  if (typing > ON) {
    const press = ease(clamp(((st.me?.cool ?? 0) - PRESS_COOL) / PRESS_OVER));
    const off = add(key, along([0, 0, 0], unit(sub(eye, key)), HOVER * (1 - press) + PRESS_IN));
    // The forearm comes into the view from its lower right corner, running ahead, the hand on
    // its line (the user's reference, 2026-11-23): the wrist the index's length back from its
    // tip on the key, along POKE.
    tip = off;
    to = mix(to, along(off, unit(turn(POKE)), -INDEX), typing);
  }
  const arm = sd < 0 ? J.ARM_L : J.ARM_R;
  const pole = mix(sd > 0 ? c.pole : POLE, COMPUTER_POLE, reading);
  let bend = stroke([pole[0] * sd, pole[1], pole[2]]);
  if (typing > ON) {
    // The elbow where the forearm runs along POKE into the wrist: the arm bends toward it.
    const fore = dist(s.pos[J.FOREARM_R], s.pos[J.HAND_R]);
    const elbow = along(to, unit(turn(POKE)), -fore);
    bend = mix(bend, unit(sub(elbow, mix(s.pos[J.ARM_R], to, 0.5))), typing);
  }
  if (sd > 0 && elbow) {
    // The elbow where keepWrist() found it, so that the forearm keeps the wrist within its bend.
    bend = mix(bend, unit(sub(elbow, mix(s.pos[J.ARM_R], to, 0.5))), st.hold);
  }
  if (ledge > ON) {
    bend = unit(mix(bend, ledgeBend(st, sd, r), ledge));
  }
  if (gunned > ON) {
    bend = unit(mix(bend, stroke([GUN_ELBOW[0] * sd, GUN_ELBOW[1], -GUN_ELBOW[2]]), gunned));
  }
  if (charged && CHARGED[12] > 0) {
    // The arm folded for the other's blow: its elbow out, the forearm across the lower corner.
    const [ex, ey, ez] = kit.xeno.FOLD_ELBOW;
    bend = unit(mix(bend, stroke([ex * sd, ey, -ez]), CHARGED[12]));
  }
  const off = sd > 0 && slip ? along([0, 0, 0], turn(slip), st.hold) : undefined;
  // The charged claws' shoulder goes back with the hand and is thrown in behind the strike.
  const thrust = charged ? CHARGED[11] : 0;
  if (thrust) {
    q.rot[arm - 1] = mul(q.rot[arm - 1], axis(Y, sd * thrust));
  }
  reach(q, thrust ? solve(q) : s, arm, to, bend, false, off);
  if (typing > ON) {
    // The index lies on the forearm's line, which the shoulder's place bends off POKE as he
    // runs: its tip went past the key and into the computer (the user, 2026-11-25). The wrist
    // set again the index's length back along the forearm as it is solved, twice.
    for (let n = 0; n < 2; n++) {
      const solved = solve(q);
      const fore = unit(sub(solved.pos[J.HAND_R], solved.pos[J.FOREARM_R]));
      reach(q, s, arm, mix(to, along(tip, fore, -INDEX), typing), bend);
    }
  }
  // The palm turns down, the back of the hand to the view, flat on a ledge or the floor;
  // raking, it turns to face the way of the slash, the wrist bent back then flexed through it.
  q.rot[arm + 2] = axis(
    Y,
    sd *
      (1 +
        PALM_FLAT * (st.w.plant + st.w.slide) +
        RAKE_ROLL * clutch +
        st.w.swim * loop(ROLLS, st.swimPh)),
  );
  // Striking, the hand keeps a set of its own: from the guard's to the strike's (RAKE_TIPS,
  // RAKE_FACE: the claws leading, the palm the way of the strike) and back.
  const aimed = raking ? aim * clutch : 0;
  const poised = raking ? struck : held * (1 - clutch);
  if (poised > ON) {
    // The guard's hand set in the view, whatever the arm's line: the claws ahead and in toward the
    // centre, the palm to the floor (the local x the back's normal,
    // mirrored on the left, as the landing's flat hand below).
    const [gt, gb] =
      aimed > 0
        ? [mix(GUARD_TIPS, RAKE_TIPS, aimed), mix(GUARD_BACK, RAKE_FACE, aimed)]
        : [GUARD_TIPS, GUARD_BACK];
    const tips = unit(turn([gt[0] * sd, gt[1], gt[2]]));
    const back = turn([gb[0], gb[1] * sd, gb[2] * sd]);
    const set = mul(inv(solve(q).rot[arm + 1]), frame(unit(perp(back, tips)), tips));
    q.rot[arm + 2] = slerp(q.rot[arm + 2], set, poised);
    q.rot[arm + 2] = mul(q.rot[arm + 2], axis(Y, sd * guardian[1] * held * (1 - clutch)));
  }
  if (raking || guarded) {
    q.rot[arm + 2] = mul(q.rot[arm + 2], axis([0, 0, 1], -sd * ((raking ? flex : 0) + cock)));
  }
  const flat = ld[4] * ld[5];
  if (flat > ON) {
    // A landing's hand flat on the floor: the palm down, the fingers along the view's way ahead.
    const ahead = unit(across(turn([0, 0, 1]), [0, 1, 0]));
    const down = mul(inv(solve(q).rot[arm + 1]), frame([0, sd, 0], ahead));
    q.rot[arm + 2] = slerp(q.rot[arm + 2], down, flat);
  }
  if (ledge > ON) {
    ledgeWrist(st, q, arm, sd, r, ledge);
  }
  if (palm) {
    // The wall jump's palm flat on the wall, the fingers ahead and up along it.
    const on = mul(inv(solve(q).rot[arm + 1]), frame(palm[1], palm[2]));
    q.rot[arm + 2] = slerp(q.rot[arm + 2], on, push);
  }
  if (typing > ON) {
    // The back of the right wrist up (its forearm's local +x, as with the blades), the hand
    // straight on the forearm's line (the user, 2026-11-24).
    const held = { ...q, rot: q.rot.slice() };
    const solved = solve(held);
    const forearm = unit(sub(solved.pos[J.HAND_R], solved.pos[J.FOREARM_R]));
    held.rot[J.FOREARM_R] = mul(inv(solved.rot[arm]), frame(unit(across(Y, forearm)), forearm));
    held.rot[J.HAND_R] = ID;
    for (const k of [arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], typing);
    }
  }
  if (sd > 0 && st.hold > ON) {
    // The back of the hand along the gun's right, the fingers around the grip.
    const rot = frame(turn(ga[0]), turn(fh));
    q.rot[arm + 2] = slerp(q.rot[arm + 2], mul(inv(solve(q).rot[J.FOREARM_R]), rot), st.hold);
  }
  if (gunned > ON) {
    // Round the gun's upright spade grip, as in the third person (gait/reach.ts): the back of the
    // hand to the gun's right, the knuckles ahead and a little down, so the fist wraps the handle
    // and its thumb lies over the trigger bar instead of showing the view a flat block.
    const rot = frame(turn([1, 0, 0]), unit(turn([0, GUN_KNUCKLES[1], -GUN_KNUCKLES[2]])));
    q.rot[arm + 2] = slerp(q.rot[arm + 2], mul(inv(solve(q).rot[arm + 1]), rot), gunned);
  }
  if (reading > ON) {
    // The forearm rolled so that the bracer's back, its local -x, faces up and toward the eye,
    // halfway (the user, 2026-11-23: less turned to the view); the hand straight on it.
    const held = { ...q, rot: q.rot.slice() };
    const solved = solve(held);
    const forearm = unit(sub(solved.pos[J.HAND_L], solved.pos[J.FOREARM_L]));
    const look = unit(sub(solved.pos[J.HAND_L], eye));
    const x = unit(across(add(look, [0, BRACER_DOWN, 0]), forearm));
    held.rot[J.FOREARM_L] = mul(inv(solved.rot[J.ARM_L]), frame(x, forearm));
    held.rot[J.HAND_L] = ID;
    for (const k of [arm + 1, arm + 2]) {
      q.rot[k] = slerp(q.rot[k], held.rot[k], reading);
    }
    const posed = solve(q);
    // The right hand's finger presses its fire key at each shot (the user, 2026-11-23).
    key = add(posed.pos[J.HAND_L], spin(posed.rot[J.FOREARM_L], FIRE_KEY));
    keyW = reading;
  }
  if (sd > 0) {
    st.wristMuzzle = undefined;
  }
  if (sd > 0 && st.hunter && st.fist.ready > 0) {
    // His wrist laser in hand: the arm folded, the laser in view (the user, 2026-12-30), a loose fist.
    const w = kit.hunter.foldOf(st.fist).map(v => v * free) as Vec3;
    kit.hunter.foldArm(q, s, eye, turn, w, {
      phase: st.gait.phase,
      amp: st.w.amp * (1 + SPRINT_SWAY * st.w.sprint),
      clock: st.clock,
      seed: st.me?.id ?? 0,
    });
    st.curls[1] += (kit.hunter.FOLD_CURL - st.curls[1]) * clamp(w[2]);
  }
  if (sd > 0 && st.repeating) {
    // Where his wrist laser's muzzle is with the arm up: a first shot leaves from there, the arm
    // on its way (its frame reads the muzzle before it is posed).
    const up = { ...q, rot: q.rot.slice() };
    aimLaser(st, up, s, eye, turn, free, [1, 1, 1]);
    const posed = solve(up);
    st.wristMuzzle = c.view(
      sub(kit.hunter.repeaterMuzzle(posed.pos[J.HAND_R], posed.rot[J.FOREARM_R], st.raised), eye),
    );
  }
  if (sd > 0 && st.hunter && st.fist.w.some(w => Math.abs(w) > ON)) {
    aimLaser(st, q, s, eye, turn, free, st.fist.w);
    // A tight fist, as round the blades' grip; it loosens with the wrist as the arm goes down.
    st.curls[1] += (1 - st.curls[1]) * clamp(st.fist.w[2]) * free;
  }
  wieldSword(st, {
    sd,
    arm,
    eye,
    q,
    s,
    sw,
    onSword,
    keep,
    clear,
    kq,
    grip0,
    blade0,
    fingR,
    fingL,
  });
  leftHand(st, { sd, free, q, s, arm, eye, turn, fu, fc, fd, gp, ga, pk, pat, hung });
  // On a wall the fore paws stay on it (fours.ts).
  for (const k of [arm - 1, arm, arm + 1, arm + 2]) {
    q.rot[k] = slerp(q.rot[k], pawed[k], wf);
  }
  c.key = key;
  c.keyW = keyW;
};
