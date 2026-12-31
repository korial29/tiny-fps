// Where the left hand has the ninja's crossbow (the user, 2026-12-31), whose right hand and shoulder
// are the laser rifle's (gun/kinds.ts kindOf() 3): in the space of a held gun, metres, from its grip.
// Plain values from the model's (data.ts FORE, MAG_HOLD, MAG_ROCK), apart from it: the arms read them before
// the ninja's code is loaded.
import type { Vec3 } from '../../mesh';

/**
 * The middle of the block his palm lies under: under the wooden fore stock between the magazine's well
 * (0.16 m ahead) and the cables (0.29), the stock's foot at y 0.029 where the rifle's handguard has its own.
 */
export const CROSSBOW_FORE: Vec3 = [0, 0.051, -0.25];
/**
 * The magazine in its well: the point of its left flank his palm closes on, the way his fingers run
 * round its front edge and his thumb up its near side; the hinge its front edge hooks on, and how
 * far its foot swings ahead of it, radians.
 */
export const CROSSBOW_FLANK: Vec3 = [-0.015, -0.1002, -0.1533];
export const FLANK_FINGERS: Vec3 = [0, 0.4794, -0.8776];
export const FLANK_THUMB: Vec3 = [0, 0.8776, 0.4794];
export const CROSSBOW_HINGE: Vec3 = [0, 0.034, -0.155];
export const CROSSBOW_OPEN = 0.4;
