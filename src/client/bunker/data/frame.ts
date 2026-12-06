// The numbers of what the bunker lights and shows each frame (docs/BEACH.md), in the main bundle
// (station/ draws them): its lamps and its terminal's screen.
import type { Vec3 } from '../../mesh';

// --- lamps.ts ---

/** How many of the tubes light the eye's surroundings at once. */
export const NEAREST = 6;
/** A tube's light, cold white, and red while a strike counts down. */
export const CALM = [1.25, 1.25, 1.1];
export const ALARM = [2.2, 0.2, 0.12];
/** The red light's pulse: its least, how much more at its peak's half, and how fast, radians a second. */
export const PULSE_LOW = 0.55;
export const PULSE = 0.45;
export const PULSE_RATE = 6;
/** A tube's lamp: how far under the ceiling, and how far it lights. */
export const TUBE_DROP = 0.3;
export const TUBE_RANGE = 9;
/** The alarm's red beam sweeping round the computer room: its colour, its turn (radians a second), how far under the ceiling, its direction's reach out and down, its cone and range. */
export const BEAM: Vec3 = [3, 0.2, 0.1];
export const BEAM_TURN = 3;
export const BEAM_DROP = 0.4;
export const BEAM_OUT = 0.9;
export const BEAM_DOWN = 0.35;
export const BEAM_CONE = 0.7;
export const BEAM_RANGE = 16;

// --- screen.ts ---

/** The screen's grid of dots, across and down. */
export const [PX, PY] = [64, 56];
export const GREEN = [0.25, 1.5, 0.45];
export const BRIGHT = [0.7, 2.2, 0.9];
/** Metres from the screen past which nothing of it is drawn but its glass. */
export const FAR = 30;
