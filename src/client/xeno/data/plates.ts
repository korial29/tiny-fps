// The xenomorph's plates of bone as numbers (plates.ts lays them, plate.ts shapes them), after a
// reference sculpt (the user, 2026-12-08: big bony shoulder plates rising to a point behind, a
// blade down the back of each forearm, bone hanging over the hips): metres in each joint's frame,
// the right side's (x out), unless said.
import type { Vec3 } from '../../mesh';

/**
 * A forearm's blade, on the forearm joint (the elbow at the origin, the wrist down y, its back +z):
 * a shell along the back of the forearm from the wrist to the elbow, wrapping round it, ending in a
 * spur up past the elbow.
 */
export const BLADE: Vec3[] = [
  [0, -0.235, 0.03],
  [0, -0.18, 0.046],
  [0, -0.1, 0.058],
  [0, -0.03, 0.064],
  [0, 0.03, 0.074],
  [0, 0.1, 0.11],
];
// Broad (2026-12-08, second pass: a fin a player sees from the side), in the ribs' lighter
// chitin (plates.ts); its inner edge sunk in the forearm.
export const BLADE_W = [0, 0.026, 0.036, 0.04, 0.022, 0];
export const BLADE_H = [0.003, 0.005, 0.006, 0.006, 0.0045, 0.002];
export const BLADE_CUP = 0.08;

/**
 * The plates down each thigh (onThigh()): [round from its front, radians, outward; from and to,
 * shares of its length; the widest half width; how far its point stands off the thigh]. One down
 * the front of its outside to a point over the knee, one down the back of its outside.
 */
// One narrow flap over the front of its outside, from the hip to a point at mid-thigh (the
// coordinator's seventh pass, 2026-12-08, after the reference: four plates round the thigh read as
// armour panels).
// None since the eighth pass (the user, 2026-12-08: the flap read as a fin on one sinewy limb;
// [[0.8, -0.04, 0.52, 0.015, 0.022]] before).
export const THIGH_PLATES: number[][] = [];
/**
 * The muscle's ridges along the thigh (thighPlates(), seventh pass 2026-12-08, after the
 * reference's lengthwise bands): [round the thigh from its front, radians, outward; from and to,
 * as shares of its length; the thickest radius, at its middle].
 */
// Broader, lower and tapering at both ends on the eighth pass (the user, 2026-12-08: thin ridges
// read as slats on a box), three round the thigh: the reference's sinewy muscle bands.
export const THIGH_BANDS = [
  [-0.4, 0.1, 0.8, 0.022],
  [0.85, 0.1, 0.78, 0.02],
  [2.4, 0.12, 0.8, 0.022],
];
/**
 * The sinews' cords along the thigh, near and close (thighPlates(), the user 2026-12-08, ninth
 * pass: raised cords as the reference's, not slats): as THIGH_BANDS, in the sinews' colour, a
 * third of each sunk in the skin.
 */
export const THIGH_CORDS = [
  [0.45, 0.15, 0.85, 0.0045],
  [-0.95, 0.2, 0.82, 0.004],
  [2.0, 0.12, 0.8, 0.0045],
  [2.9, 0.15, 0.84, 0.004],
];
export const THIGH_CORD_SINK = 0.3;
/** How deep they sink in the skin, against their radius: low swells, not pieces laid on it (0.45 before the eighth pass). */
export const THIGH_BAND_SINK = 0.84;
/** The plates' half thickness. */
export const THIGH_PLATE_H = 0.006;
/** How far their edges wrap round the thigh (third pass, 2026-12-08: round legs, not slabs; 0.15 before). */
export const THIGH_PLATE_CUP = 0.5;

/**
 * The plate hanging over the front of the pelvis, on the pelvis joint: its middle line from the
 * girdle down to a point over the crotch, its half widths and thickness along it. Seated in the
 * lower belly's hollow (2026-12-12, the user: keep it, it draws the lower belly; TRUNK_PELVIS):
 * moved back with the skin ([0, 0.035, -0.094], [0, 0.015, -0.1], [0, -0.04, -0.104], [0, -0.1,
 * -0.1], [0, -0.16, -0.086] before).
 */
export const LOIN: Vec3[] = [
  [0, 0.035, -0.093],
  [0, 0.015, -0.094],
  [0, -0.025, -0.085],
  [0, -0.065, -0.074],
  [0, -0.085, -0.069],
  [0, -0.095, -0.066],
];
/**
 * Wider at the top, a broad shield filling the lower belly between the thighs' tops, and a
 * rounded point a third higher (2026-12-12, the user: « élargir le bloc du pelvis en haut… et
 * raccourcir ce bloc, il est pointu et dépasse trop »; 5 cm half wide, down to y -0.16, before).
 */
export const LOIN_W = [0, 0.075, 0.066, 0.045, 0.022, 0];
/** Its thickness, thinner at its lower end so it no longer juts out (0.006-0.007 there before). */
export const LOIN_H = [0.003, 0.006, 0.006, 0.0045, 0.0035, 0.003];
