// The xenomorph's foot at the ground as numbers (foot.ts builds it): metres.
//
// The twelfth pass (the user, 2026-12-08, after a close reference of the feet: "the ankle" meant
// this, the joint at the very bottom, where the long metatarsal meets the toes on the ground; a thin
// rod ending in spidery claws before): the metatarsal thickening down into a broad knotted joint
// just over the ground, a knob each side, a heel resting behind it, and long thick toes lying flat,
// knuckled, their claws hooking into the ground. Standing, the ball (FOOT_TIP, the toes' origin)
// is 1.4 cm over the floor, the toe joint level and the metatarsal rising up and back from it.
//
// The thirteenth pass (the user, 2026-12-08, against the sculpt reference: the joint read as a
// squared block, the toes as planks, the cords floated and the claws were too long): no condyles,
// knobs nor wrapping cords; the bone itself rounds off into one knuckle over the ball, the toes
// round, tapering and splayed out of it, their claws half as long, hooked down into the floor.

/**
 * The metatarsal's radii down its points (times META_R, metatarsal()): from inside the ankle's arch
 * to 0.8 of the way to the ball, then KNUCKLE's.
 */
// Its top narrower on the tenth pass (the user, 2026-12-08: "the ankles are raw blocks"; 0.022,
// 0.031 before), then from inside the ankle's arch on the eleventh (its ball, 0.017, gone).
// Slim on the fourteenth pass (the user, 2026-12-08: "a rather big cylinder down there", the
// reference's bone lean and worked from the ankle down; 0.021, 0.022, 0.019 and 0.019 before):
// thickest under the ankle's arch, tapering to the knuckle, which flares out of it.
export const META_DOWN = [0.014, 0.0135, 0.0118, 0.0115];
/**
 * Its bony crests: [angle round from its instep (+y on the foot joint) toward its outside (+x),
 * how far each winds round it down its length, radians, and its thickness], each along the bone
 * at RIDGE_AT's fractions of its length, its centre on the bone's skin.
 */
export const META_RIDGES = [
  [2.3, -0.5, 0.0065],
  [-2.3, 0.5, 0.0065],
  [1.45, 0.35, 0.005],
  [-1.45, -0.35, 0.005],
];
export const RIDGE_AT = [0.22, 0.45, 0.68, 0.86];
/**
 * How far the upright segment (the ankle's arch and the metatarsal, standing) bows back toward the
 * heel at its middle, metres, and the length down the foot joint's -z over which it bows: none at
 * the ankle, none from the ball's knuckle on (shankBow() in xeno/shank.ts).
 */
// A "C" opening toward the toes on the sixteenth pass (the user, 2026-12-08, from the model's side
// view: the front edge one long concave arc, the back one convex). It replaces the plantar arch,
// META_BOW, which bowed the bone toward its instep instead (0.022, 0.042 before the fourteenth).
export const SHANK_BOW = 0.04;
// 0.2 on 2026-12-09 with the shorter metatarsal (FOOT_TIP; 0.34 before).
export const SHANK_LEN = 0.2;
/**
 * How far the standing toe joint is tipped against the foot's (radians): the metatarsal, -z on its
 * joint, comes down onto the ball this much off the vertical of the level toes (prowl() in
 * soldier.ts).
 */
export const STOOD = 0.37;
/**
 * The bone's end curling forward through the knuckle over the ball into the toes' roots, on the
 * foot joint but laid out as the standing toes see it: [up from the ball, ahead of it] and radii.
 * Down the bone, then bending ahead along the floor, the bend's back the rounded heel resting over
 * the floor, its front flowing into the toes' tops.
 */
// Ending in the forefoot's rolls (FOREFOOT, 2026-12-09: [0.024, 0.058] and [0.01, 0.092], radii
// 0.024 and 0.015 before, running into the three toes).
export const KNUCKLE = [
  [0.062, 0.012],
  [0.04, 0.03],
  [0.018, 0.05],
];
export const KNUCKLE_RADII = [0.027, 0.03, 0.026];

/**
 * Its forefoot on the toe joint (level standing, -z ahead, the floor FLOOR under its origin, the
 * ball): real feet (the user, 2026-12-09: "a foot's forefoot with a ball and toes, human-like toes,
 * the big toe included, short, with very sharp pointed nails", not the three long clawed toes of the
 * thirteenth pass). Two rolls across it out of the knuckle, each [ahead, up off the floor, out to
 * the big toe's side and its radius, out to the little toe's and its radius]: the arch's front,
 * then the ball resting on the floor.
 */
// The standing toe joint pitches its front down a little (prowl()): the floor FLOOR under the
// ball and rising FLOOR_TILT of the way ahead (measured on the idle stance, 2026-12-09: the ball
// 0.017 over the floor, the toe joint 0.08 rad down).
export const FLOOR = 0.017;
export const FLOOR_TILT = 0.08;
// The size of a man's (2026-12-09): about 9 cm across the ball, out ahead of the knuckle. The ball
// lower and slimmer on 2026-12-11 (the user: the forefoot's top read as a flat square slab; [0.064,
// 0.02, 0.034, 0.02, 0.036, 0.014] before), and the arch's front roll too ([0.034, 0.026, 0.03,
// 0.026, 0.032, 0.021] before): the toes' rays (TOE_RAYS) ride over both.
export const FOREFOOT = [
  [0.032, 0.02, 0.028, 0.02, 0.03, 0.016],
  [0.066, 0.015, 0.032, 0.015, 0.034, 0.011],
];
/**
 * Each toe's metatarsal ray over the forefoot's top (the user, 2026-12-11: a raised arch at the
 * middle sloping down to the toes, a ridge running back from each knuckle into it): from RAY_BACK
 * ahead of the ball, drawn in to RAY_IN of its toe's offset from the middle, at TOE_RAYS[i] over the
 * floor, down onto its toe's root and first knuckle, RAY_R times the toe's radius thick.
 */
export const RAY_BACK = 0.02;
export const RAY_IN = 0.7;
export const TOE_RAYS = [0.054, 0.057, 0.054, 0.048, 0.04];
export const RAY_R = 0.9;
/**
 * The five toes, the big toe first: [out from the middle toward the big toe's side (negative past
 * the middle), ahead to its root, length, radius], each out of the ball, knuckled along TOE_JOINTS,
 * resting on the floor at its tip, splayed by TOE_FAN of its length away from the middle. Far keeps
 * its root and tip.
 */
// Apart, slimmer and a quarter longer (the user, 2026-12-11, "retravailler les pieds des xeno",
// then "orteils et ongles": the toes read as lumps fused into a mitten; [0.03, 0.068, 0.046,
// 0.016], [0.011, 0.074, 0.037, 0.012], [-0.006, 0.072, 0.034, 0.0115], [-0.021, 0.067, 0.029,
// 0.0108] and [-0.034, 0.058, 0.024, 0.01] before): at least 3 mm between neighbours at mid-length.
export const TOES_X = [
  [0.033, 0.068, 0.058, 0.0125],
  [0.0105, 0.074, 0.046, 0.009],
  [-0.0085, 0.072, 0.042, 0.0085],
  [-0.0265, 0.067, 0.036, 0.008],
  [-0.0425, 0.058, 0.03, 0.0075],
];
/**
 * Each toe's points from root to tip: [ahead along its length (0 its root, 1 its tip), lifted over
 * resting on the floor and its radius, both times the toe's radius]: buried in the ball, a first
 * knuckle arched over it, a narrower neck, a second knuckle, then the tip down on the floor.
 */
// Knuckled on 2026-12-11 (the user: angular, knuckled toes; one arch over a round sausage before,
// TOE_ARCH 1, radii 1, 0.92 and 0.72).
export const TOE_JOINTS = [
  [-0.2, 0.25, 1],
  [0.3, 0.9, 0.95],
  [0.52, 0.55, 0.78],
  [0.74, 0.3, 0.85],
  [1, -0.25, 0.62],
];
/** Sides round a toe at each level of detail: few, faceted (the user, 2026-12-11: angular over round). */
export const TOE_SIDES = [3, 5, 6, 6];
// Side by side as a man's, barely fanned (0.12 before, 2026-12-09); 0.06 on 2026-12-11 to part them.
export const TOE_FAN = 0.06;
/**
 * Its nails (the user, 2026-12-09: short, tapered, a little hooked, dark tips): on each toe's top
 * from over its second knuckle, [reach past the tip against the toe's radius, how far down the
 * point hooks toward the floor against it, root width against it], the last share of their length
 * CLAW_TIP-dark.
 */
// Lying on the toes' tops, a short point past each (the user, 2026-12-09, on [1.9, 0.8, 0.7]: the
// toes "strangely arranged", a comb of nails sticking out ahead). Longer, wider and rooted further
// back on 2026-12-11 (the user: nails not visible at all; [0.9, 0.6, 0.75] and NAIL_DARK 0.45
// before, from the tip's top): still on the toe, hooked down to the floor.
// 1.6 reach on the second pass the same day (the user, "continuer": a little longer; 1.4 before).
export const TOE_NAIL = [1.6, 0.85, 0.85];
/** How far back of the tip, against the toe's radius, the nail is rooted on its top. */
export const NAIL_BACK = 0.6;
export const NAIL_DARK = 0.5;
/**
 * The heel behind the knuckle, on the toe joint: out of the bone's back, sloping down to a pad
 * resting on the floor behind its bend, standing out behind it as the reference's: points and radii
 * (its short claw gone with the real feet, 2026-12-09).
 */
export const HEEL_TOE = [
  [0, 0.042, -0.004],
  [0, 0.018, 0.026],
  [0, 0.006, 0.048],
];
export const HEEL_TOE_R = [0.028, 0.023, 0.013];
