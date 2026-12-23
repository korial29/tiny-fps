// What the open tactics maps' drawings share in numbers (open/, the user, 2026-12-22). Metres.

// --- field.ts ---

/** The cells kept round the map in the field, and how many times its distances are softened: the outline the banks follow. */
export const FIELD = { pad: 40, soften: 5 };
/** The outline's points, one every so many metres. */
export const STEP = 1.4;

// --- pads.ts ---

/** A plane's pad: its radius, its rings, its lamps; a jeep's bay: half its width and length, its lines. */
export const PAD = { r: 7, sides: 40, rings: [6.3, 3.6], w: 0.28, lamps: 16 };
export const BAY = { w: 1.8, l: 3, t: 0.16 };
/** Their paint over the floor, a layer over the last. */
export const LIFT = 0.025;
