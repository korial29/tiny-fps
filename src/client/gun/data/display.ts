// The guns' counters' numbers (display.ts draws them): the digits, the LCD, the pips, the smoke.
import type { Vec3 } from '../../mesh';

/** The segments of the digits 0 to 9, a to g: top, top right, bottom right, bottom, bottom left, top left, middle. */
export const DIGITS = [
  'abcdef',
  'bc',
  'abdeg',
  'abcdg',
  'bcfg',
  'acdfg',
  'acdefg',
  'abc',
  'abcdefg',
  'abcdfg',
];
/** A digit: width, height, thickness of a segment, gap between the two digits. */
export const [DW, DH, DT, DGAP] = [0.019, 0.0205, 0.005, 0.004];
/**
 * The plasma pistol's counter on its screen (the user, 2026-12-15: after a reference picture), in
 * metres across and up from the screen's middle (plasma/body.ts SCREEN, 4.8 cm by 3.4 cm): the big
 * digits' right edge and foot, and their width, height, segment and gap; the small ones' (the
 * spare shots, right-aligned under them); how far each leans forward for its height.
 */
export const BIG_AT = [0.0032, -0.0024];
export const BIG = [0.0092, 0.0136, 0.0024, 0.0022];
export const SMALL_AT = [0.0204, -0.0142];
export const SMALL = [0.0058, 0.009, 0.0016, 0.0014];
export const SLANT = 0.08;
/** The header bar along the screen's top: its half length, its foot, its height, how far its ends bend down. */
export const HEADER = [0.0172, 0.0138, 0.0012, 0.0017];
/** The frame round the screen: how far in from its edge, its width, its corners' cut, its light. */
export const FRAME = [0.001, 0.0008, 0.0024, 0.55];
/** The charge gauge's cells on the plasma pistol's screen: across from and to, up from and to (low on the left). */
export const GAUGE = [-0.0208, -0.0032, -0.0142, -0.0126];
/**
 * The shots in the battery as two glowing seven-segment digits on a dark screen set in the back of
 * a small block on top of the body, in model space: cyan, red at 4 or fewer, thick segments that bloom only a
 * little, the screen framed in a line of their colour. The block is part of the readout, so only a gun that shows the ammo carries it. 99 at most.
 * While the gun charges, a gauge of CHARGE_MAX cells under the digits lights `level` of them, the
 * strength the shot would have; all orange at the full charge. Not `shown`: the block and the dark
 * screen only, the gun still booting.
 */
/** The shots left at which the gun's counter turns red, and its light lines with it (plasma/low.ts). */
export const LOW_SHOTS = 4;
/** The counter's red. */
export const LOW_RED = [1, 0.18, 0.12];
/**
 * The LCD on the rail gun: the middle of its screen, its half width and height, and the way it faces
 * (the user, 2026-11-08: square to the receiver's left flank, standing out of it like a camera's
 * screen opened out, facing back to the eye, a little up), with its right and up across that.
 */
export const LCD: Vec3 = [-0.054, 0.104, -0.012];
export const [LW, LH] = [0.019, 0.013];
/**
 * The counter's screen fills the housing's sloping back above the body (the user, 2026-11-09), but
 * for 1.3 mm of metal round it: its foot and top heights, its middle, its up, the way it faces; half
 * its height up the face, half its width at the foot and at the top (the face's, under its rounded top).
 */
export const [S0, S1] = [0.099, 0.1325];
/** The digits on it: width, height, thickness of a segment, gap between the two; well inside the ring (the user, 2026-11-09). */
export const [RW, RH, RT, RGAP] = [0.0075, 0.0155, 0.0022, 0.0025];
/** The grenade pips under the digits: their side, the step between two, their middle up the screen; orange when loaded, dim once spent. */
export const [PIP, PIP_GAP, PIP_AT] = [0.0034, 0.0062, -0.0128];
export const [PIP_ON, PIP_OFF] = [
  [1.3, 0.55, 0.08],
  [0.22, 0.09, 0.03],
];
/**
 * The smoke off the overheated rail gun (the user, 2026-11-09) at the time `t`, for the gun whose
 * grip is at `at`, turned by `ax` and `k` times its size: SMOKE puffs, each born small and thick on
 * the coils, rising 30 cm straight up and drifting aside as it swells and thins away over 1.4 s, one
 * after another.
 */
export const SMOKE = 12;
export const WORLD: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
