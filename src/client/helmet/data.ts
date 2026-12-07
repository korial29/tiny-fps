// The helmet's kit pieces as numbers (kit/*.ts and scratches.ts build them): metres in the head's
// space unless said.

/** The ear plate: its bevel's depth and the scale of its face at the bevel and at the front; its cap a hair in and out. */
export const PLATE_BEVEL = 0.014;
export const PLATE_BEVEL_K = 0.97;
export const PLATE_FRONT_K = 0.7;
export const PLATE_CAP_IN = 0.001;
export const PLATE_CAP_OUT = 0.0005;
/** Its light strip: a hair out of its face, between these shares of its depth and within this share of its height. */
export const STRIP_OUT = 0.0012;
export const STRIP_FROM = 0.45;
export const STRIP_TO = 0.62;
export const STRIP_H = 0.55;
/** The guard's caps: this far over and under its ends. */
export const GUARD_CAP = 0.003;
/** The vents: a hair out of the guard's front, half this high; each [height, half span]: a short one over four. */
export const VENT_OUT = 0.0025;
export const VENT_H = 0.0032;
export const VENTS = [
  [0.028, 0.38],
  [-0.012, 0.72],
  [-0.03, 0.72],
  [-0.048, 0.72],
  [-0.066, 0.72],
];
/** The intake: lying when its normal is this far up; its frame's flare out of the shell, its lip's turn in, the dark inside's share, a hair out. */
export const LYING = 0.9;
export const FRAME_FLARE = 0.06;
export const FRAME_IN = 0.3;
export const FRAME_LIP = 0.012;
export const FRAME_KNOT = 0.45;
export const FRAME_CAP = 0.0001;
export const INSIDE = 0.72;
export const INSIDE_OUT = 0.0004;
/** Its slats: their share of the opening, their half width, how far out. */
export const SLAT_SPAN = 0.7;
export const SLAT_W = 0.0016;
export const SLAT_OUT = 0.0012;
/** The cheek band: its walls' lean out, their foot's spread and depth, the top's bevel, its ends' height. */
export const CHEEK_LEAN = 0.45;
export const CHEEK_FOOT = 1.2;
export const CHEEK_SINK = 0.002;
export const CHEEK_BEVEL = 0.3;
export const CHEEK_END = 0.5;
/** The visor's rows, as shares of its size. */
export const VISOR_ROWS = [0.35, 0.7];
/** The rim's foot, as a share of the brow's height past its width; its lip's width; its inner wall a hair under the visor's edge. */
export const RIM_FOOT = 0.6;
export const RIM_LIP = 0.004;
export const RIM_IN = -0.0005;
/** The shell hides what is this far behind the visor. */
export const BEHIND_VISOR = -0.02;
/**
 * The roof block: full to this share of its length, then sinking into the shell over the rest
 * (the user: fading into the mass at the back), its top this far over and under; its feet sunk
 * this far; its rings round (an exponent), its rings along; its middle and caps a little in.
 */
export const ROOF_FULL = 0.4;
export const ROOF_SINK = 0.6;
export const ROOF_OVER = 1.15;
export const ROOF_UNDER = 0.15;
export const ROOF_FEET = 0.01;
export const ROOF_ROUND = 6;
export const ROOF_RINGS = 24;
export const ROOF_MID = 0.005;
export const ROOF_FRONT = 0.002;
export const ROOF_BACK_DOWN = 0.006;
export const ROOF_BACK = 0.001;
/** The panel on its front: its bar's top and bottom in, its share of the width, a hair in front; its slats' half width and how far in front. */
export const PANEL_TOP = 0.003;
export const PANEL_BOTTOM = 0.004;
export const PANEL_W = 0.8;
export const PANEL_OUT = 0.0035;
export const PANEL_SLAT = 0.0012;
export const PANEL_SLAT_OUT = 0.0042;
/** How many scratches the close helmet has, and their colours: the shell's paint worn to its grey, or scuffed paler. */
export const SCRATCHES = 70;
export const WORN = [
  [0.46, 0.47, 0.5],
  [0.6, 0.61, 0.64],
  [0.97, 0.97, 0.98],
];
/**
 * Where they lie: from this far over the shell's rim up to this latitude (radians), kept off the
 * visor (behind BEHIND_VISOR, within this of its band); this long (and up to this much longer),
 * this wide (and this much more), bent this much; a hair over the shell.
 */
export const SCRATCH_FROM = 0.015;
export const SCRATCH_UP = 1.35;
export const SCRATCH_OFF_VISOR = 1.6;
export const SCRATCH_L = 0.01;
export const SCRATCH_L_MORE = 0.03;
export const SCRATCH_W = 0.0006;
export const SCRATCH_W_MORE = 0.0007;
export const SCRATCH_BEND = 0.8;
export const SCRATCH_LIFT = 0.0007;
/** The seed of their placing. */
export const SCRATCH_SEED = 0x5eed;
