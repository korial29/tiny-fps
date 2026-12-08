import { offWall } from './push';
import type { Vec3 } from '../mesh';
import { JOINT as J, PARENT, axis, mul, slerp, solve, turn } from '../rig';
import type { Quat } from '../rig';
import { arms } from '../weapons/kit';
import { SOLE, TAU, X, Y, Z, clamp, ease, frame, inv, limb, lin, perp, unit } from './maths';
import { MOVE, SIT, tipped } from './moves';
import { UP, W } from './constants';
import type { State } from './state';
import { cross } from '../mesh';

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
  const goals: [number, number, Vec3, Vec3, Quat][] = [];
  const { pos, rot: wr } = solve(me.out);
  const pel = pos[J.PELVIS];
  const hand = (s: number) => (s < 0 ? J.HAND_L : J.HAND_R);
  const foot = (s: number) => (s < 0 ? J.FOOT_L : J.FOOT_R);
  const flat = mul(axis(Y, me.yaw), axis(X, -0.2));
  const hang = clamp(sw(MOVE.HANG) + sw(MOVE.CLIMB));
  if (hang > 0.002) {
    const [gx, gz, nx, nz, e] = me.lip;
    const d = 0.4 + 0.14 * me.sp[UP];
    // The hands stay on the lip and, once the shoulders pass over it, slide in under them. The
    // body rises no higher than the arms let it: it is held there, the arms straight, until the
    // climb is over, then stands up fast.
    const ends = [-1, 1].map(s => {
      const a = pos[hand(s) - 2];
      const k = Math.max(d, (a[0] - gx) * nx + (a[2] - gz) * nz);
      const t: Vec3 = [gx + nx * k - nz * s * 0.21, e + 0.03, gz + nz * k + nx * s * 0.21];
      const h = (a[0] - t[0]) ** 2 + (a[2] - t[2]) ** 2;
      return [
        t,
        a[1] - t[1] - Math.sqrt(Math.max(((me.ARM + me.FORE) * 0.97) ** 2 - h, 0)),
      ] as const;
    });
    const drop = hang ** 4 * clamp(Math.max(...ends.map(c => c[1]))); // a metre at most
    me.out.at[1] -= drop;
    pos.forEach(q => (q[1] -= drop));
    [-1, 1].forEach((s, i) =>
      goals.push([hand(s), hang, ends[i][0], D(s * 0.8, 0, 0.6), frame([0, s, 0], [nx, 0, nz])]),
    );
    // The feet come up on the ledge, the left one when the hips are over its lip, and ahead of them as they go in.
    const pa = (pel[0] - gx) * nx + (pel[2] - gz) * nz;
    const f = Math.max(0.58, pa + 0.45);
    [-1, 1].forEach(s =>
      goals.push([
        foot(s),
        sw(MOVE.CLIMB) * (s < 0 ? clamp((pa - 0.25) * 4) : clamp(me.sp[UP] * 2 - 0.4)),
        [gx + nx * f - nz * s * 0.1, e + SOLE, gz + nz * f + nx * s * 0.1],
        [nx, 0.5, nz],
        frame([-nz, 0, nx], [0, -1, 0]),
      ]),
    );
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
  [-1, 1].forEach(s => {
    // A wall jump lets go of the wall at once: its own pose has the push (kick.ts).
    const w = sw(s < 0 ? MOVE.WALL_L : MOVE.WALL_R) * (1 - offWall(me.leap));
    if (w > 0.002) {
      const [wx, wz] = me.wn;
      // Each foot on the wall in its stance, flat against it, and off it in the swing, the body
      // leaning out over them (the user, 2026-11-09); the far hand free.
      [s, -s].forEach((k, i) => {
        const u = (me.ph + 0.5 * i) % 1;
        const down = u < 0.55;
        const t = down ? u / 0.55 : (u - 0.55) / 0.45;
        const lift = down ? 0 : Math.sin(Math.PI * t);
        const z = (down ? 2 * t - 1 : 1 - 2 * ease(t)) * (i ? 0.4 : 0.3);
        goals.push([
          foot(k),
          w,
          R(s * (0.34 - 0.2 * lift), pel[1] - (i ? 0.62 : 0.52) + 0.3 * lift, z),
          D(-s * 0.7, 1, -1),
          slerp(flat, frame(cross([wx, 0, wz], D(0, 0, -1)), [wx, 0, wz]), 1 - lift),
        ]);
        const v = Math.cos(TAU * (me.ph + 0.5 * (1 - i)));
        goals.push([
          hand(k),
          w,
          i
            ? R(-s * 0.5, pel[1] + 0.3 + 0.12 * v, 0.2 * v)
            : R(s * 0.37, pel[1] + 0.3 + 0.05 * v, 0.1 * v),
          D(i ? -s * 0.7 : 0, i ? 0 : -0.5, 0.7),
          i ? frame([0, k, 0], D(0, 0, -1)) : frame([-k * wx, 0, -k * wz], D(0, 0, -1)),
        ]);
      });
    }
  });
  const slide = sw(MOVE.SLIDE);
  if (slide > 0.002) {
    // On the back hip: the right leg out ahead, the left foot flat by the hip, the left hand down behind.
    const y = me.at[1];
    goals.push(
      [J.FOOT_R, slide, R(0.12, y + SOLE + 0.14, -0.85, pel), D(0.1, 1, -0.3), flat],
      [J.FOOT_L, slide, R(-0.2, y + SOLE, -0.3, pel), D(-0.4, 1, -0.1), flat],
      [
        J.HAND_L,
        slide,
        R(-0.4, y + 0.03, 0.4, pel),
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
  goals.forEach(([j, k, t, h, o]) => {
    const [a, arm, w] = [j - 2, j < J.THIGH_L, k * k];
    // The end and the bend of the limb as the pose built so far has them, moved toward the goal.
    const bend = lin(lin(pos[a + 1], 1, pos[a], -1), 1, turn(wr[a], [0, 0, arm ? 1 : -1]), 0.05);
    const [e, u] = [lin(pos[j], 1 - w, t, w), (v: Vec3) => unit(lin(v, 1, pos[a], -1))];
    const f = lin(unit(perp(bend, u(pos[j]))), 1 - w, unit(perp(h, u(t))), w);
    const [qa, qb] = arm ? limb(pos[a], e, f, me.ARM, me.FORE, -1) : limb(pos[a], e, f);
    // The upper arm's rest bone leans 0.1 rad off the vertical: turn it back before aiming.
    const ua = arm ? mul(qa, axis(Z, a == J.ARM_L ? 0.1 : -0.1)) : qa;
    rot[a] = mul(inv(wr[PARENT[a]]), ua);
    rot[a + 1] = mul(inv(ua), qb);
    rot[j] = slerp(rot[j], mul(inv(qb), o), w);
  });
};
