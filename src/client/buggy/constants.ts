// Landfall's buggy: its colours and the body's sizes, shared by its pieces (body.ts, hull.ts,
// cabin.ts, front.ts).
import { TWILL } from '../mesh';

export const STEEL = [0.24, 0.25, 0.28];
export const ENGINE = [0.32, 0.32, 0.34];
export const DARK = [0.06, 0.06, 0.065];
/** The armour's black: the lower hull, the frames, the bars. */
export const IRON = [0.11, 0.105, 0.1];
export const SEAT = [0.13, 0.12, 0.12];
export const LAMP = [1, 0.95, 0.8];
export const TAIL = [1, 0.1, 0.06];
export const DIALS = [1, 0.62, 0.2];
export const WHITE = [1, 1, 1];
/**
 * The cabin's sides take the team's colour darkened almost to black (white would be the team's
 * own); the bonnet, the doors and the scoop are painted in it, a little darker than the flag (the
 * user, 2026-11-28: an armoured buggy, team-coloured elements).
 */
export const PLATE = [0.07, 0.055, 0.05];
export const PAINT = [0.55, 0.55, 0.55];
/**
 * Bare brushed steel (the user, 2026-11-28): the shoulders, the nose's top and the humps,
 * matte, their streaks cut in the panels (streaks() in hull.ts); the shader's TWILL mirrors the sun
 * off a long flat panel, white one way and black the other. The round bumper takes TWILL's sheen.
 */
export const BRUSHED = [0.34, 0.34, 0.35];
export const BUMPER = [0.3, 0.3, 0.31, TWILL];

/** The beltline: the top of the hull's sides along the cabin, where its sides start. */
export const BELT = 0.34;
/** The cabin's half width at the beltline, where its hoops stand. */
export const BELT_W = 0.76;
/** Where the windscreen's foot meets the bonnet, and where the engine deck starts behind, ahead. */
export const SCREEN_A = 1.1;
export const BACK_A = -1.3;
