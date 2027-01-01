// How an uprising's relays and its leader's gate look (uprising/relays.ts, docs/UPRISING.md).
import type { Vec3 } from '../mesh';

/** The mast's radius at its foot and its top, metres: seen over the roofs from the garrison, and within the map's solid one. */
export const MAST = { foot: 0.3, top: 0.16 } as const;
/** Half the side of the red light on the mast, metres: read from across the city. */
export const BULB = 0.5;
/** Its colour while the relay is up, in the map's glowing layer, over 1 for the bloom; and the light packed in the dark one. */
export const RED: Vec3 = [3.2, 0.16, 0.1];
export const DARK = 0.25;
/** A broken relay's height, a share of the box's. */
export const STUB = 0.45;
/** Seconds the gate takes to go down into the ground. */
export const SINK = 1.8;
/** Chips of a break, as a fort's weak spot (fort/weak/data.ts BURST). */
export const CHIPS = 26;
