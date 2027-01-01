import { REGION } from '../skin/head';

/** Tints a world can use at once, white included (see palette). */
export const MAX_TINTS = 16;
/** Bytes the dynamic tail starts with; it grows when a frame needs more. */
export const TAIL = 1 << 19;
/**
 * The same in the Jarl's den: every frame of his fight fits. In his fist, his close body, the own arms
 * and the reds round them are 1.4 M floats, twice what the first frame made room for: the three
 * buffers grew in three frames running and the next waited 25 ms on the GPU (2026-12-25). In the Dictator's palace too, whose
 * waves are of five guards (2026-12-31). 12 MB, not 8: his four guards at arm's length with a ninja are 8.4 to 9.1 MB, and the three
 * buffers, his den copied in each, grew there: a frame of 55 to 83 ms (monkey, seed 7, 2027-01-01). Grown, each had 17 MB.
 */
export const BOSS_TAIL = 3 << 22;
/**
 * The same in the caves, whose level is 266 MB of each of the three buffers: the first fight grew them, 800 MB copied on
 * the GPU, and the match stood still 170 to 200 ms (monkey, seed 1, 2026-12-29).
 */
export const CAVES_TAIL = 1 << 24;
/**
 * The same on Landfall and its landing, whose level is 82 MB of each of the three buffers: a close fight (over 1 M floats) grew
 * them, copied on the GPU in three frames, and bufferSubData then waited 13 to 31 ms: a frame of 28 to 50 ms in 4
 * replays of 4 with the fine shadows, of 30 ms in 1 of 3 with the standard ones; 4 MB still grew in 3 of 4, 16 MB in
 * none of 4 (monkey, seed 1). The user agreed to the 47 MB of GPU memory more (2026-12-29).
 */
export const BEACH_TAIL = 1 << 24;
/** The same in the insurgent city, whose level is 200 MB of each of the three buffers: a deathmatch grew them three times over in its first minute (2027-01-01). */
export const REVOLT_TAIL = 1 << 24;
/** Pixels drawn at most (1080p): every one is lit per light and shadow map, so a 4K screen at a pixel ratio of 2 would pay for 8 million. */
export const MAX_PIXELS = 1920 * 1080;

/** Metres one texture covers. */
export const TILE = 2;
/** Shadow map side in texels. */
export const SHADOW = 1024;
/** Metres the sun's shadow window spans on a side: 9 cm a texel. */
export const SUN_AREA = 96;
/**
 * Metres the window's middle is ahead of the eye, along the look on the ground: what is behind the
 * camera needs little of it. It reaches 19 m behind the eye and 77 m ahead: a rover at 20 m/s seen
 * from a chase camera keeps its shadow, and those of the hills it drives at, for 4 s ahead.
 */
export const SUN_AHEAD = 29;
/** Half the depth range of the sun's window, metres: what stands this far from the eye along the sun's direction still casts. */
export const SUN_DEPTH = 100;
/** How far the fog colour is pulled toward the sky's horizon, 0 to 1: a fog unlike the horizon draws an edge against the sky. */
export const HAZE = 0.6;
/**
 * The height fog: besides the haze at the density of the world's fog, a layer of FOG_LAYER times that
 * density at the lowest roof, which grows by e every 1 / FOG_RISE metres down: 2 % more at the roofs,
 * about three times the haze on the street 94 m under them.
 */
export const FOG_LAYER = 0.02;
export const FOG_RISE = 0.05;
/** The bound on the fog's climb (FOG_RISE times the height between the eye and the point): a kilometre up or down, and exp() of it stays finite in float32. */
export const FOG_CLIMB = 50;
/** The far clip, metres: the moon's stars (moonscape.ts SKY) seen from the far end of its crater, the widest view of any map. */
export const FAR = 1200;
/** The bound on the distance the fog integrates over: nothing drawn is further, and a point extrapolated off a thin face can be kilometres off. */
export const FOG_FAR = 2 * FAR;
/** The vertical field of view at rest, degrees, and the tangent of its half. */
export const FOV_DEG = 70;
export const FOV = Math.tan((FOV_DEG * Math.PI) / 360);
/** Metres within which another player is drawn with the near level of detail (see DETAIL), and within which with the close one (see body()). */
export const [NEAR, CLOSE] = [10, 4];
/** Metres within which a rover is drawn with its near level of detail (rover.ts), and within which with the middle one. */
export const [ROVER_NEAR, ROVER_MID] = [22, 70];
/** A ship's, 14 m long: its cockpit and its struts within 45 m, its plain shape past 160 m. */
export const [SHIP_NEAR, SHIP_MID] = [45, 160];
/** Texels a row of the store's data texture (flesh.ts). */
export const TEXELS = 2048;

/**
 * A crowd's excitement when none is given (Renderer.setCrowd(), boss/crowd.ts): the calm baseline of
 * the palace's stands (the user, 2026-12-19: alive at rest, standing, jumping and waving at 1).
 */
export const CROWD_CALM = 0.15;

/** R of the frame's own vertices (see VERT): no turn, a scale of 1, at the origin. */
export const STILL = [0, 0, 0, 1, 0, 0, 0, 1];

/** The moon's radius, metres, and the climb over the edge of space in which the crater fades into its globe. */
export const MOON_R = 1_737_400;
export const ORBIT_FADE = 250;
/** The height from which the globe shows past the relief's edge, and the climb over which it comes in. */
export const GLOBE_FROM = 20;
export const GLOBE_IN = 60;

/**
 * The layer of the ninja's boots' uppers, in WEAVE's band (woven as it is): the shader adds their
 * details on the rest place (the user, 2026-11-17): a band wound round the ankle, a cord tied under
 * the lip of the shaft, and the split of the toe.
 */
export const BOOT_LAYER = -0.88;
/** The regions of a ninja's skin that are woven cloth: his suit, and his boots' uppers (the user, 2026-11-17: cloth, not leather). */
export const SUIT = [REGION.PANTS, REGION.UPPER, REGION.GLOVE, REGION.STRIPE, REGION.STRIPE_LOW];

/** Samples of the scene target: the canvas' own antialiasing no longer reaches it. */
export const SAMPLES = 4;

/** Under this `w` of the pixel mode's G-buffer (pixel/gbuffer.ts), nothing was drawn. */
export const NOTHING = 1.5;
