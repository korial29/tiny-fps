// The crawler's victim through the latch (the user, 2026-12-12: he stood frozen, his arms out): it
// lands on his face and throws his head and back; his hands fly up to it and close round its rim and
// its legs, the elbows out, and pull, his back and shoulders wrenched left and right, his feet
// stumbling; then his pulls tire, his knees give and he goes down on one knee, his hands dropping off
// it, as the execution's victim kneels (knelt()), so his fall after it is that one's.
import { add, basis, cross, dot, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, solve, turn } from '../../rig';
import type { Pose } from '../../rig';
import { kit } from '../../classes/kit';
import { clamp } from '../../../shared/maths/clamp';
import { ease } from '../../shape/ease';
import type { Spine } from '../../xeno/feast/back';
import {
  BUCKLE,
  CLUTCH_CURL,
  DROP,
  DROPPED,
  ELBOW,
  HANDS,
  SLACK_CURL,
  SNAP,
  TURN_IN,
  STEPS,
  STEP_LIFT,
  STEP_TICKS,
  STRUGGLE_BACK,
  THRASH,
  WRIST,
  WRITHE,
  YANKS,
  YANK_BACK,
  YANK_HANDS,
  YANK_HEAD,
  YANK_TICKS,
  YANK_TIRE,
} from './data';

const [X, Y]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
];

/** How hard he pulls at tick `e`, 0 to 1: each yank of YANKS, quick in and slower out, weaker each time. */
const yank = (e: number): number =>
  YANKS.reduce(
    (a, at, i) =>
      a +
      (1 - YANK_TIRE * i) *
        kit.poses.swell(e, at, at + 0.3 * YANK_TICKS, at + 0.45 * YANK_TICKS, at + YANK_TICKS),
    0,
  );

/** How far down on his knee he is at tick `e`, 0 to 1. */
const buckled = (e: number) => ease(clamp((e - BUCKLE[0]) / BUCKLE[1]));

/** How far his hands are off it at tick `e`, the left one (`sd` -1) first. */
const dropped = (e: number, sd: number) => ease(clamp((e - DROP[0] - 4 * (sd + 1)) / DROP[1]));

/** The fingers' curl at tick `e` of the latch: round its legs, then slack as the hands drop. */
export const clutching = (e: number): number => {
  const on = ease(clamp((e - HANDS[0] - 0.6 * HANDS[1]) / (0.5 * HANDS[1])));
  return SLACK_CURL + (CLUTCH_CURL - SLACK_CURL) * on * (1 - dropped(e, 1));
};

/** The feet's stumbling at tick `e`, the foot `sd` (-1 left), from where it stood: across, ahead and up, metres. */
const stumble = (e: number, sd: number): [number, number, number] => {
  let [x, z, y] = [0, 0, 0];
  for (const [at, foot, across, ahead] of STEPS) {
    if (foot !== sd) {
      continue;
    }
    const u = clamp((e - at) / STEP_TICKS);
    [x, z] = [x + across * ease(u), z + ahead * ease(u)];
    y += STEP_LIFT * Math.sin(Math.PI * u);
  }
  return [x, z, y];
};

/**
 * Turns the forearm `j` of `q` (on the side `sd`, -1 left) about its own length, `w` of the way, so
 * it is pronated by `pron` radians from square to the elbow's hinge (thumb ahead at rest): the reach
 * alone rolls it round as it folds past square.
 */
const roll = (q: Pose, j: number, sd: number, pron: number, w: number) => {
  const s = solve(q);
  const [up, along] = [unit(sub(s.pos[j], s.pos[j - 1])), unit(sub(s.pos[j + 1], s.pos[j]))];
  const flat = (v: Vec3) => unit(sub(v, along.map(a => a * dot(v, along)) as Vec3));
  const neutral = cross(unit(cross(up, along)), along);
  const want = turn(axis(along, -sd * pron), neutral);
  const [a, b] = [flat(turn(s.rot[j + 1], [0, 0, -1])), flat(want)];
  const angle = Math.atan2(dot(cross(a, b), along), dot(a, b));
  // The forearm's own y runs along it, from the hand to the elbow.
  const y = turn(s.rot[j], Y);
  q.rot[j] = mul(q.rot[j], axis(Y, (dot(y, along) < 0 ? -1 : 1) * angle * w));
};

/**
 * The victim's `pose` `e` ticks into the latch (`v`: the kill's fateOf()), standing where the lock
 * holds him, facing as he did; `raise`: his wrists that much higher and further ahead on its head
 * (HUNTER_HOLD, the Hunter's head and the crawler on it over the man's skeleton he is posed on).
 */
export const struggle = (
  pose: Pose,
  e: number,
  v: number,
  raise: readonly number[] = [0, 0],
): Pose => {
  const [r, , f] = basis(pose.yaw, 0);
  const k = buckled(e);
  // His strength: all his at first, little once he is going down.
  const strong = (1 - 0.75 * k) * clamp((e - 4) / 8);
  const y = yank(e);
  const step = (sd: number): Vec3 => {
    const [x, z, h] = stumble(e, sd);
    return kit.poses.off([0, 0, 0], r, f, x, z, h);
  };
  const q = kit.poses.spine(pose, STRUGGLE_BACK as Spine, e, 1, {
    breath: 0.04 * kit.poses.drift(e, v, 6),
    also: x => [
      YANK_BACK * yank(x) + 0.05 * strong * kit.poses.drift(x, v, 1),
      0.2 * strong * kit.poses.drift(x, v, 2),
    ],
    twist: WRITHE * strong * kit.poses.drift(e, v, 3) + 0.15 * kit.poses.ring(e, 4, 20),
    shift: [
      0.04 * strong * kit.poses.drift(e, v, 4),
      -0.03 * y - 0.02 * strong,
      0.03 * kit.poses.ring(e, 3, 18),
    ],
    move: new Map([
      [J.THIGH_L, step(-1)],
      [J.THIGH_R, step(1)],
    ]),
  });
  // His head thrown back as it lands, then wrenched about by it and jerked forward with each pull.
  const snap =
    SNAP[0] * kit.poses.swell(e, 0, SNAP[1], SNAP[2], SNAP[3]) +
    0.12 * kit.poses.ring(e, SNAP[2], 22);
  const head = q.rot[J.HEAD];
  q.rot[J.HEAD] = mul(
    head,
    mul(
      axis(Y, THRASH * strong * kit.poses.drift(e, v, 7)),
      mul(
        axis(X, snap - YANK_HEAD * y),
        axis([0, 0, 1], 0.5 * THRASH * strong * kit.poses.drift(e, v, 8)),
      ),
    ),
  );
  q.rot[J.NECK] = mul(q.rot[J.NECK], axis(X, 0.4 * snap - 0.3 * YANK_HEAD * y));
  // His knees give: down on his right knee as the execution's victim kneels.
  let s = solve(q);
  if (k > 0) {
    s = kit.poses.knelt(q, f, r, k);
  }
  // His hands up to its rim and legs by his cheeks, overshooting as they land, the elbows out;
  // pulling it out and off with each yank; then dropping onto his thighs.
  const [hd, hq] = [s.pos[J.HEAD], s.rot[J.HEAD]];
  const pelvis = s.pos[J.PELVIS];
  for (const [sd, arm] of [
    [-1, J.ARM_L],
    [1, J.ARM_R],
  ]) {
    const u = clamp((e - HANDS[0] - (sd < 0 ? HANDS[2] : 0)) / HANDS[1]);
    const up = ease(u);
    const on: Vec3 = [
      sd * (WRIST[0] + YANK_HANDS[0] * y + 0.004 * kit.poses.tremble(e, v, sd)),
      WRIST[1] + raise[0] + 0.04 * y - 0.04 * kit.poses.ring(e, HANDS[0] + HANDS[1] - 2, 14),
      -(WRIST[2] + raise[1] + YANK_HANDS[1] * y),
    ];
    const at = add(hd, turn(hq, on));
    const low = kit.poses.off(
      pelvis,
      r,
      f,
      sd * DROPPED[0],
      DROPPED[1] * (sd < 0 ? 1.4 : 0.6),
      DROPPED[2],
    );
    const d = dropped(e, sd);
    // On the way up and down they swing out and ahead round his chest.
    const arc = Math.sin(Math.PI * up) * (1 - d) + Math.sin(Math.PI * d);
    const to = kit.poses.off(mix(at, low, d), r, f, sd * 0.05 * arc, 0.2 * arc, 0);
    // The elbows out to his sides and a little ahead as the hands rise, down as they drop.
    const lift = up * (1 - d);
    const pole = kit.poses.off(
      [0, 0, 0],
      r,
      f,
      sd * ELBOW[0],
      -ELBOW[2] * lift,
      ELBOW[1] - 0.5 * (1 - lift),
    );
    if (up > 0) {
      kit.poses.seized(q, arm, to, pole, up, s);
      // The upper arm laid on the elbow's bend (reach() can leave it across it, the skin wrung).
      kit.poses.hinged(q, arm, pole);
      // The forearm turned in, the palm on it.
      roll(q, arm + 1, sd, TURN_IN, lift);
    }
  }
  return q;
};
