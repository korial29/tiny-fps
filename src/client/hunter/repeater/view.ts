// The right arm with the Hunter's wrist laser, in the own view and on a runner: folded, the laser in
// view, and to fire, out, the forearm along the shot (when, lift.ts).
import { frame } from '../../gait/maths';
import { across, along, reach } from '../../body/reach';
import { add, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, slerp, solve } from '../../rig';
import { ID } from '../../render/store';
import type { Pose } from '../../rig';
import { inv } from '../../body/constants';
import { noise } from '../../../shared/maths/noise';
import { WRIST, BACK, OUT, RAISE, KICKS, FOLD, FOLD_LIFE, FOLD_RUN, FOLD_SEEN } from './data';

/** How far out the barrels are, `k`, moved toward out (`out`) or in by `dt` seconds. */
export const raise = (k: number, out: boolean, dt: number): number =>
  Math.min(1, Math.max(0, k + ((out ? 1 : -1) * dt) / RAISE));

/** Turns the right arm of `q` (`s` solved), the shoulder, the elbow and the wrist each its `w` of the way, to its wrist at `to`, the forearm along `ahead` and its back to `back`. */
const extend = (
  q: Pose,
  s: ReturnType<typeof solve>,
  to: Vec3,
  ahead: Vec3,
  back: Vec3,
  w: Readonly<Vec3>,
  hand = ID,
) => {
  const was = q.rot.slice();
  // The elbow a forearm's length back from the wrist along the shot, brought to the upper arm's
  // length from the shoulder: the wrist goes with it, so the forearm lies on the shot exactly.
  const [shoulder, was0, was1] = [s.pos[J.ARM_R], s.pos[J.FOREARM_R], s.pos[J.HAND_R]];
  const fore0 = Math.hypot(...sub(was1, was0));
  const bent = unit(sub(along(to, ahead, -fore0), shoulder));
  const elbow = along(shoulder, bent, Math.hypot(...sub(was0, shoulder)));
  const wrist = along(elbow, ahead, fore0);
  const middle = shoulder.map((v, i) => (v + wrist[i]) / 2) as Vec3;
  reach(q, s, J.ARM_R, wrist, unit(sub(elbow, middle)));
  const solved = solve(q);
  const fore = unit(sub(solved.pos[J.HAND_R], solved.pos[J.FOREARM_R]));
  q.rot[J.FOREARM_R] = mul(inv(solved.rot[J.ARM_R]), frame(unit(across(back, fore)), fore));
  // The wrist straight: the blades come out over the back of the fist, clear of it.
  q.rot[J.HAND_R] = hand;
  [J.ARM_R, J.FOREARM_R, J.HAND_R].forEach((j, i) => {
    q.rot[j] = slerp(was[j], q.rot[j], w[i]);
  });
};

/** What moves the own arm: the stride's phase (turns) and size, the clock, the seconds since the last shot and whether it was a rocket. */
interface Life {
  phase: number;
  amp: number;
  clock: number;
  since: number;
  rocket: boolean;
}

/** What is left of the last shot's kick, 1 to 0. */
const kicked = ({ since, rocket }: Life): number =>
  Math.max(0, 1 - since / KICKS[+rocket].last) ** 2;

/** The own wrist's place (view space): it breathes, bobs with the stride and is kicked back by each shot. */
const held = (life: Life): Vec3 => {
  const { phase, amp, clock, rocket } = life;
  const stride = 2 * Math.PI * phase;
  const [kick, { back, up }] = [kicked(life), KICKS[+rocket]];
  return [
    WRIST[0] + 0.011 * amp * Math.sin(stride) + 0.0015 * Math.sin(clock * 1.1),
    WRIST[1] + 0.008 * amp * Math.cos(2 * stride) + 0.003 * Math.sin(clock * 1.9) + up * kick,
    WRIST[2] - back * kick,
  ];
};

/**
 * The own right arm `w` of the way (its joints', Lift.w) to aiming the laser at `target` (view space). `turn` takes a view
 * space direction to the world.
 */
export const aimArm = (
  q: Pose,
  s: ReturnType<typeof solve>,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  target: Vec3,
  w: Readonly<Vec3>,
  life: Life,
) => {
  const wrist = held(life);
  const [x, y, z] = unit(sub(target, wrist));
  const ahead = unit([x, y + KICKS[+life.rocket].climb * kicked(life), z]);
  extend(q, s, add(eye, turn(wrist)), turn(ahead), turn(BACK), w);
};

/** A runner's pose with his right arm `w` of the way to aiming the laser at `target`, out from the shoulder. */
export const aimRunner = (
  pose: Pose,
  s: ReturnType<typeof solve>,
  target: Vec3,
  w: Readonly<Vec3>,
): Pose => {
  const q = { ...pose, rot: pose.rot.slice() };
  const from = s.pos[J.ARM_R];
  const ahead = unit(sub(target, from));
  const [x, y, z] = along(from, ahead, OUT[0]);
  // His fist stays as it was, its back to his outer side (the user, 2026-12-06).
  extend(q, s, [x, y - OUT[1], z], ahead, [-ahead[2], 0, ahead[0]], w);
  return q;
};

/** The fold's own small life in the channel `ch` of the player `seed`, about -1 to 1: two paces of noise that never meet. */
const drift = (clock: number, ch: number, seed: number): number =>
  FOLD_LIFE.hz.reduce(
    (sum, hz, i) =>
      sum +
      (i ? FOLD_LIFE.mix : 1 - FOLD_LIFE.mix) *
        (2 * noise(clock * hz + 7.3 * ch, ch * 3.7 + i * 11.1, seed) - 1),
    0,
  );

/** What moves the folded arm: the stride's phase (turns) and size, the clock and whose arm it is. */
interface Rest {
  phase: number;
  amp: number;
  clock: number;
  seed: number;
}

/** The fold `at` with its life: the wrist's place, the forearm's way (right, up, forward), the hand's bend on it. */
const resting = (
  at: { wrist: Vec3; ahead: Vec3 },
  { phase, amp, clock, seed }: Rest,
): { wrist: Vec3; ahead: Vec3; hand: ReturnType<typeof axis> } => {
  const stride = 2 * Math.PI * phase;
  // No two strides alike.
  const far = amp * (1 + 0.35 * drift(clock, 9, seed));
  const [side, bob] = [Math.sin(stride), Math.cos(2 * stride - 0.5)];
  const swing = [FOLD_RUN.sway * side, FOLD_RUN.bob * bob, 0.4 * FOLD_RUN.sway * bob];
  const wrist = at.wrist.map(
    (v, i) =>
      v +
      FOLD_LIFE.wrist[i] * drift(clock, i, seed) +
      FOLD_RUN.drop[i] * Math.min(amp, 1) +
      swing[i] * far,
  ) as Vec3;
  // The forearm and the hand follow late.
  const late = FOLD_RUN.turn * far;
  const turned = [Math.sin(stride - 0.9), Math.cos(2 * stride - 1.5), 0];
  const ahead = unit(
    at.ahead.map(
      (v, i) => v + FOLD_LIFE.ahead * drift(clock - 0.13, 3 + i, seed) + late * turned[i],
    ) as Vec3,
  );
  const [flex, lean] = FOLD_LIFE.hand;
  return {
    wrist,
    ahead,
    hand: mul(
      axis([0, 0, 1], flex * drift(clock - 0.27, 6, seed) + 0.8 * late * Math.sin(stride - 1.7)),
      axis(
        [1, 0, 0],
        lean * drift(clock - 0.27, 7, seed) + 0.5 * late * Math.cos(2 * stride - 2.6),
      ),
    ),
  };
};

/** The own right arm `w` of the way (its joints') to the fold, the laser in the lower right of the view. */
export const foldArm = (
  q: Pose,
  s: ReturnType<typeof solve>,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  w: Readonly<Vec3>,
  life: Rest,
) => {
  const { wrist, ahead, hand } = resting(FOLD, life);
  extend(q, s, add(eye, turn(wrist)), turn(ahead), turn(FOLD.back), w, hand);
};

/** A runner's pose, turned `yaw`, with his right arm `w` of the way to the fold before his ribs. */
export const foldRunner = (
  pose: Pose,
  s: ReturnType<typeof solve>,
  yaw: number,
  w: Readonly<Vec3>,
  life: Rest,
): Pose => {
  const q = { ...pose, rot: pose.rot.slice() };
  const { wrist, ahead, hand } = resting(FOLD_SEEN, life);
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const turn = ([x, y, z]: Vec3): Vec3 => [cos * x - sin * z, y, -sin * x - cos * z];
  const [x, , z] = ahead;
  extend(q, s, add(s.pos[J.ARM_R], turn(wrist)), turn(ahead), turn([z, 0, -x]), w, hand);
  return q;
};
