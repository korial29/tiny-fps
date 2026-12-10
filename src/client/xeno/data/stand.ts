// The xenomorph standing (prowl() in soldier/prowl.ts), as numbers: radians, metres and seconds.
// Upright and stooped after a reference sculpt (the user, 2026-12-08): the standing pose (idle,
// turntable) straightens its legs and lets its arms hang, its back hunched so the head sits ahead
// of the chest; on the move (run, fours, crawl, swim, feast) it is the prowl as before.

/** The speed, m/s, by which the standing pose has given way wholly to the prowl. */
export const STAND_SPEED = 1.6;
/** How quickly the pose follows its speed between the two, seconds (a time constant). */
export const STAND_EASE = 0.12;
/** How much higher its hips stand, over the prowl's: the legs near straight. */
// Higher on the third pass (2026-12-08: the knee read too far forward; 0.07 before); the knees a
// little more flexed on the fifth (a predatory stance; 0.08 on the third).
// 0.105 on 2026-12-09 (a reference picture's ratios: the hip joint about 0.54 of its standing
// height, 0.52 before), on its shorter metatarsal (FOOT_TIP in data/limbs.ts). 0.175 with its
// longer thighs (XENO_THIGH in rig.ts, 2026-12-09): the hip joint 0.56 of its height.
export const STAND_LIFT = 0.175;
/**
 * The back's bends forward, over the prowl's, about each joint's x: the spine, the chest (the
 * hunch), the neck (the head ahead), then the head tipped back up to look ahead.
 */
// More predatory on the fifth pass (the user, 2026-12-08: the chest hunched over, the neck rising
// out of it, the snout down and the dome's back up as the reference's; [0.14, -0.18, -0.16, 0.3]
// before). After a reference picture's side view (the user, 2026-12-09: the skull lying back over
// the shoulders, the man's short neck hidden under it): the chest less hunched so the shoulders
// stand high (34 degrees, 53 before), the neck near upright out of it, the head tipped well down
// so the dome reaches back over the shoulders and the tubes; [0.14, -0.27, -0.04, -0.02] before,
// [0.05, -0.05, -0.4, 0] on a 3 times longer neck (the user: "far too long").
export const STAND_BEND = [0.05, 0.05, 0.2, -0.75];
/**
 * The upper arms' share of the way to hanging (the prowl's 0.45), how far forward they hang and
 * how far out, beside the thighs (against 1 down).
 */
// Closer in on the third pass (2026-12-08: a narrower front; 0.2 out before), 0.24 on the fourth:
// the longer arms' claws clear of the thighs. Further out on pass 20c (the user, 2026-12-08: the
// armpits "completely welded to the ribs. It needs air"; 0.24 before).
// 0.46 on pass 20f to open the armpits, back to 0.34 on pass 20g (the user, 2026-12-08, chose the
// real fix: the arms close to the body, the shoulders out, XENO_SHOULDER in rig.ts, and the skin's
// web gone, ARM_ROOT in skin/data/arm.ts), 0.3 on 20h (the user, 2026-12-08: "un peu moins
// écartés", a little less spread). 0.45 forward on 2026-12-09 (the reference's side view: the
// elbow 0.1 m ahead of the shoulder; 0.06 before).
// 0.22 out (the user, 2026-12-10: reduce the arms' spread; 0.3 before).
// 0.1 forward later that day (the shoulder girdle after human anatomy: a relaxed upper arm hangs
// near vertical, the elbow by the flank, 4 degrees ahead; 0.45 before, 22 degrees).
export const STAND_HANG = [0.95, 0.1, 0.22];
/** The elbows' bend, the forearms hanging nearly straight, the claws by the thighs. */
// 0.03 on 2026-12-09 (the reference's fingertips 0.15 m ahead of the elbow; 0.06 before).
export const STAND_ELBOW = 0.03;
/** Its breath: how far the chest lifts, radians, and its period, seconds. */
export const STAND_BREATH = [0.03, 3.4];
/** Its weight shifted from foot to foot: how far the hips go, metres, how far they roll, and the period. */
export const STAND_SHIFT = [0.018, 0.035, 7.5];
/** The pelvis tipped forward, radians: the trunk over the feet, not leaning back over the tail. */
export const STAND_PITCH = -0.08;
/**
 * Where each ball of the foot stands, from under the pelvis: out to its side, and ahead (metres).
 * The ankle is a foot's tip behind the ball (ANKLE in stance.ts), so behind the hip.
 */
// The ball a little ahead on the third pass (2026-12-08, after the reference's side view: the
// knee just ahead of the hip, the shin slanting back to the ankle, the metatarsal forward down to
// the toes; -0.02 before).
// Wider on the ninth pass for a knock-kneed X, back to hip width on the tenth (the user,
// 2026-12-08: "the knees are too close together: an awkward, ridiculous posture"; the
// reference's legs stand parallel under the hips, the knees over the feet).
// 0.05 ahead on 2026-12-09 (-0.15 before): its hips over its heels, as the reference's.
// 0 later that day (the user's lower-leg reference: arched back as a C): the knee further ahead
// of the arched shin (SHIN_ARCH).
// 0.17 across (the user, 2026-12-09: the thighs further apart; 0.12 before), with THIGH_APART.
export const STAND_FEET = [0.17, 0];
/**
 * How far the knees turn in toward each other standing, against 1 ahead (the user, 2026-12-08,
 * after the reference's front view: the knees a little in, not straight rods).
 */
// 0.28 on the ninth pass (the knees close), next to nothing on the tenth (the user, 2026-12-08:
// the knees too close together; the reference's knees stand over its feet; 0.2 before the ninth).
export const STAND_KNEE_IN = 0.04;
/** How much less the foot is tipped up standing than FOOT_UP, radians: a slanting metatarsal. */
// 0.47 on 2026-12-09 (-0.2 before): the knee back toward the heel as the reference's, within 3 % of
// its height; more puts the heel further behind the ball than the reference's and lifts the toes.
// 0.4 on the longer shin (XENO_SHIN 0.88) and arched (SHIN_ARCH), later that day: the toes on the floor.
export const STAND_TIP = 0.4;
/** How far the collarbones drop at the shoulder, radians: slumped, the hands reaching lower. */
// 0.28 before; 0.38 on the third pass (2026-12-08) for lower hands on the man's arms, 0.3 since
// the xenomorph has its own longer ones (SKELETON.XENO in rig.ts). 0.1 on 2026-12-09: the
// shoulders' tops higher, as the reference's, under the forward roll (STAND_PROTRACT). 0.25 with
// its shorter arms (the user, 2026-12-09): the hands lower, inside the collarbone's range.
// -0.05 later that day (the user: "raise the shoulders and arms higher"): shrugged up 3.6 cm.
// 0.25 on 2026-12-10: the collarbones no longer rolled forward (STAND_PROTRACT) had lifted the
// joints 5 cm past that height (84.1 % to 87.1 % of the height); this brings them back to the
// height the user approved in PR #723 (84.5 %, pose-report --measure shoulder_h).
export const STAND_SLUMP = 0.25;
/**
 * How far the collarbones roll forward round the chest, radians: the shoulders ahead of the hips,
 * the arms hanging in front of the body's line (a reference picture's side view, 2026-12-09: its
 * shoulders 0.2 m ahead of its hips, ours 0.1 m).
 */
// -0.05 on 2026-12-10 (0.5 before): the shoulder girdle after human anatomy. Rolled forward, the
// joints stood 9 cm ahead of the chest's mid-depth (5.6 % of its height), the arms stuck on the
// front of the bust; now the collarbones run out and a little back, the joints over the middle of
// the ribcage's depth (within 0.1 %), the hunch (STAND_BEND) still carrying the shoulders ahead
// of the hips.
// 0 later that day, with STAND_SLUMP's drop: the joints stay over the ribcage's mid-depth at
// PR #723's height (xeno/shoulder.test.ts).
export const STAND_PROTRACT = 0;
