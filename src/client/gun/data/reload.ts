// The reload's numbers (reload.ts plays it from them): where the battery seats, the hand's path and its timings.
import type { Vec3 } from '../../mesh';

/** Where the battery's foot sits seated, forward and up of the grip, and the way it goes up the grip (unit, forward and up). */
export const SEAT = [-0.0434, -0.0868];
export const UP_GRIP = [0.447, 0.894];
/** The rifle's cell: its foot under the body behind the grip, and the way it goes up into it. */
export const WELL = [-0.13, -0.075];
export const UP_WELL = [-0.1, 0.995];
/** The gun's boot `t` seconds after its button is pressed (PRESS): its light up by `lit`, its counter fading in from `from` to `up`, with the BOOT sound's whine, full at its beep (the user, 2026-11-09); the rifle's digits show at `digits`. */
export const GUN_ON = { lit: 0.95, from: 0.05, up: 0.45, digits: 1.05 };
/**
 * Seconds after a weapon comes to hand, or a swap puts its new battery in, that its button is
 * pressed, by the left index on a gun's left flank, by the right thumb on the katana's grip: it
 * powers on then, light and sound (the user, 2026-11-09). The rail gun's boot plays 1.4 times as
 * fast (combat.ts), so its press comes sooner.
 */
export const PRESS = 0.45;
/** The right thumb's middle joint in a weapon's model space, the hand round its grip. */
export const KNUCKLE: Vec3 = [-0.0148, 0.0463, -0.0198];
export const [TS, TC] = [Math.sin(0.55), Math.cos(0.55)];
/** When, in the swap of the gun or the rifle, the palm slaps the new battery home: it clicks then. */
export const TAP = 0.76;
/**
 * The swap's moments (the user, 2026-11-09: let the battery fall to the floor, take a new one out
 * of a pouch on the belt and put it in): the old battery or cell let go and thrown out (the rail
 * gun's capsule, off its socket); the left hand at the pouch, holding the new one, and with it
 * under the grip, where it goes in.
 */
export const [RELEASE, RAIL_RELEASE, AT_POUCH, TAKEN, BROUGHT] = [0.18, 0.28, 0.28, 0.34, 0.5];
/** The sixth of a turn of each of the three turns of the wrist that screw the capsule in. */
export const STROKE = Math.PI / 3;
/** The moments of a swap that sound, as shares of it: the battery let go and clicked home; the capsule jumping off and each turn of the screw. */
export const CUES = [
  [0.1, TAP],
  [0.28, 0.58, 0.68, 0.78],
];
