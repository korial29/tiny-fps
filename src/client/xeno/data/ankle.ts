// The xenomorph's ankle as numbers (ankle.ts sweeps it): metres in the foot joint's rest frame,
// from the ankle (y up, z back; the metatarsal runs forward along -z at rest, down when it stands).
//
// The eleventh pass (the user, 2026-12-08: the shin and the metatarsal met as two straight rods at
// a hard corner; the reference's ankle is one thick arch, the shin's back flowing round the heel
// into the metatarsal's, the front corner filled): one loft swept round a quarter circle from the
// shin's ring at ANKLE_FROM down into the metatarsal, its rings eased from the shin's joint to the
// foot's, so it bends with the ankle.

/** The shin's ring the arch starts from: its height on the man's rest leg (a row of LEG_SECTIONS). */
export const ANKLE_FROM = 0.15;
/** The radius of the quarter circle the arch's middle follows, round the front corner. */
export const ANKLE_R = 0.075;
/**
 * The arch's sections along it, `t` 0 at the shin's ring to 1 where the circle ends, then on along
 * the metatarsal (`t` over 1: that many times ANKLE_R ahead, the bone's height ANKLE_RISE over
 * it): [t, half width across, half depth in front (the corner's side), half depth behind (the
 * heel's)]. Before them, at `t` 0, the shin's own ring (LEG_SECTIONS); then the joint thick as the
 * lower shin all round the bend, fuller behind round the heel, then sinking into the metatarsal's
 * bone and its cord under it (metatarsal() in limbs.ts), which come out of it.
 */
// A calf down the upright segment's back on the fifteenth pass (the user, 2026-12-08: "more
// muscle at the top of the shin", the segment under the heel's spike): swelling behind just under
// the bend and tapering out by the bone's middle (0.04, 0.032, 0.026 and 0.022 behind, 0.03, 0.026,
// 0.023 and 0.021 across at 1 to 2.5 before; 0.019 behind and across at 3). On the sixteenth (the
// user, 2026-12-08: the calf too pronounced, the segment a "C" in profile as the model's): the calf
// a hint behind, tapering evenly from the bend down (0.046, 0.044, 0.052, 0.062, 0.052 and 0.036 at
// 0.5 to 2.5 the fifteenth); the segment bows back instead (shankBow() in xeno/shank.ts).
export const ANKLE_SECTIONS = [
  [0.25, 0.029, 0.034, 0.042],
  [0.5, 0.031, 0.031, 0.042],
  [0.75, 0.031, 0.032, 0.041],
  [1, 0.032, 0.034, 0.04],
  [1.5, 0.03, 0.03, 0.038],
  [2, 0.026, 0.026, 0.034],
  [2.5, 0.023, 0.022, 0.028],
  [3, 0.02, 0.02, 0.022],
];
/** The sections kept far and near, the shin's ring 0 (close keeps all, with one more between each two). */
export const ANKLE_LODS = [
  [0, 2, 4, 6, 8],
  [0, 1, 2, 3, 4, 5, 6, 7, 8],
];
/** How far the metatarsal's top rises over the circle's end by the arch's last section. */
// Below the circle's end on the sixteenth pass (0.006 before), on the bone's straight line; both
// bow back the same (shankBow() in xeno/shank.ts).
export const ANKLE_RISE = -0.016;
/**
 * The lobes on the arch (as LEG_LOBES on the leg): [t, half length along, angle from the front
 * toward the outside, half width in angle, how much fuller]. The malleoli, a knob each side of the
 * bend; the heel's cord down its back; two tendons down its front corners.
 */
export const ANKLE_LOBES = [
  [0.55, 0.22, Math.PI / 2, 0.5, 0.3],
  [0.5, 0.22, -Math.PI / 2, 0.5, 0.24],
  [0.6, 0.9, Math.PI, 0.32, 0.1],
  // Hard, narrow ridges on the sixteenth pass (0.25 wide, 0.07 high before): an angular section.
  [0.9, 1.4, 0.75, 0.16, 0.12],
  [0.9, 1.4, -0.75, 0.16, 0.12],
  [1.4, 1.2, 1.9, 0.16, 0.1],
  [1.4, 1.2, -1.9, 0.16, 0.1],
  // The calf's heads, swelling its sides behind (the fifteenth pass).
  [1.6, 0.5, 2.4, 0.5, 0.06],
  [1.6, 0.5, -2.4, 0.5, 0.05],
];
