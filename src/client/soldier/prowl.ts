// The xenomorph's prowl over the gait's pose, standing upright at rest (the user, 2026-12-08), and
// its threat for the menu's picture; stance() in stance.ts lays them on its runner.
import { TAU } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { arc, reach } from '../body/reach';
import { inv } from '../body/constants';
import { basis } from '../mesh';
import { kneePole } from '../gait/maths';
import type { Vec3 } from '../mesh';
import { JOINT as J, REST, axis, mul, slerp, solve, turn } from '../rig';
import type { Pose } from '../rig';
import type { Runner } from './types';
import { FOOT_TIP } from '../xeno/data/limbs';
import { FOOT_UP } from '../xeno/data/fours';
import {
  PROWL_NECK,
  STAND_BEND,
  STAND_BREATH,
  STAND_EASE,
  STAND_ELBOW,
  STAND_HANG,
  STAND_KNEE_IN,
  STAND_LIFT,
  STAND_FEET,
  STAND_PITCH,
  STAND_PROTRACT,
  STAND_SHIFT,
  STAND_SLUMP,
  STAND_SPEED,
  STAND_TIP,
} from '../xeno/data/stand';

/**
 * The xenomorph's crouch over the gait's pose: the back bent forward and the head held up level, and
 * on a floor the hips lower with the heels lifted off it, the balls of the feet where they were:
 * the legs read as an animal's: the hips a little higher, the foot's long bone near upright over its
 * ball, the bones straight (the user, 2026-11-15: a deeper crouch bowed the legs into an arc).
 */
/** Where the ankle stands over the ball once the foot is tipped FOOT_UP: up, and behind it. */
const ankle = (up: number) => [
  -(FOOT_TIP[1] * Math.cos(up) + FOOT_TIP[2] * Math.sin(up)),
  FOOT_TIP[1] * Math.sin(up) - FOOT_TIP[2] * Math.cos(up),
];

/**
 * How much the xenomorph stands upright (STAND_SPEED, the user 2026-12-08): wholly at rest on a
 * floor, none on the move; eased by its speed, so the idle runs into the gait without a jump.
 */
const standing = (p: PlayerState) => {
  if (p.mode != MODE.GROUND) {
    return 0;
  }
  const k = Math.min(Math.hypot(p.vx, p.vz) / STAND_SPEED, 1);
  return 1 - k * k * (3 - 2 * k);
};
/**
 * standing() eased on the runner over STAND_EASE seconds (Runner.stand): the run gets up to speed in
 * a frame or two, and the pose would jump with it.
 */
export const stood = (r: Runner) => {
  // Not in its kill, its meal or its threat (feast/, menace()): those keep the prowl.
  const feast =
    r.menace || r.p.lock || (r.mount ?? 0) > 0 || r.feed || r.low || r.maul !== undefined;
  const want = feast ? 0 : standing(r.p);
  const [w, at] = r.stand ?? [want, r.t];
  const dt = Math.min(Math.max(r.t - at, 0), 0.1);
  const k = w + (want - w) * (1 - Math.exp(-dt / STAND_EASE));
  r.stand = [k, r.t];
  return k;
};

export const prowl = (
  pose: Pose,
  s: ReturnType<typeof solve>,
  p: PlayerState,
  now = 0,
  w = standing(p),
  slid = 0,
): Pose => {
  const rot = pose.rot.slice();
  const X: Vec3 = [1, 0, 0];
  // Standing, alive (the user, 2026-12-08): its chest lifts with each breath, the neck and head
  // following a beat behind, and its weight goes slowly from one foot to the other.
  const breath = w * STAND_BREATH[0] * Math.sin((TAU * now) / STAND_BREATH[1]);
  const lag = w * STAND_BREATH[0] * Math.sin((TAU * now) / STAND_BREATH[1] - 0.9);
  const shift = w * Math.sin((TAU * now) / STAND_SHIFT[2]);
  // Bent, but not squat (the user, 2026-11-15): the neck clear. The head a little lower than the
  // look, the face tipped down at the foe (the user, 2026-11-25: held too high, it lacked menace).
  // Standing, hunched over a straighter back, its head out ahead of its chest (STAND_BEND).
  const [sb, cb, nb, hb] = STAND_BEND;
  rot[J.PELVIS] = mul(rot[J.PELVIS], axis([0, 0, 1], STAND_SHIFT[1] * shift));
  rot[J.SPINE] = mul(rot[J.SPINE], axis(X, -0.2 + sb * w));
  rot[J.SPINE] = mul(rot[J.SPINE], axis([0, 0, 1], -STAND_SHIFT[1] * shift * 0.7));
  rot[J.CHEST] = mul(rot[J.CHEST], axis(X, -0.16 + cb * w + breath));
  // Its longer neck (XENO_NECK in rig.ts, 2026-12-09) leaning forward on the move, not a pole
  // standing up out of its chest, the head turned back up by as much (0.06 and -0.16 before).
  rot[J.NECK] = mul(rot[J.NECK], axis(X, PROWL_NECK[0] + nb * w - lag * 0.6));
  rot[J.HEAD] = mul(rot[J.HEAD], axis(X, PROWL_NECK[1] + hb * w - lag * 0.3));
  // Out of a blow, the upper arms hang lower than the runner's guard, the elbows still bent so the
  // claws point ahead: raised forward, the shoulder's skin pinched into a fold (the user, 2026-11-15).
  // A swing of the bone the shortest way toward hanging, its twist about itself kept: a blend of the
  // whole turn toward rest undid the twist too, and wrung the arm at the shoulder.
  if (!p.swing) {
    for (const a of [J.ARM_L, J.ARM_R]) {
      const bone = REST[a + 1];
      const now = turn(rot[a], bone);
      // Standing, they hang by its thighs (STAND_HANG), a little forward, swaying with its breath.
      const k = 0.45 + (STAND_HANG[0] - 0.45) * w;
      const want: Vec3 = [0, 1, 2].map(i => now[i] * (1 - k) + bone[i] * k) as Vec3;
      rot[a] = mul(arc(now, want), rot[a]);
    }
  }
  if (w > 0 && !p.swing) {
    // Standing, the arms hang down by the thighs in the world, whatever the hunch above them, a
    // little forward and swaying with the breath (STAND_HANG); the forearms nearly straight, the
    // claws by the thighs, not held up ahead.
    rot[J.PELVIS] = mul(rot[J.PELVIS], axis(X, STAND_PITCH * w));
    // The shoulders slumped under the hunch (STAND_SLUMP): the hands lower down the thighs.
    rot[J.CLAVICLE_L] = mul(rot[J.CLAVICLE_L], axis([0, 0, 1], STAND_SLUMP * w));
    rot[J.CLAVICLE_R] = mul(rot[J.CLAVICLE_R], axis([0, 0, 1], -STAND_SLUMP * w));
    // And rolled forward round the chest (STAND_PROTRACT): the arms hang ahead of the body's line.
    rot[J.CLAVICLE_L] = mul(rot[J.CLAVICLE_L], axis([0, 1, 0], -STAND_PROTRACT * w));
    rot[J.CLAVICLE_R] = mul(rot[J.CLAVICLE_R], axis([0, 1, 0], STAND_PROTRACT * w));
    // The arms not turned in with them: their elbows' blades still point back, not out.
    rot[J.ARM_L] = mul(axis([0, 1, 0], STAND_PROTRACT * w), rot[J.ARM_L]);
    rot[J.ARM_R] = mul(axis([0, 1, 0], -STAND_PROTRACT * w), rot[J.ARM_R]);
    const o = solve({ ...pose, rot });
    const [fx, , fz] = basis(pose.yaw, 0)[2];
    const f = STAND_HANG[1] + lag * 0.8;
    const [rx, , rz] = basis(pose.yaw, 0)[0];
    for (const a of [J.ARM_L, J.ARM_R]) {
      const out = STAND_HANG[2] * (a == J.ARM_L ? -1 : 1);
      const down: Vec3 = [fx * f + rx * out, -1, fz * f + rz * out];
      const up = inv(o.rot[a - 1]);
      const now = turn(rot[a], REST[a + 1]);
      const want = turn(up, down);
      const hung = mul(arc(now, want), rot[a]);
      rot[a] = slerp(rot[a], hung, w * STAND_HANG[0]);
      rot[a + 1] = slerp(rot[a + 1], axis(X, STAND_ELBOW), w);
    }
  }
  const q: Pose = { ...pose, rot };
  if (p.mode != MODE.GROUND && p.mode != MODE.CROUCH) {
    return q;
  }
  // Out of a slide the crouch comes in as the slide's legs go (Gait.slid): its legs, still
  // folded under, are not reached onto their balls at once.
  const k = 1 - slid;
  if (k < 0.002) {
    return q;
  }
  const was = q.rot.slice();
  q.hips = [
    pose.hips[0] + STAND_SHIFT[0] * shift,
    pose.hips[1] + (0.06 + STAND_LIFT * w) * k,
    pose.hips[2],
  ];
  const t = solve(q);
  const [fx, , fz] = basis(pose.yaw, 0)[2];
  // Standing, the foot's long bone slants further down to the toes (STAND_TIP): a long sloping
  // metatarsal under a heel off the ground, the reversed Z of its leg.
  const tip = FOOT_UP - STAND_TIP * w;
  const across = turn(t.rot[J.PELVIS], X);
  const ANKLE = ankle(tip);
  for (const [thigh, foot, toe] of [
    [J.THIGH_L, J.FOOT_L, J.TOE_L],
    [J.THIGH_R, J.FOOT_R, J.TOE_R],
  ]) {
    // The long bone of the foot near upright over the ball, which stays where the gait put it: a third
    // segment to the leg (the user, 2026-11-15: longer legs); the toes flat on the floor ahead.
    // Standing (STAND_FEET), side by side under the hips, the ankle behind the hip: the thigh near
    // upright, the knee a little ahead, the shin slanting back down to it.
    // The gait's legs are the man's (gait/data/maths.ts): on the xenomorph's shorter shin
    // (XENO_SHIN) its ball stands where the man's shin would have put it.
    const kn = s.pos[foot - 1];
    const d = s.pos[foot].map((v, i) => v - kn[i]);
    const more = Math.hypot(...REST[foot]) / (Math.hypot(...d) || 1) - 1;
    // And on its longer thigh (XENO_THIGH, 2026-12-09), where the man's thigh would have put it.
    const hp = s.pos[thigh];
    const e = kn.map((v, i) => v - hp[i]);
    const over = Math.hypot(...REST[foot - 1]) / (Math.hypot(...e) || 1) - 1;
    const g = s.pos[toe].map((v, i) => v + d[i] * more + e[i] * over) as Vec3;
    const h = t.pos[J.PELVIS];
    const [rx, , rz] = basis(pose.yaw, 0)[0];
    const [out, ahead] = [STAND_FEET[0] * (thigh == J.THIGH_L ? -1 : 1), STAND_FEET[1]];
    const at: Vec3 = [h[0] + rx * out + fx * ahead, g[1], h[2] + rz * out + fz * ahead];
    const b: Vec3 = [0, 1, 2].map(i => g[i] + (at[i] - g[i]) * w) as Vec3;
    // Standing, the knees a little in toward each other (STAND_KNEE_IN).
    const kin = -Math.sign(out) * STAND_KNEE_IN * w;
    // The knee bends in the leg's plane through the pelvis, never in across the other leg, then
    // leans in by `kin`.
    const heel: Vec3 = [b[0] - fx * ANKLE[1], b[1] + ANKLE[0], b[2] - fz * ANKLE[1]];
    const [px, py, pz] = kneePole(across, 0, 0, 0, t.pos[thigh], heel, [fx, 0, fz], 1);
    reach(q, t, thigh, heel, [px + rx * kin, py, pz + rz * kin], true);
    q.rot[foot] = mul(q.rot[foot], axis(X, -tip));
    q.rot[toe] = mul(q.rot[toe], axis(X, tip));
  }
  if (k < 1) {
    for (let j = J.THIGH_L; j <= J.TOE_R; j++) {
      q.rot[j] = slerp(was[j], q.rot[j], k);
    }
  }
  return q;
};

/**
 * The xenomorph threatening, for the menu's picture (the user, 2026-11-16: an offensive posture):
 * bent lower over the prowl, the head pushed forward at the camera, the arms raised forward, the
 * elbows bent so the claws open ahead of the chest.
 */
export const menace = (pose: Pose, bite = 0): Pose => {
  const X: Vec3 = [1, 0, 0];
  const rot = pose.rot.slice();
  // The spine, the chest, the neck and the head, joints in a row; a glory kill's bite (devour())
  // draws the neck and the head back, then drives them down into the prey. The neck raised less
  // and the head more on its longer neck (XENO_NECK in rig.ts, 2026-12-09; 0.18 and 0.08 before),
  // the head still pushed forward and the face as it was; the prowl's neck now leaning forward
  // under it (PROWL_NECK), its head further out than standing (STAND_BEND).
  [-0.12, -0.1 - 0.3 * Math.abs(bite), 0.08 + bite, 0.18 + 0.6 * bite].forEach(
    (v, i) => (rot[J.SPINE + i] = mul(rot[J.SPINE + i], axis(X, v))),
  );
  // About x alone, in the parent's frame: the two arms' frames are mirrored, so a turn about
  // another axis sent one out and the other in.
  for (const a of [J.ARM_L, J.ARM_R]) {
    rot[a] = mul(axis(X, 0.68), rot[a]);
    rot[a + 1] = mul(rot[a + 1], axis(X, 1.05));
  }
  return { ...pose, rot };
};
