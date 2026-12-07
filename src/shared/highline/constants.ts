// Highline's shared numbers (map.ts): the street level under the roofs, the line it is flipped
// across and the tints its brushes wear. No DOM, no Node API.

type Vec3 = [number, number, number];

/** The bottom of every building: far below the kill floor, so nothing shows beneath a roof. */
export const BASE = -30;

/** The map is 240 m long: a point at z has its twin at ZED - z. */
export const ZED = 240;

/** Team colours as brush tints: the flip swaps one for the other, so a red accent has a blue twin. */
export const RED: Vec3 = [1, 0.22, 0.26];
export const BLUE: Vec3 = [0.2, 0.46, 1];
/** The two team tints, red then blue. */
export const TEAM_TINT = [RED, BLUE];
export const ORANGE: Vec3 = [1, 0.42, 0.08];
export const TEAL: Vec3 = [0.12, 0.7, 0.62];

/** The highest step of a column of stairs (brushes.ts stairs()), metres. */
export const RISE = 0.46;
