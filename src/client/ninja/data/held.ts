// The ninja's weapon in his hand as numbers (held.ts places it).
import type { Vec3 } from '../../mesh';

/**
 * How much larger the shuriken is in the own hand than in another's (the user, 2026-12-03): seen
 * from the eye at arm's length its true size read as a toy; the thrown ones keep theirs.
 */
export const OWN_SIZE = 1.4;
/** How much larger the bomb is in the hand of a runner seen from afar. */
export const FAR_SIZE = 1.35;
/** Under this share of the hand's way over the ground, the yumi faces the hand's up instead. */
export const LEVEL = 0.3;
/** The shuriken between the thumb and the fingers: off the hand's grip (right, up, forward, m). */
export const PINCHED_AT: Vec3 = [0, 0.03, 0.05];
