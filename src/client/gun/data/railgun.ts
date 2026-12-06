// The rail gun's numbers (railgun.ts builds it from them): its marks, its long axis, its cells
// and insulators, and the measures of its details. Plain scalars, which the minifier puts back in
// place (docs/REFACTOR.md); the tubes' station tables stay with the builder.
import type { Vec3 } from '../../mesh';

/** The rail gun's muzzle, between its electrodes' tips: on the gun's long axis (REAR to MUZZLE), 36 cm further out. */
export const RAIL_MUZZLE: Vec3 = [0, 0.048, -0.575];
/** The electrodes' tips stand this far above and below the muzzle. */
export const SPREAD = 0.05;
/** The middle of the rail gun's front grip, under the barrel, where the left hand holds it. */
export const FOREGRIP: Vec3 = [0, 0.012, -0.19];
/** The long axis in the side view: its height at the grip, and how much it falls per metre forward. */
export const AXIS_Y = 0.0906;
export const AXIS_FALL = 0.0741;
/** Sides round the big tubes and the small ones, far and near. */
export const SIDES_FAR = 6;
export const SMALL_FAR = 4;
export const SIDES_NEAR = 10;
export const SMALL_NEAR = 6;
/** A red cable's radius, and its sides round far and near. */
export const WIRE_R = 0.0028;
export const WIRE_FAR = 3;
export const WIRE_NEAR = 5;

/**
 * The feet of the rail gun's three cells (the user, 2026-11-08): the one in use standing on the
 * receiver's top, the capsule a swap replaces, and two smaller ones lying along its flanks low,
 * between the hands and under the counter, pointing forward. Each forward, up and across, how far it leans back and aside
 * (radians), and its size.
 */
export const SLOTS = [
  [0.1, 0.121, 0, 0, 0, 1],
  [0.03, 0.072, -0.046, -Math.PI / 2, 0, 0.7],
  [0.03, 0.072, 0.046, -Math.PI / 2, 0, 0.7],
];
/** The two insulators on the barrel, forward and the height of their foot. */
export const POSTS = [
  [0.2, 0.091],
  [0.255, 0.087],
];
/** Each insulator's sides round, far and near, and the steps of heat it is built for. */
export const POST_FAR = 5;
export const POST_NEAR = 8;
export const HEAT_STEPS = 4;

/**
 * The rail gun's small details (the user, 2026-11-09: lines and screw heads on its tube), near
 * only: how far out of the receiver they lie; the grooves round it, their half width and the lip's
 * far edge from the middle; the size of the seams' screws and of the panel's.
 */
export const RAIL_LIFT = 0.0003;
export const RING_HALF = 0.0011;
export const RING_LIP = 0.0019;
export const SEAM_SCREW = 1.4;
export const PANEL_SCREW = 1.2;
