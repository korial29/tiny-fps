// The laser rifle's numbers (rifle.ts builds it from them): its housing, its body, its handguard and
// grenade launcher, its grip and its details. Plain scalars, which the minifier puts back in place
// (docs/REFACTOR.md); the tables it already had keep their names.
import type { Vec3 } from '../../mesh';
import type { Station } from '../loft';

/**
 * The rifle's housing (the user, 2026-11-08): a block of one trapezoid section, wide at its foot in
 * the body, a little narrower at its top, the top corners rounded a little: forward, the height of
 * its top, half its width at the foot and at the top. Its foot is HOUSING_FOOT high, and its back
 * a flat face sloping up and forward from the foot by HOUSING_SLOPE (forward per up), which
 * carries the counter.
 */
export const HOUSING: number[][] = [
  [-0.07, 0.135, 0.022, 0.016],
  [0.05, 0.134, 0.022, 0.016],
  [0.2, 0.128, 0.021, 0.015],
  [0.33, 0.118, 0.019, 0.013],
  [0.42, 0.108, 0.016, 0.011],
  [0.47, 0.1, 0.013, 0.008],
  [0.495, 0.093, 0.009, 0.005],
];
export const HOUSING_FOOT = 0.085;
export const HOUSING_BACK = -0.115;
export const HOUSING_SLOPE = 0.8;
/** The radius of the housing's rounded top corners, and the steps round each, far and near. */
export const HOUSING_ROUND = 0.003;
export const HOUSING_TURNS_FAR = 1;
export const HOUSING_TURNS_NEAR = 4;

/** The rifle's body from the butt to the end, as tube stations: forward, the middle's height, half its width and half its height. */
export const PROFILE: Station[] = [
  [-0.336, 0.036, 0.024, 0.048],
  [-0.326, 0.035, 0.031, 0.058],
  [-0.2, 0.04, 0.033, 0.058],
  [0, 0.048, 0.033, 0.05],
  [0.2, 0.056, 0.03, 0.04],
  [0.32, 0.063, 0.027, 0.032],
  [0.39, 0.071, 0.024, 0.024],
  [0.44, 0.077, 0.021, 0.018],
  [0.48, 0.079, 0.02, 0.016],
  [0.497, 0.079, 0.017, 0.013],
];
/** The points that close the body at the butt and at the end (forward). */
export const BUTT_TIP = -0.34;
export const END_TIP = 0.502;
/** Sides round the body's tubes and round the small ones (the lens, the breech cap, the grip), far and near. */
export const SIDES_FAR = 6;
export const SIDES_NEAR = 12;
export const SMALL_FAR = 4;
export const SMALL_NEAR = 6;

/** The laser rifle's muzzle, the lens at the end of its shroud, and the middle of its handguard, the block under its body that the left hand carries. */
export const RIFLE_MUZZLE: Vec3 = [0, 0.079, -0.512];
export const RIFLE_GRIP: Vec3 = [0, -0.008, -0.14];
/** The handguard's half width and half height, and how much it rises forward, as the body's underside does. */
export const GUARD: [number, number] = [0.03, 0.022];
export const RIFLE_RISE = 0.096;
/** The mouth of the grenade launcher, out of the front of the handguard: in the gun's space like RIFLE_MUZZLE. */
export const NADE_MUZZLE: Vec3 = [0, RIFLE_GRIP[1] + RIFLE_RISE * 0.118, RIFLE_GRIP[2] - 0.118];
/**
 * How the left hand carries the handguard (the user, 2026-11-10: the fist closed beside it): where
 * the block's middle is from the wrist, along the fingers and toward the palm (FIST's, in body.ts),
 * so that the block lies in the palm and the fingers stand up its right side; the fingers
 * square across it, as [sin, cos] of their lean; and how closed they are, a cup, not a fist.
 */
export const RIFLE_HOLD = [0.065, 0.042];
export const RIFLE_TILT = [0, 1];
export const RIFLE_CURL = 0.45;
/** The red of the laser, which blooms. */
export const LASER = [2.6, 0.55, 0.22];

/**
 * The handguard (the user, 2026-11-10: a solid block to grip the rifle by): a block of the
 * body's olive as wide as the body, 4 cm deep under it along its underside, its edges rounded,
 * the left hand under it; its middle is RIFLE_GRIP. Its half length, its edges' radius, and how
 * far its ends' caps and its flat sides reach from its ends.
 */
export const GUARD_HALF = 0.08;
export const GUARD_ROUND = 0.003;
export const GUARD_CAP = 0.002;
export const GUARD_FLAT = 0.006;
/** A strip of red light along each side, on the body's middle line: half width and height, how far out of the body, sides round. */
export const STRIP_A = 0.002;
export const STRIP_B = 0.003;
export const STRIP_OUT = 0.0012;
export const STRIP_SIDES = 3;

/**
 * The rifle's small details (the user, 2026-11-09: grooves along it, screw heads, a little
 * electronics), on the near model only: how far they stand out of the housing's side and of the
 * body's; the tilt up of the housing's side normal; the exponents of the body's rounded section.
 */
export const DETAIL_LIFT = 0.0003;
export const FLANK_LIFT = 0.0004;
export const SIDE_TILT = 0.12;
export const FLANK_POW = 2.5;
export const FLANK_ROOT = 0.4;
/** A rectangle laid on a curved surface goes in pieces at most this long. */
export const RECT_PIECE = 0.02;
/** A cross-head screw: its round sides; its head's rim and face (radius, lift); the cross's half length, half width and lift. */
export const SCREW_SIDES = 10;
export const SCREW_RIM = 0.0034;
export const SCREW_RIM_LIFT = 0.0003;
export const SCREW_FACE = 0.0026;
export const SCREW_FACE_LIFT = 0.0006;
export const CROSS_HALF = 0.0019;
export const CROSS_WIDE = 0.0003;
export const CROSS_LIFT = 0.0008;
/** The two grooves on top of the housing: across, along from and to, the slot's half width and the lip's far edge. */
export const TOP_GROOVE = 0.008;
export const TOP_FROM = -0.05;
export const TOP_TO = 0.4;
export const TOP_SLOT = 0.0006;
export const TOP_LIP = 0.0011;
/** The groove along each side of the housing: along from and to; down from the top to the slot, the lip and its end. */
export const SIDE_FROM = 0.02;
export const SIDE_TO = 0.36;
export const SIDE_SLOT = 0.0085;
export const SIDE_LIP = 0.0097;
export const SIDE_LIP_END = 0.0103;
/** The screws on the housing: on top (across, up, back), and on each side, along and down from its top. */
export const TOP_SCREW_Y = 0.1353;
export const TOP_SCREW_Z = 0.045;
export const SIDE_SCREW_A = 0.03;
export const SIDE_SCREW_B = 0.3;
export const SIDE_SCREW_DROP = 0.017;
/** The LED panel at the back of the housing's side: along and up; the LEDs' first, spacing, half size, height range and lift. */
export const PANEL_FROM = -0.06;
export const PANEL_TO = -0.025;
export const PANEL_LOW = 0.112;
export const PANEL_HIGH = 0.124;
export const LED_FIRST = -0.053;
export const LED_STEP = 0.011;
export const LED_HALF = 0.0018;
export const LED_LOW = 0.1162;
export const LED_HIGH = 0.1198;
export const LED_LIFT = 0.0006;
/** Screws on the body, under the red strip: along, and down from its middle line. */
export const BODY_SCREW_A = -0.27;
export const BODY_SCREW_B = 0.08;
export const BODY_SCREW_DROP = -0.022;
/** The vent on the butt: its slots, the first's place, spacing, length and height range. */
export const VENTS = 5;
export const VENT_FIRST = -0.29;
export const VENT_STEP = 0.012;
export const VENT_LONG = 0.005;
export const VENT_LOW = 0.012;
export const VENT_HIGH = 0.03;
