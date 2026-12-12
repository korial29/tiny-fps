// The xenomorph's body as numbers (body.ts builds it): metres in each joint's frame unless said.

/** Bone: its claws and teeth, nothing else. */
export const BONE = [0.62, 0.6, 0.52];
/** Its claws, hands and feet (the user, 2026-11-17: less white): a dull horn, darker than bone. */
export const CLAW = [0.3, 0.28, 0.24];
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
 * The windows in a thigh (the user's picture, 2026-11-17): [round the thigh from its front, radians,
 * outward; from and to, as shares of its length; the ribbed tube's radius]. One, on the outside of
 * its front (the user, 2026-11-17: only the one on the side).
 */
// None on the seventh pass (the coordinator, 2026-12-08, after the reference: its framed slit read
// as an armour panel; the muscle's ridges, THIGH_BANDS in plates.ts, took its place).
export const WINDOWS: number[][] = [];

/**
 * The hips' tubes (hips()) drawn in by these across, up and in depth, onto the narrower pelvis
 * (the user, 2026-12-08: a narrow pelvis after a reference sculpt).
 */
export const HIPS_IN = [0.74, 1, 0.82];

/** The legs' and hips' details, discreet (the user, 2026-11-17: darker): their tubes' shade (and CORD, body.ts). */
export const DIM = 0.45;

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
 * The floating ribs on the spine joint, two under the cage (the user, 2026-11-15), shorter, not
 * reaching round to the front: [height at the back, half width, half depth, where it starts round
 * from the back].
 */
export const FLOATING = [
  [0.035, 0.122, 0.108, Math.PI],
  [0.005, 0.124, 0.106, Math.PI],
];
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
/**
 * The rectus abdominis, a column either side of the sunk midline (the linea alba) under the
 * margin: one block per row, [top, bottom (heights on the chest joint), inner and outer edge
 * (metres off the middle)]. Three tendinous intersections between them and the margin; the
 * bottom pair the longest, every block narrower toward the pelvis.
 * (2026-12-10, the critic: flat pills across the belly read as full-width slabs, more ribs) Each
 * block is now a rounded dome of its own, taller than wide, its inner edge off the middle so the
 * linea alba shows as a dark groove between two columns.
 * (2026-12-10, the user: small blocks read as flat discs) Wider and taller, the columns filling
 * the space from the margin's V down to the pelvis; the gaps between blocks are grooves.
 * (2026-12-10, the user: the top pair cut into the lowest ribs) The top pair lower and narrower,
 * tucked inside the V: its fifth number, its width at its top as a share (abdomen.ts), slants
 * its outer edge along the margin; clear of the margin's cord (abdomen.test.ts). Before:
 * [0.038, -0.038, 0.01, 0.064], [-0.05, -0.132, 0.01, 0.072], [-0.144, -0.265, 0.01, 0.066].
 * (2026-12-12, the user: the abs packed closer together) The rows 4 mm apart (12 before) and the
 * inner edges 4 mm off the middle (10 before), the area kept: each block grown into the old gaps.
 * (2026-12-12, the user: tighter still) Rows 2 mm apart, inner edges 2 mm off the middle (4 and
 * 4 on the pass before), the top pair 0.45 wide at its top (0.3): less two slabs under the V.
 */
export const RECTUS = [
  [0.005, -0.099, 0.002, 0.052, 0.45],
  [-0.101, -0.17, 0.002, 0.064],
  [-0.172, -0.265, 0.002, 0.066],
];
/** How far a block's middle stands out of the skin, in its radii (0.4 before 2026-12-10: proud
 * domes now); its bottom's radius as a share of its top's. */
export const RECTUS_LIFT = [0.55, 0.7];
/**
 * The rectus grown out of the skin, one sheet a column (pads() in abdomen.ts; 2026-12-12, the
 * user: the abs read as raw blocks, refine them; tubes of 5 to 9 sides over 4 steps, RECTUS_LIFT,
 * before): [the plateau's height in the column's half widths, how far its rim sinks under the
 * skin (m), how far each block's shoulder spills past its top and bottom (m: the tendinous
 * grooves' softness), the plateau's flatness and the fall's softness across (height
 * (1 - |u|^flat)^fall at u of the way to the rim), how much wider its outer side falls than its
 * inner].
 */
// (2026-12-12, the user: packed closer) Shoulders 5 mm (10 before): narrow, shallow seams; its
// seventh number, the inner fall's share of the half width (1 before): the columns meet steeply
// at the linea alba instead of across a wide valley.
// (2026-12-12, the user: tighter still) Shoulders 3 mm (5) for the 2 mm seams, flatness 2.5 (4):
// rounder tops, less plateau.
export const RECTUS_PAD = [1.4, 0.002, 0.003, 2.5, 1.6, 1.8, 0.5];
/** Its rows down each block, down each gap (and shoulder) and its columns across, by level of detail. */
export const RECTUS_RINGS = [
  [0, 8, 10, 12],
  [0, 3, 4, 4],
  [0, 8, 10, 12],
];
