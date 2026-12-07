import { BLOW, PUNCHES } from '../../shared/constants/health';
import { GRAB_GAP } from '../../shared/constants/movement';
import { PLAYER_R, SWIM_DEPTH } from '../../shared/constants/core';
import { TAU, eyeHeight, speedOf } from '../../shared/physics';
import { strokeShare } from '../gait/moves';
import { smooth } from '../duel/clinch';
import { LEFT_IN, PUSH, crossed } from '../duel/own';
import type { Hold } from '../duel/own';
import { SIDE, blowOf, thrown } from '../gait/fists';
import { frame } from '../gait/maths';
import { FIRE_KEY } from '../hunter/computer';
import { tiltOf, holdOf, curlOf, LONG_HOLD, kindOf } from '../gun/kinds';
import { PLASMA_FIST } from '../gun/plasma/constants';
import { REAR, TILT } from '../gun/sidearm';
import { fore, swapOf } from '../gun/reload';
import { ease, span } from '../shape/ease';
import { flakCradle, handOff } from '../gun/flak';
import { FLAK_STOCK } from '../gun/flak/constants';
import { BASE, BEHIND as BACK } from '../katana/constants';
import { BOW } from '../katana/poses';
import { SWAY, bent } from '../katana/progress';
import { add, basis, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn as spin } from '../rig';
import type { Pose, Quat } from '../rig';
import { DISC_CURL } from '../hunter/disc';
import { aimArm } from '../hunter/repeater/view';
import { ID } from '../store';
import { AWAY, SURFACED, BEHIND, DROP, POLE, X, Y, Z, clamp, dist, inv } from './constants';
import {
  CANNON_STEADY,
  COMPUTER,
  COMPUTER_POLE,
  GUARD,
  GUARD_CURL,
  LUNGE_L,
  POKE,
  RAKE_DOWN,
  RAKE_UP,
  TUCK,
  counter,
} from './fingers';
import { CURLS, ROLLS, devour, loop, strokeHand } from './motion';
import { swimHand } from '../xeno/swim/hand';
import { HANDS, across, along, outOf, reach, shrug, trunkOf, upright } from './reach';
import type { Trunk } from './reach';
import type { Body } from './types';
import { clasp } from './wield';
import type { BodyState } from './state';
import { holster, blade } from './aim';
import { finishPose } from './pose-finish';
import { leftHand, wieldSword } from './weapons';
import {
  AIR,
  BITE_X,
  BITE_Y,
  BITE_Z,
  BRACED,
  BRACER_DOWN,
  CHEST_SHARE,
  CLUTCH,
  COUNTER,
  CURL,
  CURL_SPRINT,
  DASH,
  DISC_OFF,
  DRAWN,
  DRAW_FORE,
  DRAW_UP,
  FEAST_X,
  FEAST_Y,
  FEAST_Z,
  FISTS_APART,
  FLAIL_HZ,
  GRIP_CURL,
  GUARD_BOB,
  GUARD_IN,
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
  LEDGE_LOW,
  LEDGE_NEAR,
  LIP_APART,
  LIP_OVER,
  LIP_SHORT,
  LOCK_BEND,
  LOCK_CHEST,
  LOOK_BOW,
  LOOK_MOST,
  LUNGE,
  NOSE,
  OPEN_AIR,
  OPEN_DASH,
  OPEN_FEAST,
  OPEN_FLAT,
  OPEN_REEL,
  PALM_FLAT,
  PALM_RAKE,
  PRESS_COOL,
  PRESS_IN,
  PRESS_OVER,
  RAKE_CROSS,
  RAKE_HOOK,
  RAKE_RISE,
  READ_CURL,
  REEL_FLAIL_Y,
  REEL_FLAIL_Z,
  REEL_X,
  REEL_Y,
  REEL_Z,
  RISE,
  SLIDE_L,
  SLIDE_R,
  SPINE_SHARE,
  STOCK_FROM,
  STOCK_OVER,
  SWING_PACE,
  SWING_SPRINT,
  SWORD_POLES,
  TUCK_CURL,
  WALL,
} from './data/pose';
import { ON } from './data/left-hand';
import { SPRINT_SWAY } from './data/aim';

export const poseOf =
  (st: BodyState): Body['pose'] =>
  (eye, yaw, pitch, roll = 0) => {
    if (!st.me || st.me.down || dist(eye, [st.me.x, st.me.y + eyeHeight(st.me), st.me.z]) > AWAY) {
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
        !st.ninja &&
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
          ? bent(st.me, st.prog).map(v => v * st.w.blade)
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
    for (const [j, k] of [
      [J.SPINE, SPINE_SHARE],
      [J.CHEST, CHEST_SHARE],
    ]) {
      q.rot[j] = mul(
        q.rot[j],
        mul(
          mul(axis(Y, tw * k), axis(X, LOOK_BOW * clamp(pitch, -LOOK_MOST, LOOK_MOST) - bd * k)),
          axis(Z, ln * k),
        ),
      );
    }
    // The head goes to the camera, the planted feet stay where they are.
    const s0 = solve(q);
    const ahead: Vec3 = [-Math.sin(yaw), 0, -Math.cos(yaw)];
    const nose = add(s0.pos[J.HEAD], spin(s0.rot[J.HEAD], NOSE));
    const shift = sub(
      eye,
      along(nose, [-ahead[0] * BEHIND, -DROP, -ahead[2] * BEHIND], st.w.plant),
    );
    q.at = add(q.at, shift);
    const s = solve(q);
    const fwd: Vec3 = [-Math.sin(q.yaw), 0, -Math.cos(q.yaw)];
    for (const j of [J.THIGH_L, J.THIGH_R]) {
      // On all fours the paws go with the body, which is laid out round its head.
      reach(q, s, j, along(s0.pos[j + 2], shift, wf), fwd, true);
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
    st.lift = [0, 0, 0];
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
    st.lift = view(
      flaked
        ? mix(out([g0], still, yaw), off, smooth(clamp((-pitch - STOCK_FROM) / STOCK_OVER)))
        : off,
    );
    const clear = sw
      ? out([sw.at, along(sw.at, sw.g, -BACK), along(sw.at, sw.g, BASE)], [a0, b0], q.yaw, keep)
      : st.lift;
    // The gun hand's wrist: the grip is 8 cm along the fingers from it and 2 cm toward the palm.
    const [gp, ga] = holster(st);
    /** The weapon in hand by kind, for its button: the gun, the katana, the rail gun, the rifle. */
    const pk = st.me?.wield ? 1 : st.me ? kindOf(st.me) : 0;
    // The grip's tilt in the hand: a long gun's is its own (tiltOf()), but not the Hunter's, whose
    // cannon and disc only borrow the rail gun's and the rifle's flags.
    const tilt = st.hunter ? TILT : tiltOf(pk);
    const fh = [0, 1, 2].map(i => tilt[1] * ga[2][i] - tilt[0] * ga[1][i]) as Vec3;
    const [far, palm] = holdOf(st.hunter ? 0 : pk);
    const wrist = [0, 1, 2].map(i => gp[i] - far * fh[i] + palm * ga[0][i]) as Vec3;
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
        : fore(gp, ga, st.me ? kindOf(st.me) : 2, st.me ? swapOf(st.me) : -1);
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
            FISTS_APART * (1 - BRACED * st.braced),
          );
    }
    /** The left hand's slap of the gun's battery: its weight and how far off the battery it is. */
    const pat = { w: 0, tap: 0 };
    /** The wrist computer's fire key in the world and how far up it is read, once the left arm is posed. */
    let [key, keyW]: [Vec3, number] = [eye, 0];
    // At the surface the stroke stays in the water (the user, 2026-11-27): the arms take the
    // view's heading but not its pitch, so looking at the sky leaves them swimming below. Diving,
    // they go back to the view's pitch over the first SURFACED metres under the surface.
    const sink = st.me && st.world ? (st.world.def.water ?? 0) - SWIM_DEPTH - st.me.y : 0;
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
    for (const sd of [-1, 1]) {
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
      h = mix(h, DASH, st.w.dash);
      // Firing the rail gun on a wall takes both hands off it.
      const toWall = st.w.wall * clamp(st.side * sd) * (st.me?.railed ? 1 - st.w.gun : 1);
      h = mix(h, WALL, toWall);
      h = mix(h, sd > 0 ? SLIDE_R : SLIDE_L, st.w.slide);
      // The xenomorph swims as an eel, its arms back along its flanks (xeno/swim/hand.ts).
      const swum = st.xeno
        ? swimHand(st.swim, sd)
        : strokeHand(st.swimPh, sd, strokeShare(st.me ? speedOf(st.me) : 0));
      h = mix(h, swum, st.w.swim);
      // Reeling from a tackle: the hands thrown out and up, flailing against each other.
      const flail = Math.sin(st.clock * FLAIL_HZ + (sd > 0 ? Math.PI : 0));
      // A punch (no weapon at all, FIRE) drives the striking fist of its blow (SIDE) up to the
      // middle of the view and brings the other into its lower corner, drawn back. A hook comes
      // round from the side, a lunge goes further out.
      const jab = st.me ? thrown(st.me, st.xeno) : 0;
      const blow = st.me ? blowOf(st.me, st.xeno) : 0;
      const strikes = sd == SIDE[blow];
      const fist: Vec3 =
        blow == BLOW.HOOK
          ? [HOOK_X + HOOK_SWING * Math.sin(Math.PI * jab), HOOK_Y, HOOK_Z]
          : blow == BLOW.LUNGE
            ? LUNGE
            : JAB;
      // The xenomorph's claws rake (the user, 2026-11-23: a richer swipe than a punch): the
      // striking hand flies up and out on its side, claws spread, slashes down and across the view
      // through the strike, then comes back; the other is drawn back as a punch's. `rake`: the
      // share of a claw's swing (-1 for none), `clutch` how much the striking hand follows it.
      const rake =
        st.me?.swing && strikes && (blow == BLOW.CLAW_L || blow == BLOW.CLAW_R)
          ? 1 - st.me.swing / PUNCHES[blow].ticks
          : -1;
      const clutch = rake < 0 ? 0 : Math.min(1, CLUTCH * (1 - rake));
      h = mix(
        h,
        rake < 0
          ? strikes
            ? fist
            : DRAWN
          : mix(
              mix(h, RAKE_UP, ease(span(rake, 0, RAKE_RISE))),
              RAKE_DOWN,
              ease(span(rake, RAKE_RISE, RAKE_CROSS)),
            ),
        rake < 0 ? jab : clutch,
      );
      h = mix(h, [REEL_X, REEL_Y + REEL_FLAIL_Y * flail, REEL_Z + REEL_FLAIL_Z * flail], st.w.stun);
      // A glory kill: both claws up in the view holding the prey, torn apart as the bite goes in.
      const bite = st.me?.lock ? Math.max(devour(st.me.lock), 0) : 0;
      h = mix(
        h,
        [FEAST_X + BITE_X * bite, FEAST_Y - BITE_Y * bite, FEAST_Z - BITE_Z * bite],
        st.w.feast,
      );
      if (st.grip) {
        // On the ledge's lip, a hand-width apart along the wall, the right hand on the right.
        let [tx, tz] = [-st.grip.dz, st.grip.dx];
        if (dot([tx, 0, tz], r) < 0) {
          [tx, tz] = [-tx, -tz];
        }
        // The wrist a hand's length short of the lip, the fingers over it.
        const lip = PLAYER_R + GRAB_GAP - LIP_SHORT;
        const at: Vec3 = [
          st.grip.x + st.grip.dx * lip + tx * LIP_APART * sd,
          st.grip.y + LIP_OVER,
          st.grip.z + st.grip.dz * lip + tz * LIP_APART * sd,
        ];
        // Rising past it the hands push down on it and stay in the lower view.
        const [px, py, pz] = view(sub(at, eye));
        h = mix(h, [px * sd, Math.max(py, LEDGE_LOW), Math.max(pz, LEDGE_NEAR)], st.w.plant);
      }
      // The weapons take the hand unless it is on a ledge or a wall or reeling. The katana takes
      // both hands.
      const free = 1 - clamp(st.w.plant + toWall + st.w.stun);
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
        [OPEN_DASH, st.w.dash],
        [OPEN_FLAT, toWall],
        [OPEN_FLAT, st.w.slide],
        [loop(CURLS, st.swimPh), st.w.swim],
        [OPEN_FLAT, st.w.plant],
        [OPEN_REEL, st.w.stun],
        [OPEN_FEAST, st.w.feast],
      ]) {
        curl += (open - curl) * t;
      }
      // Raking, the striking hand's claws spread wide up to the strike, then hook in as it tears
      // through.
      curl += (RAKE_HOOK * +(rake > RAKE_CROSS) - curl) * clutch;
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
      const pole = mix(POLE, COMPUTER_POLE, reading);
      let bend = stroke([pole[0] * sd, pole[1], pole[2]]);
      if (typing > ON) {
        // The elbow where the forearm runs along POKE into the wrist: the arm bends toward it.
        const fore = dist(s.pos[J.FOREARM_R], s.pos[J.HAND_R]);
        const elbow = along(to, unit(turn(POKE)), -fore);
        bend = mix(bend, unit(sub(elbow, mix(s.pos[J.ARM_R], to, 0.5))), typing);
      }
      const off = sd > 0 && slip ? along([0, 0, 0], turn(slip), st.hold) : undefined;
      reach(q, s, arm, to, bend, false, off);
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
      // raking, it turns to face the way of the slash.
      q.rot[arm + 2] = axis(
        Y,
        sd *
          (1 +
            PALM_FLAT * (st.w.plant + st.w.slide) +
            PALM_RAKE * clutch +
            st.w.swim * loop(ROLLS, st.swimPh)),
      );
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
      const aiming = sd > 0 ? ease(st.raised) * free : 0;
      if (aiming > ON) {
        aimArm(q, s, eye, turn, st.target, aiming, {
          phase: st.gait.phase,
          amp: st.w.amp * (1 + SPRINT_SWAY * st.w.sprint),
          clock: st.clock,
          since: st.loosed,
          rocket: st.rocketed,
        });
        // A tight fist, as round the blades' grip.
        st.curls[1] += (1 - st.curls[1]) * aiming;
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
    }
    return finishPose(st, q, eye, turn, view, [r, u, f], pat);
  };
