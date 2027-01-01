// The woman's body and the posed skin as numbers (pose.ts retargets, relaxes and colours it):
// metres on the man's rest mesh, scales against the man's.
import type { Vec3 } from '../../mesh';
import { XENO_ARM, XENO_FORE, XENO_SHIN, XENO_THIGH, XENO_TRUNK } from '../../rig';

/**
 * How much smaller its head is than before 2026-12-09 (the user, 2026-12-09: head 0.365 H to match
 * the reference proportions): HEAD_K in skin/xeno.ts, and the skin on the head joint (the neck's
 * top, which runs up into the skull) with it. 0.85 after the reference's side view (the user,
 * 2026-12-09: crown to jaw 0.27 of its height; 0.77 gave 0.21 on the forward neck).
 */
export const HEAD_SHRINK = 0.85;
/** How much lower again the neck's top runs into the smaller skull, against HEAD_SHRINK. */
export const NECK_TOP = 0.55;
/**
 * Per joint how the xeno's parts scale about it from the man's, as SCALE below (the user,
 * 2026-12-08: its own skeleton, longer arms; XENO_ARM in rig.ts): its upper arms and forearms
 * stretched along their bones, its thighs lengthened (XENO_THIGH), its shins shortened
 * (XENO_SHIN), its trunk shortened (XENO_TRUNK) and its head smaller (HEAD_SHRINK); its neck the
 * man's.
 */
export const SCALE_X: number[][] = (() => {
  const one = [1, 1, 1];
  const [arm, fore] = [
    [1, XENO_ARM, 1],
    [1, XENO_FORE, 1],
  ];
  const side = [one, arm, fore, one];
  const leg = [[1, XENO_THIGH, 1], [1, XENO_SHIN, 1], one, one];
  // Its trunk shorter (XENO_TRUNK, 2026-12-09).
  const trunk = [1, XENO_TRUNK, 1];
  // Its height more: shrunk about the head joint, not the skull's middle, its top came out of it.
  const head = [HEAD_SHRINK, HEAD_SHRINK * NECK_TOP, HEAD_SHRINK];
  return [one, trunk, trunk, one, head, ...side, ...side, ...leg, ...leg, arm, arm];
})();

/**
 * Per joint how the woman's parts scale about it from the man's (across, along y, in depth), the
 * skin's two swing joints last: a narrower waist and ribs on hips a little wider, a slimmer neck,
 * a head 4 % smaller, slimmer and shorter arms, smaller hands, slimmer shins, smaller feet.
 */
export const SCALE: number[][] = (() => {
  const [arm, fore, hand] = [
    [0.86, 0.275 / 0.29, 0.86],
    [0.85, 0.25 / 0.26, 0.85],
    [0.9, 0.92, 0.9],
  ];
  const [thigh, shin, foot] = [
    [1, 1, 1],
    [0.93, 1, 0.93],
    [0.9, 1, 0.92],
  ];
  const chest = [0.89, 0.95, 0.9];
  return [
    [1.04, 1, 1],
    [0.87, 0.115 / 0.12, 0.88],
    chest,
    [0.86, 0.955, 0.86],
    [0.96, 0.96, 0.96],
    ...[chest, arm, fore, hand],
    ...[chest, arm, fore, hand],
    ...[thigh, shin, foot, foot],
    ...[thigh, shin, foot, foot],
    arm,
    arm,
  ];
})();

/** How far out the woman's bust stands at its fullest, on the man's rest mesh, metres. */
export const BUST = 0.028;
/** Where it is fullest, metres up (the user, 2026-11-11: a little higher; it was 1.345). */
export const BUST_Y = 1.37;
/**
 * How sharply her bust faces forward and her buttocks back (of the normal's depth); the bust's middle across and
 * its half width, its half height under and over BUST_Y.
 */
export const FACING = 1.6;
export const BUST_X = 0.066;
export const BUST_W = 0.05;
export const BUST_UNDER = 0.042;
export const BUST_OVER = 0.065;
/** Her buttocks: how far out, their middle across and half width, their height and half height. */
// Less far out (the user, 2026-12-29: a little smaller, with the man's own in lofts.ts; 0.012 before).
export const SEAT = 0.007;
export const SEAT_X = 0.085;
export const SEAT_W = 0.07;
export const SEAT_Y = 0.94;
export const SEAT_H = 0.075;
/**
 * Her hips out at the sides and her waist in under the ribs: how sharply they face sideways, the
 * hips' width, height and half height, the waist's.
 */
export const HIPS_FACE = 1.4;
export const HIPS = 0.009;
export const HIPS_Y = 0.93;
export const HIPS_H = 0.075;
export const WAIST = 0.006;
export const WAIST_Y = 1.175;
export const WAIST_H = 0.05;
/** A vertex weighed this much to an arm is the arm's: her volumes leave it. */
export const ARMED = 0.5;
/** The inside of an open mouth. */
export const MOUTH = [0.02, 0.006, 0.006];
/** The open lips' inner edges, as a share of the lips' colour: the rim rolls into the dark, no outline. */
export const INSIDE_LIPS = 0.22;
/** How much each of the jaw's, the grit's and the bite's channels opens the mouth. */
export const OPEN_JAW = 4;
export const OPEN_GRIT = 3;
export const OPEN_BITE = 0.5;
/** The flush's tint of the cheeks, per channel. */
export const FLUSH: Vec3 = [0.14, -0.12, -0.12];
/** The relaxing's passes (Taubin): each shrinks, then the next inflates back. */
export const RELAX_PASSES = 14;
export const SHRINK = 0.5;
export const INFLATE = -0.53;

/**
 * The xeno's leg as sections (LEG_X in xeno.ts), from the hip down to the ankle: [height on
 * the man's rest leg, metres (the shin's shortened about the knee by XENO_SHIN when posed); the
 * section's middle out from the body's middle; its middle ahead of the bone (negative: behind it); its half width across; its half depth;
 * its place along the chain, 1 the thigh, 2 the shin, between them blended]. Each an ellipse: one
 * continuous limb, no flat faces.
 */
// Blocked out in Blender on the eighth pass (the user, 2026-12-08: "iterate until it looks like
// the model", the legs read as boxy robot parts) against the reference sculpt, at the standing
// pose's angles: thigh 6 degrees ahead of vertical, shin 71 behind, the knee at 0.53 of the hip's
// height and the ankle at 0.43. A thick thigh wide at the hip, the two nearly touching at the top
// seen from the front (earlier passes: muscled thighs, 2026-11-15 and 17; thick at the hip
// tapering to the knee, the fifth pass), deep at its bottom over a bony knee (not a ball stuck
// on, the seventh), its back flowing into a calf behind the shin's top (the reference's side view,
// the third), the shin lean down a thick heel tendon to a high, knobbed ankle. On the ninth (the
// user, 2026-12-08: "it must be fixed"): the thigh's top the pelvis' outline, no ledge, the two
// nearly touching inside; a leaner mid-shin (0.125 of the hip's height, as the reference's). On
// the tenth (the user, 2026-12-08: "the ankles are raw blocks"): the shin narrowing down its
// Achilles tendon into a waist at the ankle. On the fourteenth (the user, 2026-12-08: "refine the
// calves and ankle, down there it is a rather big cylinder"): the calf swelling high under the
// knee, then tapering fast into a lean tendon-like lower shin (0.082, 0.058, 0.054, 0.056 and 0.053
// deep below the calf before).
/**
 * The shin's arch back (the user, 2026-12-09, a reference of the lower leg: "the legs are no
 * longer arched backward", a C from the knee down to the foot): its sections' middles moved back
 * by up to [depth, metres] between the heights [from, to] on the man's rest leg, none at the ends.
 */
export const SHIN_ARCH = [0.055, 0.52, 0.15];
const arch = (h: number) =>
  h < SHIN_ARCH[1] && h > SHIN_ARCH[2]
    ? SHIN_ARCH[0] * Math.sin((Math.PI * (SHIN_ARCH[1] - h)) / (SHIN_ARCH[1] - SHIN_ARCH[2]))
    : 0;
/**
 * The thighs apart (the user, 2026-12-09, a reference of the thighs: "the thighs further apart",
 * each its own limb and the pelvis drawn between them; they nearly touched inside before): their
 * sections out by up to [metres] and narrower across by up to [share] at the top, both fading to
 * none down at the height [on the man's rest leg] over the knee.
 */
export const THIGH_APART = [0.022, 0.14, 0.5];
/**
 * The thigh's muscles (the user, 2026-12-09: "more muscular, not a straight tube, the muscles
 * curved shapes from top to bottom, thickest in the middle then thinner and thinner toward the
 * knee"): [height of the swell on the man's rest leg, its half spread, its growth; the height and
 * half spread of the taper over the knee, its share; how far the swell stands ahead, metres].
 */
export const THIGH_MASS = [0.73, 0.1, 0.2, 0.55, 0.06, 0.12, 0.012];
export const LEG_SECTIONS: number[][] = [
  [0.9, 0.074, 0.004, 0.068, 0.1, 0.3],
  [0.85, 0.079, 0.004, 0.076, 0.104, 0.6],
  [0.79, 0.083, 0.012, 0.08, 0.104, 0.785],
  [0.73, 0.086, 0.016, 0.077, 0.098, 1],
  [0.67, 0.09, 0.01, 0.066, 0.088, 1],
  [0.61, 0.094, 0, 0.057, 0.082, 1],
  [0.56, 0.097, -0.01, 0.05, 0.09, 1],
  [0.525, 0.1, -0.016, 0.047, 0.104, 1.29],
  [0.495, 0.1, -0.028, 0.046, 0.108, 1.54],
  [0.465, 0.1, -0.04, 0.045, 0.108, 1.79],
  [0.43, 0.1, -0.046, 0.045, 0.098, 2],
  [0.38, 0.1, -0.036, 0.04, 0.064, 2],
  [0.32, 0.1, -0.02, 0.031, 0.042, 2],
  [0.26, 0.1, -0.015, 0.026, 0.034, 2],
  [0.2, 0.1, -0.015, 0.025, 0.032, 2],
  // The last: the ankle's arch takes the leg on from it, round into the metatarsal (the user,
  // 2026-12-08, eleventh pass: not two rods at a corner; xeno/ankle.ts). The rings at 0.115 and
  // 0.085 went down straight to a dome before.
  [0.15, 0.1, -0.015, 0.025, 0.032, 2],
].map(([h, x, z, rx, ...r]) => {
  const t = Math.min(Math.max((h - THIGH_APART[2]) / (0.9 - THIGH_APART[2]), 0), 1);
  const [c, w, grow, k, kw, thin, ahead] = THIGH_MASS;
  const mass = 1 + grow * Math.exp(-(((h - c) / w) ** 2)) - thin * Math.exp(-(((h - k) / kw) ** 2));
  const [rz, ...rest] = r;
  return [
    h,
    x + THIGH_APART[0] * t,
    z - arch(h) - ahead * Math.exp(-(((h - c) / w) ** 2)),
    rx * (1 - THIGH_APART[1] * t) * mass,
    rz * mass,
    ...rest,
  ];
});
/**
 * The muscles over the leg's sections (LEG_X's bulge): [height, its half spread; angle round from
 * the front, radians, outward positive, its half spread; how much the section's radius grows
 * there]. Not ellipses (the user, 2026-12-08, ninth pass: a cylinder, not a thigh): the
 * quadriceps' mass swelling in front above the knee and its teardrop inside, the hamstrings
 * behind, the outside flattened under the hip's flap, a groove between the front's and the back's
 * muscles each side and the shin's bony crest (the ankle's knobs moved to the metatarsal's top,
 * metatarsal() in xeno/limbs.ts, on the tenth pass).
 */
export const LEG_LOBES = [
  [0.64, 0.09, 0, 0.9, 0.13],
  [0.8, 0.08, -0.3, 0.8, 0.06],
  [0.6, 0.05, -0.7, 0.45, 0.09],
  [0.72, 0.12, Math.PI, 0.9, 0.08],
  [0.82, 0.08, Math.PI / 2, 0.5, -0.1],
  [0.7, 0.16, 1.95, 0.2, -0.07],
  [0.7, 0.16, -1.95, 0.2, -0.06],
  [0.3, 0.12, 0, 0.35, 0.04],
  // The thigh's top drawn in at its inner front (2026-12-12): it passes out of the pelvis along the
  // groin's V, high outside and low inside, instead of as a flat slab across.
  [0.97, 0.06, -0.55, 0.7, -0.5],
];
/**
 * Light abdominals under the rib carapace (the user, 2026-12-10: "a tight rib carapace wrapped round
 * the abdomen, with light abs below it"), on the trunk's skin (TRUNK_X's bulge) as LEG_LOBES, both
 * sides alike: two rows of pads either side of the middle on the belly's rings (BELLY in xeno.ts), a
 * groove across between them and one down the middle.
 */
export const TRUNK_ABS = [
  // The sunk midline, the linea alba, from the xiphoid to the pelvis (xeno/abdomen.ts lays the
  // rectus' blocks either side; 2026-12-10).
  [1.16, 0.09, 0, 0.1, -0.12],
  // The external obliques: a smooth band on each flank, from the cage's edge down to the hip.
  [1.15, 0.09, 1.15, 0.4, 0.09],
  // The rectus' bed (2026-12-10, the critic: the belly under the cage faced the floor, in shadow):
  // fuller ahead under the margin, so the blocks on it face forward.
  [1.2, 0.07, 0.3, 0.4, 0.14],
];
/**
 * The front of the pelvis after the human body (2026-12-12, the user: the lower belly a row of
 * lumps under the abs; "more hollow in the middle, one even look with hips that stand out"), on
 * the trunk's skin under the rectus (TRUNK_X's bulge, as TRUNK_ABS, both sides alike), fading out
 * by PELVIS_TOP so the abs above keep their skin: [height, half spread; angle, half spread; growth].
 */
export const TRUNK_PELVIS = [
  // The lower belly sunk between the hip bones, deepest at the midline toward the groin.
  // Its top fading in from under the abs, no edge (spread 0.08 before).
  [0.9, 0.075, 0, 0.5, -0.3],
  // The hip bone's front point (the anterior superior iliac spine) standing out each side, above
  // and outside the thigh's top, and its crest curving back from it round the flank.
  // (2026-12-12, the user: erase the hips standing out at the top, the thighs' tops mark them) The
  // point lower and smaller, at the thigh's top (1.0 m and 0.22 before), the crest gone ([1.01,
  // 0.022, 1.25, 0.3, 0.1] before): its top cut by the fade under the abs drew a ledge.
  [0.975, 0.022, 0.82, 0.18, 0.2],
];
/**
 * The inguinal creases (the V-lines) on the trunk's skin, each from the hip bone's point down and
 * in to the groin: [height and angle at its top, at its bottom, its half width (radians, a
 * centimetre of height reads as 0.1), its depth as a share of the radius].
 */
export const PELVIS_CREASES = [
  // Under it the trunk falls back behind the thigh's front, which passes into it there.
  // (2026-12-12, the user: the thigh higher toward the hip, less hollow between them) Its top up to
  // 1.02 m and further round (1.0 m, 1.0 radian before), shallower and narrower (0.12 wide and
  // 0.12 deep before).
  [1.02, 1.05, 0.92, 0.4, 0.1, -0.07],
];
/**
 * The hip's ledge at the sides smoothed away into the flank (2026-12-12, the user: "erase the
 * protruding hips at the top and make the thighs' tops stand out more"): the girdle's crest
 * (TRUNK_X in skin/xeno.ts) drawn in, as TRUNK_PELVIS but not faded, at the sides only, clear of
 * the abs ahead: the thigh's rounded top marks the hip instead.
 */
export const HIP_SIDES = [[1.02, 0.04, Math.PI / 2, 0.45, -0.15]];
/** The height the pelvis' shaping (TRUNK_PELVIS, PELVIS_CREASES) fades out by, from 0.03 under it. */
export const PELVIS_TOP = 1.03;
/** Its rings kept far: the top's inside the pelvis, every third down the leg, the arch's first, the ring past it and the dome's point. */
export const LEG_FAR = [0, 3, 6, 10, 13, 17, 18, 19];
