// The dropship's tuned numbers (lot 3, 2026-12-20): an original squat armoured transport for a
// squad, blocked out in Blender (~/dev/tiny-fps-refs/dropship/blockout.py) and approved by the user
// the same day, then built here on the kit. Model space: x right, y up, the nose toward -z, the
// skids' soles on y = 0. Metres.
import type { Vec3 } from '../../../src/client/mesh';

/**
 * The hull's hex section along its length, rear to nose: [z, bottom half-width, waist half-width,
 * top half-width, bottom y, waist y, top y]. The waist is its widest, the armour sloping in above
 * and below it; the last three close in on the blunt cockpit nose.
 */
export const HULL: readonly (readonly number[])[] = [
  [4.6, 1.45, 1.85, 1.35, 1.0, 1.95, 3.3],
  [-2.8, 1.45, 1.85, 1.35, 1.0, 1.95, 3.3],
  [-4.6, 1.3, 1.65, 1.0, 1.1, 1.95, 2.95],
  [-5.9, 0.95, 1.2, 0.6, 1.3, 1.9, 2.35],
  [-6.4, 0.8, 1.0, 0.45, 1.45, 1.9, 2.1],
];
/** The hull's chamfer at each corner of its section, and how far its ends' bevel rolls in. */
export const [HULL_BEVEL, HULL_END] = [0.16, 0.14];
/** The dorsal armour hump: from z0 to z1, half-width, its top over the hull's. */
export const SPINE = { z0: -1.6, z1: 3.8, w: 0.75, top: 3.85 };
/**
 * The armour plates over the hull's flat faces, with a gap between them for the panel lines:
 * the stations they span (z pairs), the gap, their thickness.
 */
export const PLATES_Z: readonly [number, number][] = [
  [4.45, 2.2],
  [2.05, -0.3],
  [-0.45, -2.75],
];
export const [PLATE_GAP, PLATE_T] = [0.07, 0.06];

/** The pods' centres (x mirrored), ducts' outer and inner radii (the blockout's +20 %, the user,
 * 2026-12-20), height, their axis's y and its forward tilt (radians) when hovering. */
export const PODS: readonly [number, number][] = [
  [3.1, -3.85],
  [3.1, 4.0],
];
export const [POD_R, POD_IN, POD_H, POD_Y, POD_TILT] = [1.14, 0.86, 0.85, 2.75, 0.2];
/** The stub wings: y, thickness, chord; and where each meets the hull (x, and z for the front and the rear pair). */
export const [WING_Y, WING_T, WING_C, WING_ROOT_X] = [2.55, 0.34, 1.0, 1.6];
export const WING_ROOT_Z = [-2.0, 2.4];
/** The fans' blades a duct, and their turns a second at full thrust. */
export const [BLADES, SPIN] = [5, 9];

/** The rear ramp: width, length, thickness; its hinge's z and y. Its bay's height above the hinge. */
export const [RAMP_W, RAMP_L, RAMP_T, RAMP_Z, RAMP_Y, BAY_H] = [2.5, 2.5, 0.16, 4.6, 1.0, 2.0];
/** The skids: x, tube radius, from z to z (the front end upturned); the struts' z. */
export const [SKID_X, SKID_R, SKID_Z0, SKID_Z1] = [1.55, 0.13, -4.3, 3.7];
export const STRUTS_Z = [-2.6, 2.6];

/** The cockpit's two slit windows: centre x, the station span (z) along the nose's slope. */
export const SLITS: readonly number[] = [-0.42, 0.42];

/** Position lights on top, in the team's colour: spine ends and each pod's outer lip. */
export const LIGHTS: readonly Vec3[] = [
  [0, 3.95, -1.35],
  [0, 3.95, 3.55],
];

/** Colours: the armour plates' steel, the hull under them, the dark of the bay, fans and glass, the skids. */
export const STEEL = [0.62, 0.63, 0.65];
export const HULL_RGB = [0.36, 0.365, 0.37];
export const DARK = [0.05, 0.05, 0.055];
export const GEAR = [0.1, 0.1, 0.105];
/** The team's paint: its colour scaled so it reads painted on armour, not lit. */
export const PAINT_K = 0.85;

/**
 * Levels of detail: the near model under FAR_AT metres from the eye, the far one past it (the
 * tactics view's 40 to 70 m zooms see it some 40 px long).
 */
export const FAR_AT = 45;

/**
 * The drop's flight (seconds from the landing, the drop's `due`, negative before): it comes in from
 * APPROACH metres away and HIGH up from IN on, hovers HOVER metres over the spot from SETTLE, sets
 * down at DOWN, lowers its ramp from RAMP_OPEN to the landing (the squad runs out at 0), raises it
 * from RAMP_SHUT, lifts off at LIFT and is gone at GONE.
 */
export const FLIGHT = {
  IN: -9,
  SETTLE: -3.6,
  DOWN: -1.6,
  RAMP_OPEN: -1.4,
  RAMP_SHUT: 2.6,
  LIFT: 3.8,
  GONE: 10,
  APPROACH: 70,
  HIGH: 38,
  HOVER: 5,
};
/**
 * How far from the landing spot the ship sets down (its ramp's foot short of the squad's spread,
 * land.ts), and how far its skids' floor may step (metres) for it to set down there.
 */
export const [BEHIND, LEVEL_TO] = [10, 0.25];
/**
 * On a map with a sea (Landfall's generated variants, lot 5, 2026-12-20, the main session: the
 * ship never sets down in the water nor at its edge): the metres its skids, its ramp's lip and its
 * squad's places stand over the water's surface at least (WorldDef.water).
 */
export const DRY_BY = 0.5;
/** How far past the ramp's lip the squad's first pair stands (land.ts). */
export const FOOT_OUT = 0.8;
