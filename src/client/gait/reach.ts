import { wallGoals } from './wallrun';
import type { Goal } from './wallrun';
import type { Vec3 } from '../mesh';
import { basis, cross, dot } from '../mesh';
import { gripsAt } from '../assault/gun/rider';
import { GUN_AFTER, GUN_ELBOW, GUN_HANG, GUN_KNUCKLES, GUN_LIFE, GUN_PALM, KICK } from './data/gun';
import { fistOn, kickOf } from './gun';
import { drift } from '../ready/life';
import type { Quat } from '../rig';
import { JOINT as J, PARENT, axis, mul, slerp, solve, turn } from '../rig';
import { arms } from '../weapons/kit';
import { SOLE, TAU, X, Y, Z, clamp, frame, inv, limb, lin, palmOn, perp, unit } from './maths';
import { BALL, dorsiOver, dorsiPast, reachOf, soleIn, wristIn } from './joints';
import { PLAYER_R } from '../../shared/constants/core';
import { MOVE, SIT, tipped } from './moves';
import { W } from './constants';
import { SLIDE_FOOT } from './data/slide';
import { ON_WALL } from '../clip/wallrun';
import { ledgeGoals } from './ledge';
import type { State } from './state';

/**
 * A knee's way `f` for the leg of side `side` from the hip `hip` to `e`: in the leg's plane through
 * the hinge across the pelvis (world rotation `pelvis`), out from it as far as `f` goes out, never
 * in toward the other leg (the user rejects knock-knees).
 */
const unsplay = (f: Vec3, e: Vec3, hip: Vec3, pelvis: Quat, side: number): Vec3 => {
  const across = turn(pelvis, X);
  const v = unit(lin(e, 1, hip, -1));
  const k = cross(across, v);
  const out = Math.max(0, side * dot(unit(perp(f, v)), across));
  return lin(dot(k, f) < 0 ? lin(k, -1, k) : k, 1, across, side * out);
};

/**
 * Places the hands and feet that touch the world, by two-bone IK over the pose built so far, as
 * much as their move has blended in: the hands on a ledge, a foot over its lip, the sole and the
 * hand on a wall, the lead foot and a hand of a slide. Elbows point back and out, knees ahead.
 */
export const reach = (me: State) => {
  const sw = (k: number) => me.sp[W + 2 * k];
  const { rot } = me.out;
  const [cs, sn] = [Math.cos(me.yaw), Math.sin(me.yaw)];
  /** The point `x` right, `z` back of `b` (the feet origin), at the height `y`. */
  const R = (x: number, y: number, z: number, b = me.at): Vec3 => [
    b[0] + x * cs + z * sn,
    y,
    b[2] + z * cs - x * sn,
  ];
  /** A direction: the same, from nowhere. */
  const D = (x: number, y: number, z: number) => R(x, y, z, [0, 0, 0]);
  const goals: Goal[] = [];
  const { pos, rot: wr } = solve(me.out);
  const pel = pos[J.PELVIS];
  const hand = (s: number) => (s < 0 ? J.HAND_L : J.HAND_R);
  const foot = (s: number) => (s < 0 ? J.FOOT_L : J.FOOT_R);
  const flat = mul(axis(Y, me.yaw), axis(X, -0.2));
  const [hung, climb] = [sw(MOVE.HANG), sw(MOVE.CLIMB)];
  /** The goals of the ledge (ledge.ts), whose hands and feet are kept within a man's (joints.ts). */
  let held = [0, 0];
  const hang = clamp(hung + climb);
  if (hang > 0.002) {
    // The hands on the top and the feet on the wall (ledge.ts). The body rises no higher than the
    // arms let it: lowered so that each hand on the top is within their reach.
    const from = goals.length;
    ledgeGoals(me, hung, climb, pel, D, goals);
    held = [from, goals.length];
    let drop = 0;
    for (const [j, w, t] of goals.slice(from)) {
      if (j == J.HAND_L || j == J.HAND_R) {
        const a = pos[j - 2];
        const h = (a[0] - t[0]) ** 2 + (a[2] - t[2]) ** 2;
        const over = a[1] - t[1] - Math.sqrt(Math.max(((me.ARM + me.FORE) * 0.97) ** 2 - h, 0));
        drop = Math.max(drop, clamp(over) * w);
      }
    }
    drop *= hang ** 4;
    me.out.at[1] -= drop;
    pos.forEach(q => (q[1] -= drop));
  }
  const cl = sw(MOVE.CLING);
  if (cl > 0.002) {
    // On the wall's face, a body's radius ahead: the hands high and the feet low, each pair
    // reaching in turn as it climbs.
    const [nx, nz] = me.cn;
    const on = (s: number, y: number, w: number): Vec3 => [
      me.at[0] + nx * 0.32 - nz * s * w,
      y,
      me.at[2] + nz * 0.32 + nx * s * w,
    ];
    [-1, 1].forEach(s => {
      const v = Math.sin(TAU * (me.cph + (s > 0 ? 0.5 : 0)));
      goals.push([
        hand(s),
        cl,
        on(s, pel[1] + 0.72 + 0.14 * v, 0.24),
        D(s * 0.8, 0, 0.6),
        frame([0, s, 0], [nx, 0, nz]),
      ]);
      goals.push([
        foot(s),
        cl,
        on(s, pel[1] - 0.62 - 0.12 * v, 0.15),
        [nx, 0.5, nz],
        frame([-nz, 0, nx], [0, -1, 0]),
      ]);
    });
  }
  // The goals on a wall: their feet keep the ankle in its range (soleIn() below).
  const walled = [goals.length, 0];
  [-1, 1].forEach(s => {
    // A wall jump lets go of the wall (wallGoals()): its own pose has the push (kick.ts).
    const w = sw(s < 0 ? MOVE.WALL_L : MOVE.WALL_R);
    if (w > 0.002) {
      wallGoals(me, s, w, pel, goals);
    }
  });
  walled[1] = goals.length;
  /** The way to the wall run along. */
  const way: Vec3 = [me.wn[0], 0, me.wn[1]];
  const slide = sw(MOVE.SLIDE);
  if (slide > 0.002) {
    // Side-on (the user, 2026-12-08): the left leg out ahead and across, its
    // knee bent up toward the eye; the right folded under, its knee out to the right; the left
    // hand down on the floor by the hip.
    const y = me.at[1];
    goals.push(
      [J.FOOT_L, slide, R(-0.25, y + SOLE + 0.03, -0.65, pel), D(-0.1, 1, 0), flat],
      [J.FOOT_R, slide, R(0.1, y + SOLE, -0.28, pel), D(0.45, 0.15, -0.7), flat],
      [
        J.HAND_L,
        slide,
        R(-0.3, y + 0.03, 0.15, pel),
        D(-0.7, 0, 0.7),
        frame([0, -1, 0], D(-1, 0, 0)),
      ],
    );
  }
  const ride = clamp(sw(MOVE.RIDE));
  if (ride > 0.002 && me.sat) {
    // The feet in the footwell, the knees up; the driver's hands on the yoke, which turns with
    // the wheels.
    const q = mul(axis(Y, me.yaw), tipped(me.sat, ride));
    const S = (x: number, y: number, a: number): Vec3 =>
      lin(me.at as Vec3, 1, turn(q, [x, y, -a]), 1);
    const V = (x: number, y: number, a: number) => turn(q, [x, y, -a]);
    const flat = mul(q, axis(X, SIT.toes));
    [-1, 1].forEach(s =>
      goals.push([foot(s), ride, S(s * SIT.wide, SIT.ankle, SIT.ahead), V(s * 0.25, 1, 0.4), flat]),
    );
    const grip = frame(V(1, 0, 0), V(0, 0.35, 0.94));
    if (!me.sat.s) {
      arms
        .grips(me.sat.steer)
        .forEach(([x, y, a], i) =>
          goals.push([
            hand(i ? 1 : -1),
            ride,
            S(x, y, a - 0.075),
            V(i ? 0.7 : -0.7, -1, -0.2),
            grip,
          ]),
        );
    } else {
      // A rider's left hand lies on his thigh; the right one too with a weapon in it, its barrel
      // ahead, and holds the rail beside him without.
      const lap = frame(V(1, 0, 0), V(0, -0.25, 0.97));
      goals.push([J.HAND_L, ride, S(-0.13, 0.4, 0.2), V(-0.8, -0.4, -1), lap]);
      goals.push(
        me.armed
          ? [J.HAND_R, ride, S(0.15, 0.42, 0.22), V(0.8, -0.4, -1), lap]
          : [
              J.HAND_R,
              ride,
              S(0.27, 0.4, 0.22),
              V(0.6, -0.5, -1),
              frame(V(0, 0.3, 1), V(0.35, -0.5, 0.8)),
            ],
      );
    }
  }
  const gun = me.gun;
  if (gun && me.mount > 0.002) {
    // At a bunker's gun: each fist round its spade grip, the knuckles out, the elbows out and down.
    const axes = basis(gun.yaw, gun.pitch);
    const [r, u, f] = axes;
    const G = ([x, y, z]: Vec3): Vec3 => lin(lin(r, x, u, y), 1, f, -z);
    gripsAt(gun.seat, gun.yaw, gun.pitch).forEach((at, i) => {
      const s = i ? 1 : -1;
      if (me.own) {
        goals.push([
          hand(s),
          me.mount,
          lin(at, 1, G(GUN_KNUCKLES), -GUN_PALM),
          G([s * GUN_ELBOW[0], GUN_ELBOW[1], GUN_ELBOW[2]]),
          frame(G(X), unit(G(GUN_KNUCKLES))),
        ]);
        return;
      }
      // As others see him: the elbows hang whatever the pitch, never still; each bolt's kick goes
      // into the palms, then has the elbows out (gun.ts).
      const [across, along] = fistOn(me, s, axes);
      const out =
        GUN_HANG[i] +
        GUN_LIFE.elbow[0] * drift(me.time, me.q.id * 11 + 101 + i, GUN_LIFE.elbow[1 + i]) +
        KICK.elbow[0] * kickOf(me, KICK.elbow[1], 111 + i);
      goals.push([
        hand(s),
        i ? me.mount : me.mount ** GUN_AFTER,
        lin(lin(at, 1, along, -GUN_PALM), 1, f, -KICK.hand[0] * kickOf(me, KICK.hand[1], 121 + i)),
        [r[0] * s * out, -1, r[2] * s * out],
        frame(across, along),
      ]);
    });
  }
  goals.forEach((goal, g) => {
    const [j, k, , h] = goal;
    let [, , t, , o] = goal;
    // Most goals have no sixth item: reading past an array's end is slow.
    const back = goal.length > 5 ? goal[5] : undefined;
    const [a, arm, w] = [j - 2, j < J.THIGH_L, k * k];
    const kept = g >= held[0] && g < held[1];
    // The end and the bend of the limb as the pose built so far has them, moved toward the goal.
    const bend = lin(lin(pos[a + 1], 1, pos[a], -1), 1, turn(wr[a], [0, 0, arm ? 1 : -1]), 0.05);
    const u = (v: Vec3) => unit(lin(v, 1, pos[a], -1));
    const solveTo = (to: Vec3) => {
      const e = lin(pos[j], 1 - w, to, w);
      const f = lin(unit(perp(bend, u(pos[j]))), 1 - w, unit(perp(h, u(to))), w);
      return arm
        ? limb(pos[a], e, f, me.ARM, me.FORE, -1)
        : limb(pos[a], e, unsplay(f, e, pos[a], wr[J.PELVIS], a == J.THIGH_R ? 1 : -1));
    };
    let [qa, qb] = solveTo(t);
    // A hand's back's way: as much of the palm laid flat as it is long.
    const flat = back ? Math.hypot(...back) : 1;
    // A flat hand's fingers lead the way its goal's point.
    let end = mul(inv(qb), back ? palmOn(qb, back, turn(o, [0, -1, 0])) : o);
    if (!arm && g >= walled[0] && g < walled[1]) {
      // A sole on a wall tipped further than the ankle turns over the shin's lean rolls back
      // within it (joints.ts); one on the wall's face stays on it: the ankle goes in toward the
      // wall as far as the roll took the sole's rim off it.
      const sd = j == J.FOOT_L ? -1 : 1;
      const rolled = soleIn(end, sd);
      if (rolled !== end) {
        const r0 = reachOf(o, way);
        o = mul(qb, rolled);
        const at = t[0] - me.at[0];
        if (at * way[0] + (t[2] - me.at[2]) * way[2] + r0 > PLAYER_R - ON_WALL) {
          t = lin(t, 1, way, r0 - reachOf(o, way));
          [qa, qb] = solveTo(t);
        }
        // The shin moved with the ankle: what is still past its tilt, without moving it again.
        end = soleIn(mul(inv(qb), o), sd);
      }
      // Off it, swung through, the toes point down rather than fold past the ankle's bend.
      const over = dorsiPast(end);
      if (over > 0) {
        end = mul(end, axis(X, -over));
      }
    }
    if (kept && !arm) {
      // A foot folded past the ankle's reach turns on its ball, toes down (or off the wall), the
      // ankle moved so that the ball stays where it was.
      for (let n = 0; n < 2; n++) {
        const over = dorsiOver(slerp(qb, mul(qb, end), w), qb);
        if (over <= 0) {
          break;
        }
        const turned = mul(qb, mul(axis(X, -over - 1e-4), mul(inv(qb), o)));
        const [b0, b1] = [turn(o, BALL), turn(turned, BALL)];
        t = lin(lin(t, 1, b0, 1), 1, b1, -1);
        o = turned;
        [qa, qb] = solveTo(t);
        end = mul(inv(qb), o);
      }
    }
    // The upper arm's rest bone leans 0.1 rad off the vertical: turn it back before aiming.
    const ua = arm ? mul(qa, axis(Z, a == J.ARM_L ? 0.1 : -0.1)) : qa;
    rot[a] = mul(inv(wr[PARENT[a]]), ua);
    rot[a + 1] = mul(inv(ua), qb);
    if (flat > 0.002) {
      rot[j] = slerp(rot[j], end, w * flat);
    }
    if (kept && arm) {
      // The hand pivots on the top rather than bend the wrist past a man's.
      const fore = turn(qb, [0, 1, 0]);
      rot[j] = mul(inv(qb), wristIn(mul(qb, rot[j]), fore, j == J.HAND_L ? -1 : 1));
    }
  });
  if (slide > 0.002) {
    // The folded foot lies on its side under the thigh, pointed back along its shin (the ankle
    // turned with it, not wrung flat on the floor); the floor keeps it out of it (floor.ts).
    rot[J.FOOT_R] = slerp(rot[J.FOOT_R], axis(X, SLIDE_FOOT), slide * slide);
  }
};
