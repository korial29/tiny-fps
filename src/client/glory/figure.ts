// A move's body (types.ts Figure) as a pose of the rig at a tick: the trunk by its angles, the limbs
// reached onto their places, and over it the small motions that no key says (LOOSE), seeded by the
// kill, so that the same kill plays the same.
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { arc, ik, reach, shrug } from '../body/reach';
import { seat } from '../body/wield';
import { inv } from '../body/constants';
import { frame } from '../gait/maths';
import { add, basis, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import {
  IDENTITY,
  JOINT as J,
  JOINTS,
  RESTS,
  SKELETON,
  axis,
  mul,
  slerp,
  solve,
  turn,
} from '../rig';
import type { Pose, Quat } from '../rig';
import { drift, tremble } from '../xeno/feast/flex';
import { LOOSE, WRIST, XENO_FIT } from './data';
import { at } from './track';
import type { Figure, Part, Spot, Track } from './types';

const D = Math.PI / 180;
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];

const norm = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);

/** The scene of a kill: the foe's feet and the yaw from his killer to him. */
export interface Stage {
  o: Vec3;
  yaw: number;
}
/** A place of the move in the world, and a way. */
export const way = (g: Stage, [s, a, u]: readonly number[]): Vec3 => {
  const [c, n] = [Math.cos(g.yaw), Math.sin(g.yaw)];
  return [c * s - n * a, u, -n * s - c * a];
};
export const spot = (g: Stage, p: readonly number[]): Vec3 => add(g.o, way(g, p));

/** [bend forward, twist left, tip right], degrees, as a joint's turn. */
const bent = ([b, t, r]: number[]): Quat =>
  mul(axis(Y, t * D), mul(axis(X, -b * D), axis(Z, -r * D)));

export interface Rooted {
  /** Turned to his killer (the foe) rather than the way of the stage. */
  back: boolean;
  /** His joints are drawn on a Hunter's bones (Figure.hunter). */
  tall?: boolean;
  /** What Figure.hips is moved by on the stage. */
  shift?: readonly number[];
  /** The root of the neck in the world, where the pose hangs from it and not from Figure.hips. */
  neck?: Vec3;
  /**
   * Where a limb is held instead of its own place, by how much (Move.touches), and where its elbow should
   * be then (steel.ts), how its hand is turned (hilt.ts), or how it lies on the foe (grip.ts), within
   * what its wrist can do.
   */
  held?: (
    root: number,
  ) => [to: Vec3, share: number, elbow?: Vec3, turned?: Quat, laid?: Quat] | undefined;
}

/**
 * The pose of `fig` at tick `e` on the stage `g`, on the skeleton of `base`; `v` seeds its small
 * motions.
 */
export const figure = (
  fig: Figure,
  e: number,
  g: Stage,
  base: Pose,
  v: number,
  { back, tall, shift, neck, held }: Rooted,
): Pose => {
  const n0 = back ? 20 : 0;
  /** On a xeno's bones: its longer thighs and feet as it kneels. */
  const fit = +(base.rest === RESTS[SKELETON.XENO]);
  const lie = fig.lies?.[tall ? 'hunter' : 'xeno'];
  /** The value of a part, with what his kin's bulk adds to it. */
  const part = (name: Part, from: Partial<Record<Part, Track>> = fig): number[] => {
    const a = at(from[name]!, e);
    const more = (tall || fit) && lie?.[name];
    return more ? at(more, e).map((x, i) => x + a[i]) : a;
  };
  const low = (h: number) => clamp(1.6 - Math.abs(h - XENO_FIT.at) / XENO_FIT.within);
  const wander = (k: number, by: number) => by * drift(e, v, n0 + k);
  const [strain, pant] = fig.effort ? at(fig.effort, e) : [0, 0];
  const shake = (k: number) => strain * LOOSE.tremor * tremble(e, v, n0 + k);
  const breath =
    pant *
    LOOSE.pant *
    (Math.sin(TAU * ((LOOSE.breath * e) / 60 + v)) +
      0.35 * Math.sin(TAU * ((3.7 * e) / 60 + 3 * v)));
  const q: Pose = {
    at: g.o,
    yaw: g.yaw + (back ? Math.PI : 0),
    hips: [0, 0, 0],
    rot: Array.from({ length: JOINTS }, () => IDENTITY),
    ...(base.rest ? { rest: base.rest } : {}),
  };
  const [ty, tp, tr] = part('turn').map((a, i) => a + wander(i, LOOSE.turn));
  q.rot[J.PELVIS] = bent([tp, ty, tr]);
  const parts: [number, Part, number][] = [
    [J.SPINE, 'waist', 0.5],
    [J.CHEST, 'chest', 1],
    [J.NECK, 'neck', -0.6],
    [J.HEAD, 'head', -0.4],
  ];
  for (const [j, name, heave] of parts) {
    const a = part(name).map((x, i) => x + wander(3 * j + i, LOOSE.bend));
    a[0] += heave * breath + shake(j);
    a[2] += 0.6 * shake(j + 9);
    q.rot[j] = bent(a);
  }
  // The pelvis where it is told, or where it has to be for the neck to be where it is.
  if (neck) {
    q.at = add(q.at, sub(neck, solve(q).pos[J.NECK]));
  } else {
    const more = tall && fig.hunter ? at(fig.hunter.hips, e) : [0, 0, 0];
    const to = sub(
      spot(
        g,
        part('hips').map((x, i) => x + (shift?.[i] ?? 0) + more[i]),
      ),
      g.o,
    );
    to[1] += fit * XENO_FIT.hips * low(to[1]);
    const [r, , f] = basis(q.yaw, 0);
    const b = (q.rest ?? RESTS[0])[0];
    q.hips = [
      to[0] * r[0] + to[2] * r[2] - b[0],
      to[1] - b[1],
      -(to[0] * f[0] + to[2] * f[2]) - b[2],
    ];
  }
  const own = (root: number, name: Part, loose: number, k: number): Vec3 => {
    const p = part(name);
    // On the floor it holds still.
    const free = loose * clamp((p[2] - LOOSE.floor) * 8, 0, 1);
    const to = spot(
      g,
      p.map((x, i) => x + free * drift(e, v, n0 + k + i)),
    );
    const on = held?.(root);
    return on && on[1] > 0 ? mix(to, on[0], on[1]) : to;
  };
  const pole = (t: Track) => way(g, at(t, e));
  const bend = (name: Part, from?: Partial<Record<Part, Track>>) => way(g, part(name, from));
  let s = solve(q);
  const [toL, toR] = [own(J.ARM_L, 'handL', LOOSE.hand, 31), own(J.ARM_R, 'handR', LOOSE.hand, 34)];
  if (tall && fig.hunter) {
    way(g, at(fig.hunter.handL, e)).forEach((v, i) => (toL[i] += v));
    way(g, at(fig.hunter.handR, e)).forEach((v, i) => (toR[i] += v));
  }
  // On a xeno, whose head is held lower, the arms he shuts his hands on are lower too.
  for (const [to, shut] of [
    [toL, fig.clenchL],
    [toR, fig.clenchR],
  ] as const) {
    to[1] -= fit && shut ? XENO_FIT.grip * at(shut.on, e)[0] : 0;
  }
  shrug(q, s, J.ARM_L, toL);
  shrug(q, s, J.ARM_R, toR);
  // The shoulders give on their own too, not only with their arm's reach.
  for (const [j, k, sd] of [
    [J.CLAVICLE_L, 60, 1],
    [J.CLAVICLE_R, 62, -1],
  ] as const) {
    const roll = axis(Z, sd * (wander(k, LOOSE.girdle) - breath * 0.4) * D);
    q.rot[j] = mul(q.rot[j], mul(axis(Y, wander(k + 1, LOOSE.girdle) * D), roll));
  }
  s = solve(q);
  const rests = q.rest ?? RESTS[0];
  const bones = (tall && fig.hunter) || fig;
  for (const [root, to, joints, roll, palm, sd] of [
    [J.ARM_L, toL, 'elbowL', 'rollL', fig.palmL, -1],
    [J.ARM_R, toR, 'elbowR', 'rollR', fig.palmR, 1],
  ] as const) {
    const a = s.pos[root];
    const [, on = 0, joint, turned, laid] = held?.(root) ?? [];
    const out = bend(joints, bones);
    const p = joint ? mix(unit(out), unit(sub(joint, a)), on * 0.85) : out;
    const [elbow, wrist] = ik(a, to, p, norm(rests[root + 1]), norm(rests[root + 2]));
    const v2 = unit(sub(wrist, elbow));
    const hinge = unit(cross(sub(elbow, a), v2));
    // The hand on the forearm's line, turned about it palm down by its roll; the wrist gives a
    // little: no hand goes with its forearm as one.
    let hand = mul(
      mul(axis(v2, sd * (part(roll)[0] + wander(40 + sd, 6)) * D), frame(hinge, v2)),
      mul(axis(X, (wander(42 + sd, 5) - 3) * D), axis(Z, sd * (6 + wander(46 + sd, 4)) * D)),
    );
    const flat = palm ? at(palm, e)[0] : 0;
    if (laid) {
      hand = wristed(slerp(hand, laid, on), v2, sd);
    }
    const shut = sd < 0 ? bones.clenchL : bones.clenchR;
    const firm = shut ? at(shut.on, e)[0] : 0;
    if (firm > 0) {
      const u = unit(way(g, at(shut!.back, e)));
      const f = way(g, at(shut!.finger, e));
      const grip = frame(mix([0, 0, 0], u, sd), unit(sub(f, mix([0, 0, 0], u, dot(f, u)))));
      hand = wristed(slerp(hand, grip, firm), v2, sd);
    }
    if (flat > 0) {
      // On the floor, on its fingers more than its heel, them ahead of him and a little out.
      const f = basis(q.yaw + 0.35 * ty * D, -0.45)[2];
      const side = unit(cross(f, Y));
      hand = slerp(hand, frame(mix([0, 0, 0], cross(side, f), sd), f), flat);
    }
    if (turned) {
      hand = slerp(hand, turned, on);
    }
    seat(q, s.rot[root - 1], root, a, elbow, wrist, p, hand);
  }
  for (const [root, foot, knee, sole, hang, k, sd] of [
    [J.THIGH_L, 'footL', 'kneeL', 'soleL', fig.hangL, 50, -1],
    [J.THIGH_R, 'footR', 'kneeR', 'soleR', fig.hangR, 53, 1],
  ] as const) {
    const [pitch, out] = part(sole);
    // On its toes tucked under, a xeno's long foot stands up on them.
    const tucked = fit * clamp((XENO_FIT.from - pitch) / XENO_FIT.over);
    const up = pitch - XENO_FIT.sole * tucked;
    const yaw = q.yaw + (0.6 * ty - sd * out) * D;
    s.rot[root + 2] = mul(axis(Y, yaw), axis(X, up * D));
    const ankle = own(root, foot, LOOSE.foot, k);
    ankle[1] += XENO_FIT.ankle * tucked;
    let to = bend(knee);
    let grip = 0;
    if (fit && fig.xeno && sd > 0) {
      pole(fig.xeno.footR).forEach((v, i) => (ankle[i] += v));
      to = add(to, pole(fig.xeno.kneeR));
      grip = at(fig.xeno.toeR, e)[0];
    }
    if (fit) {
      // Its heel no nearer its hip than its knee can fold.
      const leg = sub(ankle, s.pos[root]);
      const by = Math.max(XENO_FIT.fold / Math.hypot(...leg) - 1, 0);
      leg.forEach((v, i) => (ankle[i] += v * by));
    }
    reach(q, s, root, ankle, to, true);
    if (fit) {
      // Its shin leans further over its foot than a man's as it goes over: the heel comes up with it.
      const a = q.rot[root + 2];
      const bend = (2 * Math.acos(Math.min(Math.abs(a[3]), 1))) / D;
      if (a[0] * a[3] > 0 && bend > XENO_FIT.dorsi) {
        q.rot[root + 2] = slerp(IDENTITY, a, XENO_FIT.dorsi / bend);
      }
    }
    if (hang) {
      const [share, point] = at(hang, e);
      q.rot[root + 2] = slerp(q.rot[root + 2], axis(X, -point * D), share);
    }
    // The toes grip and give.
    q.rot[root + 3] = axis(
      X,
      (6 + wander(k + 2, 7) + XENO_FIT.toes[+(sd > 0)] * tucked + grip) * D,
    );
  }
  return q;
};

/**
 * The hand `q` of the side `sd` on the forearm that runs along `fore`, no further bent than a wrist
 * goes (WRIST): a hand laid on somebody is where his body has it, not where the arm would.
 */
const wristed = (q: Quat, fore: Vec3, sd: number): Quat => {
  const b = turn(inv(q), mix([0, 0, 0], fore, -1));
  const [ext, side] = [Math.atan2(sd * b[0], b[1]) / D, Math.atan2(b[2], b[1]) / D];
  const [e, u] = [clamp(ext, ...WRIST.back), clamp(side, ...WRIST.little)];
  if (e === ext && u === side) {
    return q;
  }
  const to = turn(q, unit([sd * Math.tan(e * D), 1, Math.tan(u * D)]));
  return mul(arc(to, mix([0, 0, 0], fore, -1)), q);
};

/** From the pose `a` to `b`, `w` of the way, the pelvis on a straight line. */
export const blended = (a: Pose, b: Pose, w: number): Pose => {
  if (w >= 1) {
    return b;
  }
  if (w <= 0) {
    return a;
  }
  const root = (p: Pose) => {
    const s = solve(p);
    return [s.pos[J.PELVIS], s.rot[J.PELVIS]] as const;
  };
  const [[pa, ra], [pb, rb]] = [root(a), root(b)];
  const rot = a.rot.map((r, j) => slerp(r, b.rot[j], w));
  const Yw = axis(Y, a.yaw);
  rot[J.PELVIS] = mul(inv(Yw), slerp(ra, rb, w));
  const rest = (a.rest ?? RESTS[0])[0];
  const off = turn(inv(Yw), sub(mix(pa, pb, w), a.at));
  return { ...a, rot, hips: [off[0] - rest[0], off[1] - rest[1], off[2] - rest[2]] };
};

export const held = (g: Stage, joint: Vec3, off: Spot): Vec3 => add(joint, way(g, off));
