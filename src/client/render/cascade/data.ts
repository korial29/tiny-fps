// The sun's near shadow window (Renderer.shadows('fine'), 2026-12-28): a second map of the sun over a
// small square round the player, laid over the wide one (SUN_AREA), whose texel of 9 cm is as wide
// as an arm or a rail. The spots' and the wide window's maps stay as they are.
import { MAX_SHADOWS } from '../lights';

/** Metres it spans on a side: 2.3 cm a texel at SHADOW texels, four times as fine as the wide window's. */
export const NEAR_AREA = 24;
/** Metres its middle is ahead of the eye on the ground: sharp from about 2 m behind it to 18 m ahead. */
export const NEAR_AHEAD = 8;
/** Its layer of the shadow maps' array, after the sun's and the spots'. */
export const NEAR_LAYER = MAX_SHADOWS + 1;
/**
 * On a map with copies drawn by instance (Landfall's palms), the layer of their soft part, the crowns
 * (Instances.hard), on the wide window's texels: at 2.3 cm the fronds' triangles were hard saw teeth
 * on the sand, and their blur at 9 cm reads as leaves (the user, 2026-12-28). Trunks, ropes and runners stay sharp.
 */
export const SOFT_LAYER = NEAR_LAYER + 1;
/**
 * How far it is trusted, as shares of its half side: whole up to the first, blended into the wide
 * window's shadow to the second (over 2 m), so that no line shows on the ground.
 */
export const NEAR_FADE = [0.8, 0.97] as const;
/** Metres the point is moved off its face before it is looked up: two texels (the wide window's: 8 cm). At 3 cm
 * the frames of Tranquility's windows drew a ragged fringe under them. */
export const NEAR_OFF = 0.045;
/** The depth bias, a share of the window's depth (2 * SUN_DEPTH): 5 cm (the wide window's: 8 cm). At 1 cm the flag's square, laid 3 cm over the sand, drew stripes along its edge. */
export const NEAR_BIAS = 0.00025;

/** Metres inside NEAR_FADE's first edge where what a runner casts is looked up in the near window alone: the wide lookup's taps and offset. */
export const NEAR_CORE = 0.4;

/** What a pass draws for: the picture (false), a shadow map (true), or the near window's ('thin'), where what is too thin for the others' texels casts too. */
export type Cast = boolean | 'thin';
