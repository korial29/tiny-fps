// The Dictator's body as his acts pose it (acts/): a list of numbers a part, in his own frame (x to
// his right, y up from the floor, -z ahead), so that two stances blend part by part, each at its own
// time, and the pose built from it (embody()): the knees that are down stay on their spots of the
// floor, the feet and the hands go where they are told, a katana drags or stands on its point.
import { FIST, ik, reach } from '../../body/reach';
import { hinged } from '../../body/wield';
import { frame } from '../../gait/maths';
import { C, S, TIP } from '../../katana/constants';
import { cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { IDENTITY, JOINT as J, RESTS, axis, mul, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { inv } from '../../body/constants';
import { along } from '../../shape/vec';
import { LEG } from './data';

const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/**
 * A stance, radians and metres. `hips`: the pelvis's place. `pelvis` to `head`: bowed forward,
 * turned to his left, leaned to his left, each on the one under it. `clavL`, `clavR`: the shoulder
 * up, forward. `legL`, `legR`: the ankle's place, the knee's (its spot on the floor when it is
 * down, else the way it points), the sole tipped toes down, how much the knee is down (0 to 1).
 * `armL`, `armR`: the wrist's place, how much of it is told from the shoulder (1) rather than from
 * his feet (0), the way the elbow, the fingers and the back of the hand point. `drag`: the katana in
 * his hanging right hand, its point left on the floor. `plant`: the katana stood on its point (0
 * to 1) and that point's place (x, z). `blade`: how much the katana in his right hand points the
 * way told (0 to 1), that way,
 * how much his left hand holds the hilt behind the right one, and how far the right wrist is cocked
 * back holding it (radians), there and with `drag`.
 */
export interface Body {
  hips: number[];
  pelvis: number[];
  spine: number[];
  chest: number[];
  neck: number[];
  head: number[];
  clavL: number[];
  clavR: number[];
  legL: number[];
  legR: number[];
  armL: number[];
  armR: number[];
  drag: number[];
  plant: number[];
  blade: number[];
}
export type Part = keyof Body;
/** Any stance: a list of numbers a part (the Jarl's too, jarl/acts/body.ts). */
export type Parts<B> = { [K in keyof B]: number[] };

/** The stance `b` laid over `a`, `w` of the way, or as `by` says for a part. */
export const mixed = <B extends Parts<B>>(
  a: B,
  b: B,
  w: number,
  by: Partial<Record<keyof B, number>> = {},
): B =>
  Object.fromEntries(
    (Object.keys(a) as (keyof B)[]).map(k => {
      const u = by[k] ?? w;
      return [k, a[k].map((v, i) => v + (b[k][i] - v) * u)];
    }),
  ) as unknown as B;

/**
 * The stance at `t` on the way through the stances `keys`, each at its second: one smooth curve a
 * number, no stop at any of them, still at both ends; a part `late` by its seconds.
 */
export const through = <B extends Parts<B>>(
  keys: [number, B][],
  t: number,
  late: Partial<Record<keyof B, number>> = {},
): B => {
  const last = keys.length - 1;
  return Object.fromEntries(
    (Object.keys(keys[0][1]) as (keyof B)[]).map(k => {
      const u = Math.max(keys[0][0], Math.min(keys[last][0], t - (late[k] ?? 0)));
      const i =
        Math.max(
          1,
          keys.findIndex(([at]) => at >= u),
        ) - 1;
      const [[a, A], [b, B]] = [keys[i], keys[i + 1]];
      const h = b - a;
      const w = (u - a) / h;
      /** The speed of the number `n` at the stance `j`. */
      const v = (j: number, n: number) =>
        j <= 0 || j >= last
          ? 0
          : (keys[j + 1][1][k][n] - keys[j - 1][1][k][n]) / (keys[j + 1][0] - keys[j - 1][0]);
      return [
        k,
        A[k].map(
          (from, n) =>
            from +
            (B[k][n] - from) * w * w * (3 - 2 * w) +
            h * w * (1 - w) * ((1 - w) * v(i, n) - w * v(i + 1, n)),
        ),
      ];
    }),
  ) as unknown as B;
};

/** `b` with the numbers of `d` added to its parts'. */
export const plus = <B extends Parts<B>>(b: B, d: Partial<Parts<B>>): B => {
  const o = { ...b };
  for (const k of Object.keys(d) as (keyof B)[]) {
    o[k] = b[k].map((v, i) => v + (d[k]![i] ?? 0)) as B[keyof B];
  }
  return o;
};

/** `b` seen in a mirror: his left for his right. The katana stays in his right hand (`drag`, `plant`). */
export const mirrored = (b: Body): Body => {
  const flip = (a: number[], ...at: number[]) => a.map((v, i) => (at.includes(i) ? -v : v));
  return {
    ...b,
    hips: flip(b.hips, 0),
    pelvis: flip(b.pelvis, 1, 2),
    spine: flip(b.spine, 1, 2),
    chest: flip(b.chest, 1, 2),
    neck: flip(b.neck, 1, 2),
    head: flip(b.head, 1, 2),
    clavL: b.clavR,
    clavR: b.clavL,
    legL: flip(b.legR, 0, 3, 8),
    legR: flip(b.legL, 0, 3, 8),
    armL: flip(b.armR, 0, 4, 7, 10),
    armR: flip(b.armL, 0, 4, 7, 10),
  };
};

/** The heel, the ball and the tip of the shoe in the foot's frame: what stays over the floor. */
const SOLE: Vec3[] = [
  [0, -0.06, 0.07],
  [0, -0.06, -0.13],
  [0, -0.04, -0.17],
];
export const v3 = (a: number[], i = 0): Vec3 => [a[i], a[i + 1], a[i + 2]];
const euler = ([bow, turned, lean]: number[]): Quat =>
  mul(axis(Y, turned), mul(axis(Z, lean), axis(X, -bow)));

/** The hand's turn holding a katana along `g`, its fingers as near to `f` as the grip lets them. */
const held = (g: Vec3, f: Vec3, cocked = 0): Quat => {
  const flat = unit(along(f, g, -dot(f, g)));
  const side = cocked ? unit(along(flat, cross(flat, g), cocked)) : flat;
  const fing = unit(along(along([0, 0, 0], g, S), side, C));
  const thumb = along(along([0, 0, 0], g, C), side, -S);
  return frame(unit(cross(fing, thumb)), fing);
};

/** From the wrist to the middle of the grip of a hand turned by `q` (FIST). */
const palmOf = (q: Quat, sd = 1): Vec3 => turn(q, [-sd * FIST[1], -FIST[0], 0]);

/** A body's own bones, as the trunk and the legs are posed on them (LEG is the man's). */
export interface Bones {
  hip: number[];
  thigh: number;
  shin: number;
  over: number;
  ankle: number[];
  sole: Vec3[];
}
const MAN: Bones = { ...LEG, sole: SOLE };
/** The parts planted() poses: all but the arms' and what they hold. */
export type Frame = Omit<Body, 'armL' | 'armR' | 'drag' | 'plant' | 'blade'>;

/** The trunk and the legs of `b` on the bones `G`, the arms as at rest: at the origin, facing ahead; and it solved. */
export const planted = (live: Pose, b: Frame, G: Bones = MAN): [Pose, ReturnType<typeof solve>] => {
  const q: Pose = {
    ...live,
    at: [0, 0, 0],
    yaw: 0,
    hips: [0, 0, 0],
    rot: live.rot.map(() => IDENTITY),
  };
  const rest = (live.rest ?? RESTS[0])[0];
  const pelvis = [...b.pelvis];
  const down = [b.legL[7], b.legR[7]];
  let y = b.hips[1];
  // The knees that are down on their spots: the pelvis's height, and its lean when both are.
  const spots = [v3(b.legL, 3), v3(b.legR, 3)];
  for (let i = 0; i < 6 && down[0] + down[1] > 0; i++) {
    const r = euler(pelvis);
    const off = [-1, 1].map(sd => turn(r, [sd * G.hip[0], G.hip[1], 0]));
    /** How much too high each hip is for its thigh to reach the floor. */
    const over = off.map((o, k) => {
      const [dx, dz] = [b.hips[0] + o[0] - spots[k][0], b.hips[2] + o[2] - spots[k][2]];
      const tall = Math.sqrt(Math.max(G.thigh ** 2 - dx * dx - dz * dz, 0.0025));
      return y + o[1] - spots[k][1] - tall;
    });
    const both = Math.min(...down);
    const all = Math.max(...down);
    y -= (all * (over[0] * down[0] + over[1] * down[1])) / (down[0] + down[1]);
    pelvis[2] += (both * (over[0] - over[1])) / (2 * G.hip[0] * Math.max(Math.cos(pelvis[2]), 0.4));
  }
  q.hips = [b.hips[0] - rest[0], y - rest[1], b.hips[2] - rest[2]];
  // What the pelvis leaned to keep its knees down, the trunk over it takes back.
  const tilt = pelvis[2] - b.pelvis[2];
  q.rot[J.PELVIS] = euler(pelvis);
  q.rot[J.SPINE] = euler([b.spine[0], b.spine[1], b.spine[2] - 0.6 * tilt]);
  q.rot[J.CHEST] = euler([b.chest[0], b.chest[1], b.chest[2] - 0.4 * tilt]);
  q.rot[J.NECK] = euler(b.neck);
  q.rot[J.HEAD] = euler(b.head);
  q.rot[J.CLAVICLE_L] = mul(axis(Y, -b.clavL[1]), axis(Z, -b.clavL[0]));
  q.rot[J.CLAVICLE_R] = mul(axis(Y, b.clavR[1]), axis(Z, b.clavR[0]));
  const s = solve(q);
  for (const [k, thigh, leg] of [
    [0, J.THIGH_L, b.legL],
    [1, J.THIGH_R, b.legR],
  ] as const) {
    const hip = s.pos[thigh];
    const [spot, w] = [spots[k], down[k]];
    let sole = mul(axis(Y, leg[8]), axis(X, -leg[6]));
    // Again with the sole the ankle could follow, when that is not the one told.
    for (let left = 3; left > 0; left--) {
      // No lower than its sole lets it, whichever way that is turned.
      const clear = Math.max(...G.sole.map(p => -turn(sole, p)[1])) + G.over;
      const told: Vec3 = [leg[0], Math.max(leg[1], clear), leg[2]];
      // Down, the ankle is a shin from the knee's spot, the way it was told.
      const laid = along(spot, unit(sub(told, spot)), G.shin);
      const to = told.map((v, i) => v + (laid[i] - v) * w) as Vec3;
      to[1] = Math.max(to[1], clear);
      const across = turn(q.rot[J.PELVIS], X);
      // The way the knee points, never in over the other one.
      const line = unit(sub(to, hip));
      const [toKnee, out] = [sub(spot, hip), along(across, line, -dot(across, line))];
      const inward = Math.max(0, (k ? -1 : 1) * dot(toKnee, unit(out))) * (1 - w);
      const pole = along(toKnee, unit(out), (k ? 1 : -1) * inward);
      const [knee, ankle] = ik(hip, to, pole, G.thigh, G.shin);
      const [u, v] = [unit(sub(knee, hip)), unit(sub(ankle, knee))];
      const bend = cross(v, u);
      const x = unit(Math.hypot(...bend) > 0.02 ? bend : along(across, u, -dot(across, u)));
      const [r1, r2] = [frame(x, u), frame(x, v)];
      q.rot[thigh] = mul(inv(s.rot[J.PELVIS]), r1);
      q.rot[thigh + 1] = mul(inv(r1), r2);
      let ankleOf = mul(inv(r2), sole);
      if (!w) {
        // Off the floor or flat on it: no further than an ankle goes.
        const toe = turn(ankleOf, [0, 0, -1]);
        const dorsi = Math.atan2(toe[1], -toe[2]);
        const bound = Math.max(G.ankle[0], Math.min(G.ankle[1], dorsi));
        if (bound !== dorsi) {
          ankleOf = mul(axis(X, bound - dorsi), ankleOf);
          sole = mul(r2, ankleOf);
        } else {
          left = 0;
        }
      } else {
        left = 0;
      }
      q.rot[thigh + 2] = ankleOf;
    }
    q.rot[thigh + 3] = axis(X, leg[9]);
  }
  return [q, s];
};

/** The pose of `b` where `live` stands and as it faces, turned `yaw` more. */
export const embody = (live: Pose, b: Body, yaw = 0): Pose => {
  const [q, posed] = planted(live, b);
  let s = posed;
  const [aimed, , , , both, cock] = b.blade;
  /** Where the hilt runs behind the right hand's grip, once that arm is posed. */
  let hilt: Vec3 | undefined;
  for (const [sd, arm, a] of [
    [1, J.ARM_R, b.armR],
    [-1, J.ARM_L, b.armL],
  ] as const) {
    const root = s.pos[arm];
    let to = v3(a).map((v, i) => v + a[3] * root[i]) as Vec3;
    const fing = unit(v3(a, 7));
    const back = v3(a, 10);
    const free = frame(unit(along(back, fing, -dot(back, fing)).map(v => sd * v) as Vec3), fing);
    let hand = free;
    const [drag, stood] = sd > 0 ? [b.drag[0], b.plant[0]] : [0, 0];
    if (drag + stood > 0.001) {
      // The katana: the point on the floor, ahead of the hanging hand or on its own spot.
      let g: Vec3 = [0, 0, -1];
      for (let i = 0; i < 3; i++) {
        const o = palmOf(hand);
        const grip = [0, 1, 2].map(n => to[n] + o[n]) as Vec3;
        if (stood >= drag) {
          const tip: Vec3 = [b.plant[1], b.plant[3], b.plant[2]];
          g = unit(sub(tip, grip));
          hand = held(g, unit(sub(grip, elbowOf(root, to, v3(a, 4)))), cock);
          const at = along(tip, g, -TIP);
          const p = palmOf(hand);
          to = at.map((v, n) => v - p[n]) as Vec3;
        } else {
          const low = Math.asin(Math.max(-1, Math.min(1, (grip[1] - LEG.point) / TIP)));
          const h = b.drag[1];
          g = [Math.sin(h) * Math.cos(low), -Math.sin(low), -Math.cos(h) * Math.cos(low)];
          hand = held(g, unit(sub(grip, elbowOf(root, to, v3(a, 4)))), cock);
        }
      }
      const w = Math.max(drag, stood);
      if (w < 1) {
        const o = v3(a).map((v, i) => v + a[3] * root[i]);
        to = o.map((v, i) => v + (to[i] - v) * w) as Vec3;
        // The wrist turns to it after the arm has brought it there.
        hand = nlerp(free, hand, w * w);
      }
    }
    const way = unit(v3(b.blade, 1));
    if (sd > 0 && aimed > 0) {
      const fore = sub(to, elbowOf(root, to, v3(a, 4)));
      hand = nlerp(hand, held(way, unit(fore), cock), aimed);
    } else if (sd < 0 && both > 0 && hilt) {
      const on = held(way, unit(sub(hilt, elbowOf(root, hilt, v3(a, 4)))));
      const p = palmOf(on, sd);
      to = to.map((v, n) => v + (hilt![n] - p[n] - v) * both) as Vec3;
      hand = nlerp(hand, on, both);
    }
    reach(q, s, arm, to, v3(a, 4));
    s = solve(q);
    // No further to the thumb's or the little finger's side than a wrist goes.
    const from = turn(inv(hand), sub(s.pos[arm + 1], s.pos[arm + 2]));
    const ulnar = Math.atan2(from[2], from[1]);
    hand = mul(hand, axis(X, ulnar - Math.max(LEG.wrist[0], Math.min(LEG.wrist[1], ulnar))));
    // Nor rolled further than a forearm turns about its elbow's hinge.
    const [ua, fa] = [
      unit(sub(s.pos[arm + 1], s.pos[arm])),
      unit(sub(s.pos[arm + 2], s.pos[arm + 1])),
    ];
    if (dot(ua, fa) < 0.985) {
      const neutral = cross(unit(cross(ua, fa)), fa);
      const thumb = turn(hand, [0, 0, -1]);
      const roll = Math.atan2(dot(cross(neutral, thumb), fa), dot(neutral, thumb));
      const [lo, hi] = sd > 0 ? [-LEG.roll[1], -LEG.roll[0]] : LEG.roll;
      hand = mul(axis(fa, Math.max(lo, Math.min(hi, roll)) - roll), hand);
    }
    q.rot[arm + 2] = mul(inv(s.rot[arm + 1]), hand);
    hinged(q, arm, v3(a, 4));
    s = solve(q);
    if (sd > 0 && both > 0) {
      const r = s.rot[arm + 2];
      const p = palmOf(r);
      const grip = s.pos[arm + 2].map((v, n) => v + p[n]) as Vec3;
      hilt = along(grip, along(turn(r, [0, -S, 0]), turn(r, [0, 0, -C])), -LEG.behind);
    }
  }
  return { ...q, at: live.at, yaw: live.yaw + yaw };
};

const elbowOf = (root: Vec3, to: Vec3, pole: Vec3) => ik(root, to, pole, LEG.upper, LEG.fore)[0];

export const nlerp = (a: Quat, b: Quat, w: number): Quat => {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  const q = a.map((v, i) => v + (d * b[i] - v) * w) as Quat;
  const n = Math.hypot(...q);
  return q.map(v => v / n) as Quat;
};
