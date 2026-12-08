// The xenomorph's limbs as numbers (limbs.ts builds them): metres in each joint's frame unless said.
import type { Vec3 } from '../../mesh';

/** Where the metatarsal (the foot) ends, from the ankle, in the foot joint's frame: longer than the rig's foot. */
// Longer on the sixth pass (the user, 2026-12-08, after the reference's legs: a long metatarsal
// standing a high ankle; [0, -0.035, -0.25] before), over a shorter shin (XENO_SHIN in rig.ts).
export const FOOT_TIP: Vec3 = [0, -0.05, -0.4];
/**
 * How much thicker the metatarsal is than it was, its tendons spread over it as far (the user,
 * 2026-12-08, sixth pass, after the reference's legs: a sinewy bone as thick as the shin, not a
 * rod).
 */
export const META_R = 1.8;
/**
 * The cord behind the metatarsal, from the heel's pad to the ball (the user, 2026-12-08, eighth
 * pass: an oval sinewy limb, not a box; 0.006 to 0.0045 before). The bone's own radii are
 * META_DOWN's (data/foot.ts).
 */
// The malleoli, the ankle's bend and the heel's pad (the tenth pass) are the ankle's arch's on the
// eleventh (data/ankle.ts).
export const META_CORD = [0.017, 0.013, 0.01];
/**
 * How far apart its tendons run over the metatarsal, metres (0.011 before the sixth pass, 0.017
 * before the eighth's narrower bone).
 */
export const META_SPREAD = 0.006;

/** The three front toes: how far out to the side each goes (in widths of TOE_W) and its length. */
// Long and fine (the user, 2026-11-17: slimmer, more real feet); longer after a reference sculpt
// (the user, 2026-12-08: long thin clawed toes; 0.125, 0.15 and 0.125 before).
export const TOES = [
  [-1, 0.15],
  [0, 0.18],
  [1, 0.15],
];
export const TOE_W = 0.027;

/** The shoulder's disc: its sides round at each level of detail (none far). */
export const CUFF_SIDES = [8, 20, 24, 36];
/**
 * The shoulder's disc: its middle across (outward), the shoulder's half width and half depth in
 * its plane, the disc's half thickness (negative: from the inner face), how far its rim stands out
 * of the shoulder's section, and how round its faces' domes are (the user, 2026-11-16: the circle
 * filled, thicker and wider).
 */
export const CUFF_MID = -0.024;
export const CUFF_WIDE = 0.054;
export const CUFF_DEEP = 0.058;
export const CUFF_THICK = -0.027;
export const CUFF_RIM = 1.41;
export const CUFF_DOME = 0.55;

/**
 * The shin's lines (sinews() in shin.ts) on its skin: [round from its front, radians, outward; from
 * and to, heights on the man's rest leg as LEG_SECTIONS']. The heel's cord down its back, a tendon
 * down each side of its front, the striated tube between them (the eighth pass, 2026-12-08).
 */
// Ending where the ankle's arch starts on the eleventh pass (data/ankle.ts; 0.11 to 0.14 before),
// its lobes going on round the bend; the striated tube a hand higher, clear of the arch's front
// corner, which it bridged.
export const SHIN_CORD = [Math.PI, 0.39, 0.15];
// Two more down the calf's sides on the ninth pass (the user, 2026-12-08: the reference's sinews).
export const SHIN_TENDONS = [
  [-0.6, 0.39, 0.15],
  [0.6, 0.39, 0.15],
  [2.2, 0.38, 0.16],
  [-2.2, 0.38, 0.16],
];
export const SHIN_TUBE = [0, 0.39, 0.25];

/**
 * Sharper and more pronounced (the user, 2026-12-08: a more aggressive style): the elbows' and
 * the heels' spurs [length, thickness at the root] (0.12 by 0.016 and 0.13 by 0.015 before), the
 * toes' claws' length against what they were, and the forearms' and shins' tendons' thickness
 * against what it was.
 */
export const ELBOW_SPUR = [0.19, 0.018];
export const HEEL_SPUR = [0.19, 0.017];
/**
 * Where the heel's spur leaves the shin joint, metres down the man's shin (times XENO_SHIN) and
 * behind it, and its way (the user, 2026-12-08, tenth pass: it sat too high; [0.4, 0.03] and
 * [-0.75, 0.66] before): out of the heel behind the ankle, pointing back and up.
 */
export const HEEL_SPUR_AT = [0.47, -0.01];
export const HEEL_SPUR_WAY: [number, number, number] = [0, -0.7, 0.7];
/**
 * The knee's spur (knee() in plates.ts, the user 2026-12-08, eighth pass, after the reference
 * sculpt): out of the knee's front, pointing down along the thigh, [length, thickness at the root],
 * where it starts on the thigh joint, and its way.
 */
export const KNEE_SPUR = [0.11, 0.017];
export const KNEE_SPUR_AT: [number, number, number] = [0, -0.42, -0.08];
export const KNEE_SPUR_WAY: [number, number, number] = [0, -1, -0.3];
/** How far the knee's spur curves down to its point (spur()'s hook), metres. */
export const KNEE_HOOK = 0.006;
export const TOE_CLAW = 1.45;
export const TENDON = 1.35;

/**
 * Its dorsal tubes (horns() in limbs.ts, the user 2026-12-08 after a reference sculpt): their way
 * against their length (out to the side, up, back, and how much they curve up toward the end),
 * how much they taper to the end, and how much thicker every other ring is near (the ribs).
 */
export const TUBE_WAY = [0.12, -0.38, 1, 0.3];
export const TUBE_TAPER = 0.6;
export const TUBE_RIB = 1.18;
