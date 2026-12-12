// The zombie's rise in its three phases (RISE_PHASES, 2026-12-12: not a plank pivoting upright). The
// body lies still but for a finger (twitching(), rise.ts). It convulses, its back arching off the
// floor, its limbs jerking out of time with each other, its head lolling, as the talons grow
// (talonsAt()). Then it gets up as no man does: rolls onto its face, pushes up on its claws till its
// elbows lock, gets a knee under it, rises with its trunk hanging and its head last, and staggers
// into the zombie's own stance.
import { RISE, RISE_PHASES } from '../../../shared/survival/crawler/data';
import { inv } from '../../body/constants';
import { hinged } from '../../body/wield';
import { frame, limb } from '../../gait/maths';
import { add, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { MARGIN, RADII } from '../../ragdoll/footing';
import { JOINT as J, PARENT, RESTS, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import type { Solved } from '../../body/types';
import { drift, ring, swell } from '../../xeno/feast/flex';
import { clamp, ease, wrap } from '../../xeno/feast/helpers';
import {
  ARCH,
  ECHO,
  GETUP,
  HUNG,
  JERKS,
  KNEEL,
  LEAD,
  LOLL,
  PRESS,
  PRESSED,
  SPASMS,
  STAGGER,
  STEPS_IN,
  TRAIL,
} from './data';
import { laid, reframe } from './rise';

const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const [STILL, SHAKE, UP] = RISE_PHASES;
const BACK = [J.SPINE, J.CHEST, J.NECK, J.HEAD];
const LIMBS: number[] = [J.ARM_L, J.ARM_R, J.THIGH_L, J.THIGH_R];
/** How far a leg's joints stand off the floor past their skin: the boot's sole is in it. */
const SOLE_OVER = 0.01;
const HINGES: number[] = [J.FOREARM_L, J.FOREARM_R, J.SHIN_L, J.SHIN_R];
/** Each arm's root and each leg's, with its side. */
const SIDES = [
  [J.ARM_L, J.THIGH_L, -1],
  [J.ARM_R, J.THIGH_R, 1],
] as const;

/**
 * The body lying as `from` at tick `e` of its fits: past a man's range by a little at their height
 * (the back's arch, a knee or an elbow thrown straight).
 */
const fits = (from: Pose, e: number, v: number): Pose => {
  const over = SHAKE * 60;
  const on = swell(e, 0, 6, over - 14, over);
  const rot = from.rot.slice();
  const bend = (j: number, q: Quat) => (rot[j] = mul(rot[j], q));
  const arch =
    on * SPASMS.reduce((a, [at, n, k]) => a + k * swell(e, at, at + 5, at + 8, at + n), 0);
  bend(J.SPINE, axis(X, ARCH[0] * arch));
  bend(J.CHEST, axis(X, ARCH[1] * arch));
  bend(J.THIGH_L, axis(X, -ARCH[2] * arch));
  bend(J.THIGH_R, axis(X, -ARCH[2] * arch));
  for (const [j, about, a, at, n] of JERKS) {
    const k = ring(e, at, n) + ECHO[1] * ring(e, at + ECHO[0] * n, n);
    // A knee or an elbow only bends: thrown both ways it folds twice.
    const only = HINGES.includes(j);
    bend(j, axis(about ? Z : X, on * a * (only ? Math.abs(k) : k)));
  }
  bend(J.NECK, axis(Z, on * LOLL[0] * 0.5 * drift(3 * e, v, 1)));
  bend(
    J.HEAD,
    mul(axis(Z, on * LOLL[0] * drift(3 * e, v, 2)), axis(X, on * LOLL[1] * drift(4 * e, v, 3))),
  );
  return footed({ ...from, rot }, from, on);
};

/**
 * `q` kept over the floor at height `from.at[1]`, `k` of the way: a hand or a foot under it drawn up
 * onto it, the elbow or the knee bent its own way (footing() may fold a straight one backward), then
 * the whole body lifted by what is still under.
 */
const footed = (q: Pose, from: Pose, k: number): Pose => {
  const floor = from.at[1];
  const deep = (s: Solved, js: number[]) =>
    Math.max(
      0,
      ...js.map(j => floor + RADII[j] + (j >= J.THIGH_L ? SOLE_OVER : MARGIN) - s.pos[j][1]),
    );
  const p: Pose = { ...q, rot: q.rot.slice() };
  let s = solve(p);
  for (const root of LIMBS) {
    const leg = root >= J.THIGH_L;
    const d = deep(s, leg ? [root + 2, root + 3] : [root + 2]);
    if (d) {
      const pole = turn(s.rot[root], [0, 0, leg ? -1 : 1]);
      laidOn(p, s, root, add(s.pos[root + 2], [0, d, 0]), pole);
      s = solve(p);
    }
  }
  const up = deep(
    s,
    s.pos.map((_, j) => j),
  );
  return {
    ...q,
    hips: [q.hips[0], q.hips[1] + up * k, q.hips[2]],
    rot: q.rot.map((o, j) => slerp(o, p.rot[j], k)),
  };
};

/** Limb `j` of `q` (solved, `s`) laid onto `to`, its middle joint toward `pole`; its end keeps its bend. Returns its last bone's turn. */
const laidOn = (q: Pose, s: Solved, j: number, to: Vec3, pole: Vec3): Quat => {
  const rest = q.rest ?? RESTS[0];
  const [a, b] = [1, 2].map(i => Math.hypot(...rest[j + i]));
  const [r1, r2] = limb(s.pos[j], to, pole, a, b, j >= J.THIGH_L ? 1 : -1);
  q.rot[j] = mul(inv(s.rot[PARENT[j]]), r1);
  q.rot[j + 1] = mul(inv(r1), r2);
  return r2;
};

/** The value at `u` of a smooth curve through `at`'s keys (Catmull-Rom on uneven shares), flat at both ends. */
const through = (us: number[], at: number[], u: number): number => {
  let i = 0;
  while (i < us.length - 2 && u > us[i + 1]) {
    i++;
  }
  const slope = (n: number) =>
    n <= 0 || n >= us.length - 1 ? 0 : (at[n + 1] - at[n - 1]) / (us[n + 1] - us[n - 1]);
  const d = us[i + 1] - us[i];
  const t = clamp((u - us[i]) / d);
  const [a, b] = [t * t * (3 - 2 * t), t * (1 - t)];
  return at[i] * (1 - a) + at[i + 1] * a + d * b * ((1 - t) * slope(i) - t * slope(i + 1));
};

/** How a body lies: the way its head points, its tilt off upright that way, its roll about its own length. */
const lying = (q: Quat): [number, number, number] => {
  const up = turn(q, Y);
  const head = Math.atan2(-up[0], -up[2]);
  const pitch = Math.acos(clamp((1 + up[1]) / 2) * 2 - 1);
  const own = mul(inv(mul(axis(Y, head), axis(X, -pitch))), q);
  return [head, pitch, wrap(2 * Math.atan2(own[1], own[3]))];
};

const US = GETUP.map(k => k.u);

/** In the zombie's own frame: its feet at the origin, its look along -z. */
const own = (p: Pose): Pose => ({ ...p, at: [0, 0, 0], yaw: 0 });

/**
 * The get-up, `u` of the way, from the body lying as `from` to `pose`, both told from the same feet:
 * rolled over onto its hands and knees as pushed() has them, then pushed() itself.
 */
const getUp = (from: Pose, pose: Pose, u: number): Pose => {
  const s0 = solve(own(from));
  const [head, pitch, roll] = lying(s0.rot[J.PELVIS]);
  // It lies its head one way and looks another: it turns half of it as it rolls over, on the floor,
  // the rest as it stands up over its planted feet.
  const half = head + wrap(-head) / 2;
  const on = GETUP[0].u;
  if (u >= on) {
    const p = planted(pose, half, u);
    return { ...pose, hips: p.hips, rot: p.rot };
  }
  const over = ease(u / on);
  const q = planted(pose, half, on);
  const tilt = mul(axis(Y, mixed(head, half, over)), axis(X, -mixed(pitch, GETUP[0].pitch, over)));
  const rot = q.rot.map((r, j) => slerp(from.rot[j], r, over));
  rot[J.PELVIS] = mul(tilt, axis(Y, roll * (1 - over)));
  const r = footed({ ...q, hips: mix(from.hips, q.hips, over), rot }, q, Math.min(1, u / 0.1));
  return { ...pose, hips: r.hips, rot: r.rot };
};

/** pushed() over the floor: the hips raised by what goes under it, not the hands and feet planted on it with them. */
const planted = (pose: Pose, half: number, u: number): Pose => {
  const k = 1 - clamp((u - 0.6) / 0.3);
  let raise = 0;
  let p = pushed(pose, half, u);
  for (let i = 0; i < 2 && k > 0; i++) {
    const up = footed(p, p, k).hips[1] - p.hips[1];
    if (up < 2e-3) {
      break;
    }
    raise += up;
    p = pushed(pose, half, u, raise);
  }
  return footed(p, p, k);
};

/** Between two numbers. */
const mixed = (a: number, b: number, t: number) => a + (b - a) * t;

/** The get-up from its hands and knees on (GETUP's first key), its head lying `half` turned from its look, in its own frame. */
const pushed = (pose: Pose, half: number, u: number, raise = 0): Pose => {
  const s1 = solve(own(pose));
  const r0 = (pose.rest ?? RESTS[0])[0];
  const way = through([0, STEPS_IN.left[0], GETUP[3].u], [half, half, half + wrap(-half)], u);
  const [fwd, right] = [turn(axis(Y, half), [0, 0, -1]), turn(axis(Y, half), X)];
  const by = (o: Vec3, ahead: number, aside: number, up: number): Vec3 => [
    o[0] + fwd[0] * ahead + right[0] * aside,
    up,
    o[2] + fwd[2] * ahead + right[2] * aside,
  ];
  // Its knees rest behind the feet it will stand on, and its hips go back and up over them.
  const feet = mix(s1.pos[J.FOOT_L], s1.pos[J.FOOT_R], 0.5);
  const knees = by(feet, -KNEEL.back, 0, 0);
  const key = (f: (k: (typeof GETUP)[number]) => number) => through(US, GETUP.map(f), u);
  const at = by(
    knees,
    key(k => k.ahead),
    0,
    key(k => k.y) + raise,
  );
  const stagger = ring(u * 60, STAGGER.at * 60, (1 - STAGGER.at) * 60);
  at[0] += STAGGER.side * stagger;
  at[2] -= STAGGER.on * Math.abs(stagger);
  const rot: Quat[] = pose.rot.map(() => [0, 0, 0, 1]);
  rot[J.PELVIS] = mul(axis(Y, way), axis(X, -key(k => k.pitch)));
  BACK.forEach((j, i) => (rot[j] = axis(X, -key(k => k.bend[i]))));
  rot[J.CHEST] = mul(rot[J.CHEST], axis(Z, STAGGER.roll * stagger));
  // Into the zombie's own stance from the legs up, the head last.
  const joins = (j: number) => {
    const late = j === J.NECK || j === J.HEAD ? 0.84 : j === J.SPINE || j === J.CHEST ? 0.74 : 0.7;
    return ease(clamp((u - late) / (1 - late)));
  };
  const q: Pose = {
    ...own(pose),
    hips: mix(sub(at, r0), pose.hips, joins(J.PELVIS)),
    rot: rot.map((r, j) => slerp(r, pose.rot[j], joins(j))),
  };
  const s = solve(q);
  /** laidOn() `k` of the way, the hand or foot turned `end` in the world. */
  const lay = (j: number, to: Vec3, pole: Vec3, end: Quat | undefined, k: number) => {
    const was = q.rot.slice(j, j + 3);
    const r2 = laidOn(q, s, j, to, pole);
    if (end) {
      q.rot[j + 2] = mul(inv(r2), end);
      hinged(q, j, pole);
    }
    was.forEach((w, i) => (q.rot[j + i] = slerp(w, q.rot[j + i], k)));
  };
  const end = ease(clamp((u - 0.8) / 0.2));
  for (const [arm, leg, sd] of SIDES) {
    // The feet trail behind the knees on their toes; then the left one is stepped ahead onto its
    // place, and the right one as the legs straighten.
    const [a, b] = sd < 0 ? STEPS_IN.left : STEPS_IN.right;
    const step = ease(clamp((u - a) / (b - a)));
    const to = mix(by(knees, -TRAIL.back, KNEEL.apart * sd, TRAIL.up), s1.pos[leg + 2], step);
    to[1] += STEPS_IN.lift * 4 * step * (1 - step);
    // The knee ahead: under the hips as it kneels, up as it steps, then as the stance has it.
    const mid = mix(s1.pos[leg], s1.pos[leg + 2], 0.5);
    const stance = unit(add(sub(s1.pos[leg + 1], mid), [0, 0, -0.08]));
    const ahead = turn(axis(Y, way), [0.3 * sd, 0.9 * step - 0.5, -1]);
    lay(leg, to, mix(ahead, stance, end), undefined, 1);
    const flat = mul(inv(solve(q).rot[leg + 1]), s1.rot[leg + 2]);
    q.rot[leg + 2] = slerp(axis(X, TRAIL.ankle), flat, ease(clamp((step - 0.4) / 0.6)));
    q.rot[leg + 3] = slerp(axis(X, TRAIL.toes), pose.rot[leg + 3], step);

    // The claws pressed on the floor ahead of its knees, the elbows out and back; then the arms hang.
    const press = 1 - ease(clamp((u - PRESSED[0]) / (PRESSED[1] - PRESSED[0])));
    const hang = 1 - ease(clamp((u - HUNG) / (1 - HUNG)));
    if (hang > 0) {
      const root = s.pos[arm];
      const ahead = turn(axis(Y, way), [0.04 * sd, -0.52, -0.1]);
      const under = add(root, ahead);
      lay(arm, under, turn(axis(Y, way), Z), undefined, hang);
      q.rot[arm + 2] = slerp(q.rot[arm + 2], [0, 0, 0, 1], hang);
    }
    if (press > 0) {
      const palm = by(knees, PRESS.ahead, PRESS.aside * sd, PRESS.up);
      const pole = add(
        mix([0, 0, 0], right, 0.8 * sd),
        add([0, 0.5, 0], mix([0, 0, 0], fwd, -0.8)),
      );
      // The fingers ahead and turned in, the wrists over them, the backs of the hands up.
      const aim = axis(Y, half + PRESS.turn * sd);
      const [c, n] = [Math.cos(PRESS.tip), Math.sin(PRESS.tip)];
      const back = turn(aim, [0, c, -n]);
      lay(arm, palm, pole, frame(mix([0, 0, 0], back, sd), turn(aim, [0, -n, -c])), press);
    }
  }
  for (let j: number = J.THIGH_L; j <= J.TOE_R; j++) {
    q.rot[j] = slerp(q.rot[j], pose.rot[j], ease(clamp((u - 0.94) / 0.06)));
  }
  return q;
};

/**
 * The zombie's `pose` at the share `k` (0 to 1) of its rise from the body as `corpse` was last drawn
 * lying, `v` (0 to 1) telling one zombie's small motions from another's.
 */
export const riseFrom = (corpse: Pose | undefined, pose: Pose, k: number, v = 0): Pose => {
  const from = { ...pose, ...(corpse ? reframe(corpse, pose.at, pose.yaw) : laid(pose)) };
  const t = clamp(k) * RISE;
  const up = STILL + SHAKE - LEAD;
  if (t <= STILL) {
    return from;
  }
  const fit = t < STILL + SHAKE ? fits(from, (t - STILL) * 60, v) : from;
  return k >= 1 ? pose : t < up ? fit : getUp(fit, pose, (t - up) / (UP + LEAD));
};
