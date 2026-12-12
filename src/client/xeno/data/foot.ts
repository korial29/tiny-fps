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
// 0.024 and 0.015 before, running into the three toes). Sunk into the foot's one skin over the
// ball (FOOT_RINGS, the user, 2026-12-12: "several badly joined blocks"; [0.04, 0.03] and [0.018,
// 0.05] after it, radii 0.027, 0.03 and 0.026, curled ahead over the forefoot before): the bone
// plunges into the instep near the toe joint's origin, so a bent toe joint keeps it buried.
export const KNUCKLE = [[0.03, 0.008]];
// Tapering from the bone into the instep (2026-12-12): a ball standing out of it before, and a
// knob at [0.062, 0.012] still with radii 0.015.
export const KNUCKLE_RADII = [0.016];

/**
 * The foot on the toe joint (level standing, -z ahead, the floor FLOOR under its origin, the ball):
 * one faceted skin from the heel through the arch and the ball to the toes' roots, built as a
 * man's (the user, 2026-12-12: "travailler la voute plantaire ... harmoniser, unifier ; s'inspirer
 * d'un pied humain"). It replaces the two rolls across the forefoot (FOREFOOT: [0.032, 0.02, 0.028,
 * 0.02, 0.03, 0.016] and [0.066, 0.015, 0.032, 0.015, 0.034, 0.011], [ahead, up, out to the big
 * toe's side and its radius, out to the little toe's and its radius]), the toes' rays over them
 * (TOE_RAYS, 2026-12-11) and the heel's pad (HEEL_TOE, [0, 0.042, -0.004] to [0, 0.006, 0.048],
 * radii 0.028 to 0.013): blocks stuck onto each other.
 */
// The standing toe joint pitches its front down a little (prowl()): the floor FLOOR under the
// ball and rising FLOOR_TILT of the way ahead (measured on the idle stance, 2026-12-09: the ball
// 0.017 over the floor, the toe joint 0.08 rad down).
export const FLOOR = 0.017;
export const FLOOR_TILT = 0.08;
/**
 * Its sections from the heel to the toes' roots, each [behind the ball (+z), its instep's top over
 * the floor, the top's shift toward the big toe's side, its half widths toward the big toe's side
 * and toward the little toe's, its sole's height over the floor at the big toe's edge, in the
 * middle and at the little toe's edge, how far back its little toe's edge lies]: the heel resting
 * on the floor, the inner (medial) arch lifted about 2 cm at its highest while the outer edge stays
 * near the floor, the sole's middle a little up across it (the transverse arch), the instep the
 * arch's top where the bone comes in, sloping down to the ball, broad and on the floor under the
 * toes' roots, its front slanting back toward the little toe as the toes' roots do. The size of a
 * man's: about 7 cm across the ball (9 with the toes), 16 cm from the heel to the toes' roots.
 */
// The waist narrowed over the arch, the ball wider and swollen over each toe's metatarsal head,
// the instep dipping before the toes' roots (the user, 2026-12-12: from ahead a bare trapezoid
// wedge, from the side a long flat ski; widths widening steadily from the heel to the ball and no
// swells before).
export const FOOT_RINGS = [
  [0.07, 0.034, 0, 0.015, 0.015, 0.004, 0.001, 0.003, 0, 0],
  [0.055, 0.046, 0, 0.022, 0.023, 0.003, 0, 0.002, 0, 0],
  [0.035, 0.058, 0.002, 0.022, 0.023, 0.009, 0.002, 0.002, 0, 0],
  [0.01, 0.066, 0.002, 0.02, 0.021, 0.018, 0.007, 0.003, 0, 0.001],
  [-0.015, 0.058, 0.002, 0.023, 0.024, 0.019, 0.008, 0.002, 0, 0.0015],
  [-0.038, 0.048, 0, 0.031, 0.03, 0.01, 0.004, 0.001, 0.004, 0.0025],
  [-0.053, 0.037, 0, 0.038, 0.035, 0.002, 0.001, 0.001, 0.008, 0.005],
  [-0.067, 0.022, 0, 0.038, 0.036, 0.001, 0.0005, 0.001, 0.012, 0.002],
  [-0.08, 0.016, 0, 0.033, 0.033, 0.003, 0.002, 0.003, 0.016, 0],
];
/** Its ends, closing the skin to a point: [behind the ball, over the floor], the heel's then the front's. */
export const FOOT_ENDS = [
  [0.078, 0.02],
  [-0.088, 0.013],
];
/**
 * Each section's corners round it, the instep's top over the second toe's metatarsal first: [its
 * side (1 the big toe's, -1 the little toe's, 0 the middle), out across that half width, up from
 * that side's sole to the top, 1 over a toe's metatarsal (raised by the section's swell, its last
 * number) or -1 in the furrow between two (sunk by half of it)]. Flat-faced corners: angular (the
 * user prefers facets to round shapes, 2026-12-11), five across the instep's top, highest over the
 * second metatarsal and falling off toward both edges (2026-12-12; one crest and two shoulders,
 * a sloping plane from ahead, before).
 */
export const FOOT_CORNERS = [
  [1, 0.28, 1, 1],
  [1, 0.58, 0.95, -1],
  [1, 0.87, 0.84, 1],
  [1, 1, 0.5, 0],
  [1, 0.6, 0, 0],
  [0, 0, 0, 0],
  [-1, 0.6, 0, 0],
  [-1, 1, 0.4, 0],
  [-1, 0.82, 0.72, 1],
  [-1, 0.5, 0.88, -1],
  [-1, 0.24, 0.96, 1],
  [0, 0, 0.97, -1],
];
/** The sections the far level of detail keeps (FOOT_RINGS' indices). */
export const FOOT_FAR = [0, 2, 4, 6, 8];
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
