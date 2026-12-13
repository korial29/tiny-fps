// The xenomorph's body as numbers (body.ts builds it): metres in each joint's frame unless said.
import { CHITIN_X } from './common';

/** Bone: its claws and teeth, nothing else. */
export const BONE = [0.62, 0.6, 0.52];
/** Its claws, hands and feet (the user, 2026-11-17: less white): a dull horn, darker than bone. */
// Its body's colour since 2026-12-13 (the user: all the elements of its body in the same colour), a
// little lighter so its nails still read (the user, 2026-12-11); a horn, [0.3, 0.28, 0.24], before.
export const CLAW = CHITIN_X.map(v => v * 1.2);
/**
 * Its nails' points (the user, 2026-12-09: very sharp nails, chitin-dark at the tips): CLAW at
 * the root darkening to this, by this power of the share along the nail.
 */
export const CLAW_TIP = [0.05, 0.05, 0.07];
export const CLAW_DARK = 1.5;

/** The thigh's length, hip to knee. */
export const THIGH = 0.44;
/**
 * The thigh's skin round its bone (onThigh()): its half width at the knee and how much more at the
 * hip, its half depth the same. Thinner after a reference sculpt (the user, 2026-12-08: thin bony
 * legs; [0.067, 0.028, 0.086, 0.034] before), as LEG_X in skin/xeno.ts.
 */
// Thicker toward the hip on the fifth pass (2026-12-08: muscled thighs, LEG_X's `mass`); fitted
// to LEG_X's rings on the seventh, growing evenly up the thigh (its square before), so the muscle's
// ridges (THIGH_BANDS) lie on the skin.
export const THIGH_SKIN = [0.043, 0.053, 0.058, 0.072];

/**
 * The rib cage's arch by height (the user, 2026-11-16: tighter, more of them, higher up on the
 * pecs; a row every 3 cm, the top ones over the pecs only across the front, clear of the armpits):
 * [height at the back, half width, half depth]. Tapering to the waist (the coordinator's third
 * pass, 2026-12-08: no flat rectangle; 0.158 to 0.129 wide down its lower half before; narrower
 * again on the fourth, its sides rounding in).
 */
// Pass 20f (the user, 2026-12-08: "the armpit line must go higher: the arms look glued to the
// ribs"): the upper cage narrower at its sides, clear of the arms (0.14, 0.15, 0.158, 0.16 and
// 0.146 wide before).
// Pass 20i (the user, 2026-12-09: "élargir la cage thoracique aussi", widen the rib cage too):
// about 10% wider round its middle, less at the top rows by the armpits ([0.098, 0.104, 0.112,
// 0.124, 0.132, 0.134, 0.114, 0.096, 0.085] wide before).
// Wider again (the user, 2026-12-09: "the ribcage must be wider"; the reference's barrel chest
// under its shoulders): 23% across round its middle and 9% deeper, less at the top rows by the
// armpits and the bottom ones over the waist (the rows above before).
export const CAGE = [
  [0.2, 0.106, 0.112],
  [0.165, 0.12, 0.124],
  [0.135, 0.138, 0.138],
  [0.09, 0.165, 0.158],
  [0.04, 0.18, 0.155],
  [-0.01, 0.182, 0.15],
  [-0.06, 0.152, 0.138],
  [-0.11, 0.114, 0.121],
  [-0.15, 0.092, 0.111],
];
/**
 * The pecs' breadth (ribs() in body.ts): how far round from the front the cage's upper rows (over
 * the pecs) start, radians, and the cord down their starts (2026-12-10, the user: the pecs wider
 * toward the armpits, as thick, a gap to the arms kept; 1.15 and 0.92 before; then picked from a
 * sweep of [1.4, 1.16], [1.55, 1.3] and [1.7, 1.44]).
 */
export const PEC_FROM = [1.55, 1.3];
/**
 * A rib's radius at its ends and how much more in its middle: thick folds stacked down the chest
 * after a reference sculpt (the user, 2026-12-08; 0.0025 and 0.0075 before).
 */
// Deeper again on the second pass (2026-12-08; [0.0035, 0.0105] on the first).
// Deeper again on the fifth pass (2026-12-08: a more aggressive style, deep grooves).
export const RIB_R = [0.005, 0.016];
/**
 * How far each rib's middle stands out of the trunk's skin, as a share of its radius (hug() in
 * xeno/hug.ts; 2026-12-10, the user: a tight rib carapace wrapped round the abdomen, the ribs
 * hugging the belly, not standing off it; CAGE's arch alone before, 1 to 4 cm off the skin).
 */
export const RIB_LIFT = 0.35;
/**
 * The lower rows' rise toward the breastbone's foot at the front: the foot's height on the chest
 * joint, and the share of their own drop below it they keep there (0 and 0.12 before 2026-12-10:
 * they all met under the breastbone, the belly bare; now a carapace across it).
 */
export const CARAPACE = [0, 0.25];
/**
 * The costal margin (2026-12-10, the user: rework the abdomen and the cage's lower edge after
 * human anatomy): the cage's lower edge as an inverted V, from the floating ribs' tips at the
 * flanks up to the breastbone's foot (the xiphoid). [height of the flank's end, of the xiphoid
 * (on the chest joint), the flank's angle round from the front, the cord's radius]. The flank
 * 0.15 under and the front 0.02 over, across the cage's 0.114: an arch of about 80 degrees.
 */
// Cord radius 0.013 (2026-12-10, the user: the cords round the thorax thinner; 0.019 before).
export const MARGIN = [-0.15, 0.06, 1.5, 0.013, 0.8];
/** The cord down the pecs' rib starts at the flanks (ribs() in body.ts): its radius where it
 * crosses a rib and pinched between two, metres (0.0075 and 0.006 inline before 2026-12-10, when
 * the user asked for thinner cords round the thorax). */
export const PEC_CORD = [0.0055, 0.0045];
// (2026-12-10, the critic) Xiphoid 0.06 (0.02) and flank -0.15: a steeper V; ribs end on the rim.
// Its last number: how far the cord's middle stands out of the skin, in its radii (0.5 before
// 2026-12-10: a ledge that shades the abdomen under it from the side).
/** How much of the margin's cord, from its flank's end, goes down into the skin, and how deep, metres. */
export const MARGIN_END = [0.5, 0.07];
