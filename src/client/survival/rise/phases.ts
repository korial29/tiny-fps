// The zombie's rise in its three phases (RISE_PHASES, 2026-12-12: not a plank pivoting upright). The
// body lies still but for a finger (twitching(), rise.ts). It convulses, its back arching off the
// floor, its limbs jerking out of time with each other, its head lolling, as the talons grow
// (talonsAt()). Then it gets up as no man does: rolls onto its face, pushes up on its claws till its
// elbows lock, gets a knee under it, rises with its trunk hanging and its head last, and staggers
// into the zombie's own stance.
import { RISE, RISE_PHASES } from '../../../shared/survival/crawler/data';
import { kit } from '../../classes/kit';
import { arc, frame, limb } from '../../gait/maths';
import { add, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, PARENT, RESTS, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import type { Solved } from '../../body/types';
import { clamp } from '../../../shared/maths/clamp';
import { ease } from '../../shape/ease';
import {
  ACROSS,
  APART,
  ARCH,
  FLOP,
  GETUP,
  HUNG,
  JERKS,
  KNEEL,
  LEAD,
  LOLL,
  PRESS,
  PRESSED,
  REST_AT,
  SPASMS,
  STAGGER,
  STEPS_IN,
  TRAIL,
  TUCK,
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
/** A leg's joints' and the wrists' least height over the floor (REST_AT). */
const LEAST: Partial<Record<number, number>> = {
  [J.SHIN_L]: REST_AT.knee,
  [J.SHIN_R]: REST_AT.knee,
  [J.FOOT_L]: REST_AT.ankle,
  [J.FOOT_R]: REST_AT.ankle,
  [J.TOE_L]: REST_AT.toe,
  [J.TOE_R]: REST_AT.toe,
  [J.HAND_L]: REST_AT.wrist,
  [J.HAND_R]: REST_AT.wrist,
};
/** Each arm's root and each leg's, with its side. */
const SIDES = [
  [J.ARM_L, J.THIGH_L, -1],
  [J.ARM_R, J.THIGH_R, 1],
] as const;

/** Out to the side `sd` (-1 its left) of `q`'s hips, and up: all of it as the body lies on its side. */
const outward = (q: Pose, sd: number): Vec3 => {
  const [x, y, z] = turn(mul(axis(Y, q.yaw), q.rot[J.PELVIS]), [sd, 0, 0]);
  return unit([x, 0.25 + Math.abs(y), z]);
};

/** The way the middle joint of the limb rooted at `j` of `s` stands out of the line between its ends, or bends when it is straight. */
const bow = (s: Solved, j: number): Vec3 => {
  const own = turn(s.rot[j], [0, 0, j >= J.THIGH_L ? -0.05 : 0.05]);
  return unit(add(sub(s.pos[j + 1], mix(s.pos[j], s.pos[j + 2], 0.5)), own));
};

/** How far over the floor at height `floor` the end of the limb rooted at `j` is, off its rest on it. */
const over = (s: Solved, j: number, floor: number): number =>
  j >= J.THIGH_L
    ? Math.min(s.pos[j + 2][1] - REST_AT.ankle, s.pos[j + 3][1] - REST_AT.toe) - floor
    : s.pos[j + 2][1] - REST_AT.wrist - floor;

/**
 * The limb rooted at `j` of `q` laid so its end is at `to`'s place and `up` over its rest on the
 * floor, the elbow or the knee toward `bent` (its own way), and out to its side, `aside`, as far as
 * the floor makes it.
 */
const rested = (
  q: Pose,
  j: number,
  to: Vec3,
  up: number,
  floor: number,
  aside: Vec3,
  bent = turn(solve(q).rot[j], [0, 0, j >= J.THIGH_L ? -1 : 1]),
) => {
  const end: Vec3 = [...to];
  const least = floor + (j >= J.THIGH_L ? REST_AT.knee : REST_AT.wrist);
  const s0 = solve(q);
  // Again as the foot's lowest point comes with its shin's tilt.
  for (let i = 0; i < 3; i++) {
    if (i) {
      end[1] += up - over(solve(q), j, floor);
    }
    let [lo, hi] = [0, 1];
    for (let n = 0; n < 6; n++) {
      const k = n ? (lo + hi) / 2 : 0;
      laidOn(q, s0, j, end, unit(mix(bent, aside, k)));
      const mid = solve(q).pos[j + 1][1];
      if (mid >= least) {
        hi = k;
        if (!n) {
          break;
        }
      } else {
        lo = k;
      }
    }
    if (hi > 0 && hi < 1) {
      laidOn(q, s0, j, end, unit(mix(bent, aside, hi)));
    }
  }
};

/**
 * The body lying as `from` at tick `e` of its fits: past a man's range by a little at their height
 * (the back's arch). The trunk stays on the floor, and the hands and the feet where it lay, but for
 * the limb thrown off it then (JERKS).
 */
const fits = (from: Pose, e: number, v: number): Pose => {
  const last = SHAKE * 60;
  const on = kit.poses.swell(e, 0, 6, last - 14, last);
  const rot = from.rot.slice();
  const bend = (j: number, q: Quat) => (rot[j] = mul(rot[j], q));
  const arch =
    on *
    SPASMS.reduce((a, [at, n, k]) => a + k * kit.poses.swell(e, at, at + 5, at + 8, at + n), 0);
  const s0 = solve(from);
  const belly = turn(s0.rot[J.PELVIS], [0, 0, -1]);
  bend(J.PELVIS, axis(X, -ARCH[2] * (ARCH[0] + ARCH[1]) * Math.max(0, belly[1]) * arch));
  bend(J.SPINE, axis(X, ARCH[0] * arch));
  bend(J.CHEST, axis(X, ARCH[1] * arch));
  bend(J.NECK, axis(Z, on * LOLL[0] * 0.5 * kit.poses.drift(3 * e, v, 1)));
  bend(
    J.HEAD,
    mul(
      axis(Z, on * LOLL[0] * kit.poses.drift(3 * e, v, 2)),
      axis(X, on * LOLL[1] * kit.poses.drift(4 * e, v, 3)),
    ),
  );
  const q = footed({ ...from, rot }, from, Math.min(1, e / FLOP));
  const [floor, flop] = [from.at[1], ease(clamp(e / FLOP))];
  const right = turn(axis(Y, from.yaw + lying(s0.rot[J.PELVIS])[0]), X);
  // Lying on its side, one leg lies on the other: the upper one comes off it onto the floor.
  const [fl, fr] = [s0.pos[J.FOOT_L], s0.pos[J.FOOT_R]];
  const near = clamp(1 - Math.hypot(fl[0] - fr[0], fl[2] - fr[2]) / APART);
  const upper = fl[1] > fr[1] ? J.THIGH_L : J.THIGH_R;
  // And the upper arm falls before its chest, not through it.
  const side = 1 - belly[1] ** 2;
  for (const j of LIMBS) {
    const at = s0.pos[j + 2];
    const thrown = JERKS.reduce((a, [l, from, n]) => a + (l === j ? off(e, from, n) : 0), 0);
    const [, , , up, aside] = JERKS.find(k => k[0] === j)!;
    const out = thrown * aside * (j === J.ARM_L || j === J.THIGH_L ? -1 : 1);
    const arm = j < J.THIGH_L;
    const part =
      (j === upper ? APART * near : arm && s0.pos[j][1] > s0.pos[J.CHEST][1] ? ACROSS * side : 0) *
      flop;
    const to: Vec3 = [
      at[0] + right[0] * out + belly[0] * part,
      at[1],
      at[2] + right[2] * out + belly[2] * part,
    ];
    const was = q.rot.slice(j, j + 2);
    const sd = j === J.ARM_L || j === J.THIGH_L ? -1 : 1;
    rested(q, j, to, up * thrown, floor, outward(q, sd));
    was.forEach((w, i) => (q.rot[j + i] = slerp(w, q.rot[j + i], flop)));
  }
  return q;
};

/** A limb off the floor, 0 to 1, thrown up at once from tick `from` and fallen back by `n` ticks on. */
const off = (e: number, from: number, n: number): number => {
  const u = clamp((e - from) / n);
  return Math.sin(Math.PI * u ** 0.7) ** 2;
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
      ...js.map(j => floor + (LEAST[j] ?? kit.poses.RADII[j] + kit.poses.MARGIN) - s.pos[j][1]),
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
  q.rot[j] = mul(kit.poses.inv(s.rot[PARENT[j]]), r1);
  q.rot[j + 1] = mul(kit.poses.inv(r1), r2);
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
  const own = mul(kit.poses.inv(mul(axis(Y, head), axis(X, -pitch))), q);
  // Flat on its back is always -PI, never PI by a rounding: it would roll the other way at once.
  return [head, pitch, arc(0, 2 * Math.atan2(own[1], own[3]) + 0.1) - 0.1];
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
  const half = head + arc(0, -head) / 2;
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
  // Its arms tucked before its chest as it turns over.
  const hop = 4 * over * (1 - over);
  for (const arm of [J.ARM_L, J.ARM_R]) {
    TUCK.forEach((bend, i) => (rot[arm + i] = slerp(rot[arm + i], axis(X, bend), hop)));
  }
  const r: Pose = { ...q, hips: mix(from.hips, q.hips, over), rot };
  const trunk = solve(r);
  const deep = [J.PELVIS, ...BACK].map(
    j => kit.poses.RADII[j] + kit.poses.MARGIN - trunk.pos[j][1],
  );
  r.hips = add(r.hips, [0, Math.max(0, ...deep) * Math.min(1, u / 0.1), 0]);
  // Its feet along the floor, its knees bent as a man's are, its hands over it.
  const front = turn(rot[J.PELVIS], [0, 0, -1]);
  const turned = solve(r);
  for (const [arm, leg, sd] of SIDES) {
    const out = outward(r, sd);
    // On its side, the upper leg goes before the lower one.
    const before = hop * APART * Math.max(0, turned.pos[leg][1] - turned.pos[J.PELVIS][1]) * 10;
    const to = add(turned.pos[leg + 2], [front[0] * before, 0, front[2] * before]);
    rested(r, leg, to, 0, 0, out, unit(mix(out, front, 0.75)));
    const high = Math.max(0, turned.pos[arm + 2][1] - REST_AT.wrist);
    rested(r, arm, turned.pos[arm + 2], high, 0, out, bow(turned, arm));
  }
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
  const way = through([0, STEPS_IN.left[0], GETUP[3].u], [half, half, half + arc(0, -half)], u);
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
  const stagger = kit.poses.ring(u * 60, STAGGER.at * 60, (1 - STAGGER.at) * 60);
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
      q.rot[j + 2] = mul(kit.poses.inv(r2), end);
      kit.poses.hinged(q, j, pole);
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
    // Its toes on the floor till it steps, whatever the shin's tilt.
    for (let i = 0; i < 2; i++) {
      lay(leg, to, mix(ahead, stance, end), undefined, 1);
      q.rot[leg + 2] = axis(X, TRAIL.ankle);
      to[1] -= (solve(q).pos[leg + 3][1] - REST_AT.toe) * (1 - step);
    }
    lay(leg, to, mix(ahead, stance, end), undefined, 1);
    const flat = mul(kit.poses.inv(solve(q).rot[leg + 1]), s1.rot[leg + 2]);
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
  const fit = fits(from, Math.min(t - STILL, SHAKE) * 60, v);
  return k >= 1 ? pose : t < up ? fit : getUp(fit, pose, (t - up) / (UP + LEAD));
};
