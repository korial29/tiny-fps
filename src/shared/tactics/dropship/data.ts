// The dropship's tuned numbers (lot 3, 2026-12-20): an original squat armoured transport for a
// squad, blocked out in Blender (~/dev/tiny-fps-refs/dropship/blockout.py) and approved by the user
// the same day, then redrawn as a heavy transport (2026-12-29); its look is in
// client/dropship/data.ts. Model space: x right, y up, the nose toward -z, the
// feet's soles on y = 0. Metres.

/**
 * The hull along its length, rear to nose, a heavy armoured transport (the user, 2026-12-29, ticket #1221; its
 * blockout in ~/dev/tiny-fps-refs/evac-ships/blockout.py): at each z, the right half of its section from the belly's
 * edge up to the roof's, x and y in turn. Its armour and all it carries are in client/dropship/data.ts.
 */
export const HULL: readonly (readonly number[])[] = [
  [4.5, 1.3, 1.0, 1.72, 1.3, 1.72, 2.45, 1.3, 3.25, 0.75, 3.4],
  [-2.5, 1.3, 1.0, 1.72, 1.3, 1.72, 2.45, 1.3, 3.25, 0.75, 3.4],
  [-3.4, 1.2, 0.95, 1.55, 1.3, 1.45, 2.4, 1.05, 3.3, 0.7, 3.45],
  [-4.9, 1.0, 1.0, 1.3, 1.35, 1.2, 1.95, 0.85, 2.5, 0.6, 2.55],
  [-6.0, 0.7, 1.15, 0.95, 1.4, 0.9, 1.75, 0.62, 2.0, 0.45, 2.02],
  [-6.4, 0.5, 1.3, 0.7, 1.45, 0.68, 1.68, 0.48, 1.85, 0.35, 1.86],
];

/** The pods' centres (x mirrored), ducts' outer and inner radii (the blockout's +20 %, the user,
 * 2026-12-20), height, their axis's y and its forward tilt (radians) when hovering. */
export const PODS: readonly [number, number][] = [
  [3.1, -3.85],
  [3.1, 4.0],
];
export const [POD_R, POD_IN, POD_H, POD_Y, POD_TILT] = [1.14, 0.86, 0.85, 2.75, 0.2];
/** The fans' blades a duct, and their turns a second at full thrust. */
export const [BLADES, SPIN] = [5, 9];

/** The rear ramp: width, length, thickness; its hinge's z and y. Its bay's height above the hinge. */
export const [RAMP_W, RAMP_L, RAMP_T, RAMP_Z, RAMP_Y, BAY_H] = [2.5, 2.5, 0.16, 4.6, 1.0, 2.0];
/**
 * The ground that must be level and dry under it (land.ts): x, and from z to z. They were its skids', which four legs
 * replaced (the user, 2026-12-29; client/dropship/legs.ts): the numbers stay, and so do the landing zones.
 */
export const [SKID_X, SKID_Z0, SKID_Z1] = [1.55, -4.3, 3.7];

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
