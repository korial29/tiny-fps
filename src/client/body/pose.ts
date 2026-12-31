import { waterAt } from '../../shared/water/pools';
import { SWIM_DEPTH } from '../../shared/constants/core';
import { eyeHeight } from '../../shared/physics';
import { smooth } from '../duel/clinch';
import { LEFT_IN, crossed } from '../duel/own';
import type { Hold } from '../duel/own';
import { tiltOf, holdOf, LONG_HOLD, kindOf } from '../gun/kinds';
import { REAR, TILT } from '../gun/sidearm';
import { fore, swapOf } from '../gun/reload';
import { ease } from '../shape/ease';
import { flakCradle, handOff } from '../gun/flak';
import { FLAK_STOCK } from '../gun/flak/constants';
import { BASE, BEHIND as BACK } from '../katana/constants';
import { BOW } from '../katana/poses';
import { LEADS, shifted } from '../katana/flow';
import { SPECIAL_CUT } from '../../shared/types';
import { SWAY, bentOwn, lunged } from '../katana/progress';
import { CHEST, WAIST, wardTrunk, warded } from '../katana/ward/pose';
import { PART_HANDS } from '../katana/ward/state';
import { add, basis, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn as spin } from '../rig';
import type { Pose, Quat } from '../rig';
import { ID } from '../render/store';
import { AWAY, POLE, SURFACED, BEHIND, DROP, X, Y, Z, clamp, dist, inv } from './constants';
import { keepWrist } from './wrist';
import { WRIST_FROM } from './data/wrist';
import { CANNON_STEADY } from './fingers';
import { HANDS, along, outOf, overLying, reach, shrug, trunkOf, upright } from './reach';
import { FALL_STEP, LYING_FALL, LYING_RISE, LYING_TOP, SLIDE_SEAT } from './data/reach';
import type { Trunk } from './reach';
import type { Body } from './types';
import { clasp } from './wield';
import { clutch } from './clutch';
import { holderOf } from '../jarl/state';
import type { BodyState } from './state';
import { holster, blade } from './aim';
import { rifleSwaps, tucked } from './reload-view';
import { RIFLE_TUCK } from './data/rifle';
import { unseen } from './land';
import { headOf } from './head';
import { finishPose } from './pose-finish';
import { poseHand } from './pose-hands';
import type { HandCtx } from './pose-hands';
import {
  BRACED,
  CHEST_SHARE,
  COUNTER,
  DRAW_FORE,
  DRAW_UP,
  FISTS_APART,
  GUARD_IN,
  LOCK_BEND,
  LOCK_CHEST,
  LOOK_BOW,
  LOOK_MOST,
  LUNGE_LOOK,
  NOSE,
  SPINE_SHARE,
  STOCK_FROM,
  STOCK_OVER,
  SWORD_POLES,
} from './data/pose';
import { ON } from './data/left-hand';

export const poseOf =
  (st: BodyState): Body['pose'] =>
  (eye, yaw, pitch, roll = 0) => {
    // Not while a roll has the view upside down either (body/land.ts): it would turn inside it.
    if (
      !st.me ||
      st.me.down ||
      (!st.laid && dist(eye, [st.me.x, st.me.y + eyeHeight(st.me), st.me.z]) > AWAY) ||
      unseen(st.gait.land)
    ) {
      return undefined;
    }
    const wf = st.xeno && st.clung ? st.fours.weight : 0;
    const g = wf ? st.fours.apply(st.gait.pose()) : st.gait.pose();
    const q: Pose = {
      at: [...g.at],
      yaw: g.yaw,
      hips: [...g.hips],
      rot: g.rot.map(r => [...r] as Quat),
      rest: g.rest,
    };
    const pawed = g.rot;
    // With the shoulder cannon out the trunk and the shoulders keep still through a stride (the
    // user, 2026-11-25: less arm movement walking and running with the cannon): they carry the
    // wrist computer and the hand on its key.
    const steady = st.railed ? CANNON_STEADY * ease(st.cannon) : 0;
    if (steady) {
      // The chest is squared to the hips' heading rather than each joint stilled: the gait turns
      // the chest against the pelvis, and stilling the one alone left the other's sway whole.
      const below = mul(q.rot[J.PELVIS], q.rot[J.SPINE]);
      q.rot[J.CHEST] = mul(inv(below), slerp(mul(below, q.rot[J.CHEST]), ID, steady));
      for (const j of [J.CLAVICLE_L, J.CLAVICLE_R]) {
        q.rot[j] = slerp(q.rot[j], ID, steady);
      }
    }
    // A long gun in both hands keeps the chest square to the look (the user, 2026-12-02: on a step
    // to the left the flak shotgun's right shoulder and the gun twisted). Its grips are fixed in the
    // view, but the hips turn toward a sidestep and the gait's trunk only takes back part of it: the
    // right shoulder came 5 cm forward onto the flak's grip, held 15 cm from it, nearer than ik()
    // lets an arm fold, and the hand was pushed off the grip.
    const square =
      st.w.gun *
      +(
        !st.hunter &&
        (!st.ninja || !!st.me?.crossbow) &&
        !!(st.me?.flaked || st.me?.rifled || st.me?.railed || st.me?.rocketed)
      );
    if (square > ON) {
      const below = mul(axis(Y, q.yaw), mul(q.rot[J.PELVIS], q.rot[J.SPINE]));
      const ahead = spin(mul(below, q.rot[J.CHEST]), [0, 0, -1]);
      const off = Math.atan2(-ahead[0], -ahead[2]) - yaw;
      const by = -Math.atan2(Math.sin(off), Math.cos(off)) * square;
      q.rot[J.CHEST] = mul(inv(below), mul(axis(Y, by), mul(below, q.rot[J.CHEST])));
    }
    const [r, u, f] = basis(yaw, pitch, roll);
    /** Camera space (right, up, forward) as a direction in the world, and a world direction in it. */
    const turn = ([a, b, c]: Vec3): Vec3 => [
      r[0] * a + u[0] * b + f[0] * c,
      r[1] * a + u[1] * b + f[1] * c,
      r[2] * a + u[2] * b + f[2] * c,
    ];
    const view = (v: Vec3): Vec3 => [dot(v, r), dot(v, u), dot(v, f)];
    // The trunk follows the look a little, and moves through the katana's cut (trunk()): it
    // twists, bends and leans, the chest more than the waist, so the shoulders carry the arms.
    let sw: Hold | undefined = st.w.blade > ON ? blade(st) : undefined;
    const lock = smooth(st.clinch.w);
    // Locked, the trunk leans into the foe, or back from him.
    const [tw, bd, ln] =
      sw && lock
        ? [LEFT_IN * lock, (LOCK_BEND + LOCK_CHEST * st.clinch.chest[0]) * lock, 0]
        : sw && st.prog >= 0
          ? bentOwn(st.me, st.prog, st.flow).map(v => v * st.w.blade)
          : [0, 0, 0];
    // The body turns on its feet as the view does: a share of the twist.
    q.yaw += sw && st.prog >= 0 ? SWAY * tw : 0;
    // The katana's space: the camera's, tipped down BOW at most, so the guard stays upright, and
    // carried round by the chest: the view turns SWAY of its twist and the hands HANDS of it on
    // top (any more and they leave the view in a wind-up). The bend is the trunk's alone, so the
    // strike stays on the crosshair.
    const [kr, ku, kf] = basis(yaw + HANDS * tw, Math.max(pitch, -BOW), roll);
    // In a saber lock the blade is where the foe's meets it.
    sw = sw && lock ? crossed(st.clinch, [kr, ku, kf], sw) : sw;
    const keep = ([a, b, c]: Vec3): Vec3 => [
      kr[0] * a + ku[0] * b + kf[0] * c,
      kr[1] * a + ku[1] * b + kf[1] * c,
      kr[2] * a + ku[2] * b + kf[2] * c,
    ];
    // Through a plain cut the waist leads the chest (LEADS); a special keeps the arms' whole reach.
    const [tw0, bd0, ln0] =
      sw && !lock && st.prog >= 0 && !st.flow.exec && (st.me?.cut ?? 0) < SPECIAL_CUT
        ? bentOwn(st.me, shifted(st.prog, LEADS[1]), st.flow).map(v => v * st.w.blade)
        : [tw, bd, ln];
    // The held guard's trunk goes with the arms alone: the view and the hands keep their places.
    const warding = sw && !lock && !st.hunter ? st.ward : undefined;
    const waist = wardTrunk(warding, WAIST, st.prog, [tw0, bd0, ln0]);
    const chest = wardTrunk(warding, CHEST, st.prog, [tw, bd, ln]);
    for (const [j, k, a, b, c] of [
      [J.SPINE, SPINE_SHARE, ...waist],
      [J.CHEST, CHEST_SHARE, ...chest],
    ]) {
      q.rot[j] = mul(
        q.rot[j],
        mul(
          mul(axis(Y, a * k), axis(X, LOOK_BOW * clamp(pitch, -LOOK_MOST, LOOK_MOST) - b * k)),
          axis(Z, c * k),
        ),
      );
    }
    // The head goes to the camera, the planted feet stay where they are.
    const s0 = solve(q);
    const ahead: Vec3 = [-Math.sin(yaw), 0, -Math.cos(yaw)];
    // The camera goes on the nose of the head held level: turned about the vertical as the head
    // is (the twist of its rotation about y), not bowed. A head bowing to look down drops the eyes,
    // but the camera keeps the eye's height (shared/physics), so the bowed nose put on it lifted
    // the whole body: 10 cm at the lowest look, the feet off the floor, the shoulders and the cut
    // neck at the camera's height and cut by the near plane (the user, 2026-12-08: looking down,
    // the view went through the body, the Hunter's most).
    const [, hy, , hw] = s0.rot[J.HEAD];
    const nose = add(s0.pos[J.HEAD], spin(axis(Y, 2 * Math.atan2(hy, hw)), NOSE));
    // On the simulation's eye: the camera's own head tilt (headOf()) leaves the body standing; the
    // hands and what they hold stay with the camera, as a gun held before the eyes does.
    const shift = sub(
      sub(eye, headOf(st)),
      along(nose, [-ahead[0] * BEHIND, -DROP, -ahead[2] * BEHIND], st.w.plant),
    );
    // In a slide the body sits back and down from the eye (SLIDE_SEAT), so the chest drops out of
    // the bottom of the view and the lead knee shows over it.
    const seat = st.w.slide;
    // A thrust's lunge: the shoulders go forward under the eye, less so looking down at them.
    const lunge =
      sw && !lock && st.me
        ? lunged(st.me, st.prog, st.flow) * st.w.blade * clamp(1 + pitch / LUNGE_LOOK)
        : 0;
    q.at = add(
      shift,
      add(q.at, [
        ahead[0] * (lunge - SLIDE_SEAT[0] * seat),
        -SLIDE_SEAT[1] * seat,
        ahead[2] * (lunge - SLIDE_SEAT[0] * seat),
      ]),
    );
    const s = solve(q);
    const fwd: Vec3 = [-Math.sin(q.yaw), 0, -Math.cos(q.yaw)];
    for (const j of [J.THIGH_L, J.THIGH_R]) {
      // On all fours the paws go with the body, which is laid out round its head. In a slide the
      // knee keeps the gait's bend, the lead one up toward the eye (the user, 2026-12-08: the leg
      // shows), not ahead along the floor.
      const knee = mix(fwd, sub(s0.pos[j + 1], s0.pos[j]), st.w.slide);
      reach(q, s, j, along(s0.pos[j + 2], shift, wf), knee, true);
    }
    // The weapons stay out of the trunk and in sight: looking down, their grips would sink into the
    // chest or under it, so they go forward until they are clear. The katana's two grips and its
    // guard go together.
    const out = (pts: Vec3[], trunk: Trunk, facing: number, to = turn) =>
      along(
        [0, 0, 0],
        [-Math.sin(facing), 0, -Math.cos(facing)],
        Math.max(...pts.map(p => outOf(trunk, facing, eye, add(eye, to(p))))),
      );
    const [was, since] = [st.overChest, clamp(st.clock - st.overAt, 0, FALL_STEP)];
    [st.lift, st.overChest, st.overAt] = [[0, 0, 0], 0, st.clock];
    const [g0, gx] = holster(st);
    // The gun's grip, the back of its body and the top of its counter, which lie toward the chest.
    const on = ([x, y, z]: Vec3): Vec3 =>
      [0, 1, 2].map(i => g0[i] + gx[0][i] * x + gx[1][i] * y - gx[2][i] * z) as Vec3;
    // Out of the trunk standing upright and facing the look, not of the striding one: its hips turn
    // and lean at each change of direction, and the gun jumped up to 25 cm in the view with them.
    // In a slide the trunk lies back for good.
    const [a0, b0] = trunkOf(s);
    const [a1, b1] = upright(s, eye, yaw, pitch);
    const still: Trunk = [mix(a1, a0, st.w.slide), mix(b1, b0, st.w.slide)];
    // The flak shotgun has neither, and is held close: level, only its grip is kept out; looking
    // down its stock too, which would sink into the chest.
    const flaked = !!st.me?.flaked && !st.hunter;
    const rear = flaked ? [FLAK_STOCK] : [REAR, COUNTER];
    const off = out([g0, ...rear.map(on)], still, yaw);
    // In a slide the chest lies back under the eye: the weapon goes up and ahead in its space
    // (`to`, LYING_RISE), until the hand that shows, `p`, is over the line from the eye across the
    // chest, with the slide's weight (the user, 2026-12-08). That hand stays under LYING_TOP in the
    // view: looking down, the bowed chest fills it. Metres along LYING_RISE.
    const over = (p: Vec3, to: (v: Vec3) => Vec3, push: Vec3): number => {
      if (st.w.slide <= ON) {
        return 0;
      }
      const at = add(add(eye, to(p)), push);
      const up = overLying(s.pos[J.CHEST], s.pos[J.NECK], yaw, eye, at, to(LYING_RISE));
      const [, y, z] = view(sub(at, eye));
      const top = Math.max(0, LYING_TOP * z - y) / (LYING_RISE[1] - LYING_TOP * LYING_RISE[2]);
      return st.w.slide * Math.min(up, top);
    };
    const push = flaked
      ? mix(out([g0], still, yaw), off, smooth(clamp((-pitch - STOCK_FROM) / STOCK_OVER)))
      : off;
    // The hand that shows: the pistol's on its grip; a long gun's front one, its grip and stock
    // left low against the chest, where they would lie (raised by them, it filled the view).
    const long = !st.hunter && !!st.me && kindOf(st.me) >= 2;
    // Out of a slide the body stands up in four frames: the weapon comes down at LYING_FALL.
    st.overChest = Math.max(
      over(long ? fore(g0, gx, kindOf(st.me!), -1, st.me!.crossbow)[0] : g0, turn, push),
      was - LYING_FALL * since,
    );
    st.lift = add(view(push), along([0, 0, 0], LYING_RISE, st.overChest));
    const held = sw && [sw.at, along(sw.at, sw.g, -BACK), along(sw.at, sw.g, BASE)];
    const away = held && out(held, [a0, b0], q.yaw, keep);
    // The katana by its hands too, its pommel left low against the chest.
    const clear = held && away ? along(away, keep(LYING_RISE), over(held[0], keep, away)) : st.lift;
    // The gun hand's wrist: the grip is 8 cm along the fingers from it and 2 cm toward the palm.
    /** The weapon in hand by kind, for its button: the gun, the katana, the rail gun, the rifle. */
    const pk = st.me?.wield ? 1 : st.me ? kindOf(st.me) : 0;
    // The grip's tilt in the hand: a long gun's is its own (tiltOf()), but not the Hunter's, whose
    // cannon and disc only borrow the rail gun's and the rifle's flags.
    const tilt = st.hunter ? TILT : tiltOf(pk);
    const [far, palm] = holdOf(st.hunter ? 0 : pk);
    const grip = (): [Vec3, Vec3[], Vec3, Vec3] => {
      const [gp, ga] = holster(st);
      const fh = [0, 1, 2].map(i => tilt[1] * ga[2][i] - tilt[0] * ga[1][i]) as Vec3;
      return [gp, ga, fh, [0, 1, 2].map(i => gp[i] - far * fh[i] + palm * ga[0][i]) as Vec3];
    };
    let [gp, ga, fh, wrist] = grip();
    // The gun arm's elbow, tucked under the rifle while it is reloaded.
    const tuck = st.me && rifleSwaps(st) && !st.me.crossbow ? tucked(swapOf(st.me)) : 0;
    const pole = tuck > 0 ? mix(unit(POLE), RIFLE_TUCK, tuck) : POLE;
    // Aiming low the gun goes where the arm can take it with the wrist within a man's bend
    // (keepWrist()): down and out ahead of the chest, the elbow opening, rather than the hand
    // bent back on the forearm (the user, 2026-12-08). Not the Hunter's cannon, disc or wrist
    // laser, nor the ninja's or the xeno's throws, which are not held in that grip; the ninja's
    // bow is. Nor the flak shotgun, whose arm folds on purpose short of its grip (`slip` below):
    // its wrist needs that fold redone.
    const kept =
      st.w.gun > ON &&
      !sw &&
      !st.xeno &&
      !flaked &&
      !(st.ninja && (st.me?.rifled || st.me?.railed || st.me?.sided)) &&
      !(st.hunter && (st.me?.railed || st.me?.flaked || st.me?.rifled))
        ? keepWrist(
            s.pos[J.ARM_R],
            add(eye, turn(wrist)),
            turn(ga[0]),
            turn(fh),
            turn(pole),
            dist(s.pos[J.ARM_R], s.pos[J.FOREARM_R]),
            dist(s.pos[J.FOREARM_R], s.pos[J.HAND_R]),
            smooth(clamp(-pitch / WRIST_FROM)),
          )
        : undefined;
    if (kept) {
      st.lift = add(st.lift, view(mix([0, 0, 0], kept[0], st.w.gun)));
      [gp, ga, fh, wrist] = grip();
    }
    // The flak shotgun's hand is further out on its thick stock than on a long gun's grip: the arm
    // folds as if it were not, so that the gun kicks and opens where it does.
    const slip =
      flaked &&
      ([0, 1, 2].map(i => (LONG_HOLD[0] - far) * fh[i] + (palm - LONG_HOLD[1]) * ga[0][i]) as Vec3);
    // The rail gun's front grip, for the left hand.
    // Cup the fixed lower shell with the thumb along the tube as the sleeve extends.
    // The flak shotgun's fore-end lies across the palm's lower left (flakCradle()).
    const [fc, fd, fu] = st.harpoonDraw
      ? [along(along(gp, ga[2], DRAW_FORE), ga[1], DRAW_UP), ga[2], ga[0]]
      : st.me?.flaked && !st.hunter
        ? flakCradle(gp, ga, swapOf(st.me))
        : fore(gp, ga, st.me ? kindOf(st.me) : 2, st.me ? swapOf(st.me) : -1, st.me?.crossbow);
    // Off it through a reload, the hand hangs out of the view between its trips (FLAK_HIP).
    const hung = st.me?.flaked && fu ? handOff(swapOf(st.me)) : 0;
    // The katana and both fists as one piece, the wrists straight, the shoulders gone with the
    // hands (clasp()).
    const kq = { ...q, rot: q.rot.slice() };
    let [grip0, blade0, fingR, fingL]: [Vec3, Vec3, Vec3?, Vec3?] = [eye, Y];
    if (sw && !st.hunter) {
      // In the guard toward the middle of the body and up, back in a cut (GUARD_IN).
      const [at, g] = [
        add(
          add(
            eye,
            keep(
              add(
                sw.at,
                mix(
                  [0, 0, 0],
                  GUARD_IN,
                  (st.prog < 0 ? 1 : (1 - Math.sin(Math.PI * clamp(st.prog))) ** 2) * (1 - lock),
                ),
              ),
            ),
          ),
          clear,
        ),
        keep(sw.g),
      ];
      shrug(kq, s, J.ARM_R, at);
      shrug(kq, s, J.ARM_L, along(at, g, -BACK));
      [grip0, blade0, fingR, fingL] = sw.meet
        ? [at, g, undefined, undefined]
        : clasp(
            solve(kq),
            at,
            g,
            [keep(SWORD_POLES[0]), keep(SWORD_POLES[1])],
            FISTS_APART *
              (1 - BRACED * clamp(Math.max(st.braced, warded(st.ward, PART_HANDS, st.prog)))),
          );
    }
    /** The left hand's slap of the gun's battery: its weight and how far off the battery it is. */
    const pat = { w: 0, tap: 0, free: 0 };
    // At the surface the stroke stays in the water (the user, 2026-11-27): the arms take the
    // view's heading but not its pitch, so looking at the sky leaves them swimming below. Diving,
    // they go back to the view's pitch over the first SURFACED metres under the surface.
    const sink =
      st.me && st.world ? (waterAt(st.world.def, st.me.x, st.me.z) ?? 0) - SWIM_DEPTH - st.me.y : 0;
    const level = st.w.swim * clamp(1 - sink / SURFACED);
    const [sr, su, sf] = basis(yaw, pitch * (1 - level), roll);
    const stroke = (v: Vec3): Vec3 =>
      level < ON
        ? turn(v)
        : mix(
            turn(v),
            [0, 1, 2].map(i => sr[i] * v[0] + su[i] * v[1] + sf[i] * v[2]) as Vec3,
            level,
          );
    const c: HandCtx = {
      eye,
      r,
      q,
      s,
      pawed,
      wf,
      turn,
      view,
      stroke,
      sw,
      lock,
      keep,
      clear,
      kq,
      grip0,
      blade0,
      fingR,
      fingL,
      pk,
      gp,
      ga,
      fh,
      wrist,
      pole,
      elbow: kept && st.w.gun > ON ? kept[1] : undefined,
      slip,
      fu,
      fc,
      fd,
      hung,
      pat,
      key: eye,
      keyW: 0,
    };
    for (const sd of [-1, 1]) {
      poseHand(st, c, sd);
    }
    const by = holderOf(st.me.id);
    if (by) {
      clutch(q, by, yaw, st.curls);
    }
    return finishPose(st, q, eye, turn, [r, u, f], pat);
  };
