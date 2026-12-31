// Where the left hand has the ninja's crossbow (the user, 2026-12-31), whose right hand and shoulder
// are the laser rifle's (gun/kinds.ts kindOf() 3): in the space of a held gun, metres, from its grip.
// Plain values from the model's (data.ts FORE, CASE, CELLS), apart from it: the arms read them before
// the ninja's code is loaded.
import type { Vec3 } from '../../mesh';

/**
 * The middle of the block his palm lies under: under the wooden fore stock between the battery
 * (0.21 m ahead) and the cables (0.29), the stock's foot at y 0.029 where the rifle's handguard has its own.
 */
export const CROSSBOW_FORE: Vec3 = [0, 0.051, -0.25];
/** The battery's foot, seated, forward and up of the grip (as gun/data/reload.ts WELL). */
export const CROSSBOW_WELL = [0.148, -0.021];
