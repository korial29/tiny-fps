// The runner's head and colours as numbers (head.ts carves the head and builds the palette):
// metres up from the floor and across, colours as RGB.

/** The suit's near black under its armour (the user, 2026-11-10: white, then a mid grey so the plates stand out; 2026-11-13: dark, on a picture of a trooper's armour) and its black (gloves, boots, belt): see palette(). */
export const SUIT = [0.075, 0.075, 0.085];
export const BLACK = [0.05, 0.05, 0.055];

/** Hair colours, one per runner (hairOf(), by his skin too): black, dark and mid brown, chestnut, red, dark and light blond, grey, and a shaved head, the skin's in its shadow. */
export const HAIRS = [
  [0.03, 0.03, 0.035],
  [0.09, 0.07, 0.06],
  [0.2, 0.12, 0.07],
  [0.36, 0.18, 0.08],
  [0.55, 0.16, 0.06],
  [0.58, 0.43, 0.2],
  [0.86, 0.72, 0.44],
  [0.6, 0.6, 0.58],
  [0.47, 0.33, 0.27],
];

/** Iris colours, one per runner (eyesOf()): dark and mid brown, hazel, grey-blue, pale blue. */
export const IRISES = [
  [0.12, 0.07, 0.04],
  [0.25, 0.14, 0.06],
  [0.3, 0.24, 0.1],
  [0.3, 0.38, 0.45],
  [0.38, 0.55, 0.75],
];

/** The neck's top and the crown of the head, metres up. */
export const NECK_Y = 1.555;
export const CROWN = 1.803;
/** The skull's section by height: [y, half width, front depth, back depth]. */
export const SKULL = [
  [1.555, 0.068, 0.085, 0.069],
  [1.575, 0.068, 0.088, 0.07],
  [1.59, 0.069, 0.092, 0.072],
  [1.605, 0.072, 0.092, 0.073],
  [1.625, 0.075, 0.093, 0.0765],
  [1.645, 0.078, 0.094, 0.0815],
  [1.665, 0.08, 0.094, 0.091],
  [1.69, 0.08, 0.093, 0.1025],
  [1.715, 0.079, 0.092, 0.1033],
  [1.74, 0.077, 0.089, 0.0979],
];
/**
 * The back of the skull above its fullest (the occiput, at the brow's height): one round curve up to
 * the crown, not the dome's, which stood straight up the back and turned at the top (the user,
 * 2026-11-14: too stiff behind). Below it SKULL bulges out over the nape.
 */
export const OCCIPUT = [1.7, 0.104];
/** The neck's section under the jaw (half width, front and back depth), the trunk's last ring's. */
export const NECK = [0.068, 0.066, 0.066];

/**
 * Where the neck takes the turn of the head (shape/neck.ts): from `foot` metres up, the trunk's last ring but one,
 * at `from` along its chain (2 the chest, 3 the neck, 4 the head), to `face` of the face's share at the jaw's line.
 * `out`: how far the jaw stands out over the neck, at its angle and, more, at the chin.
 * `back`: past this angle from the front the line is followed that much slower round to the nape, or the neck's skin
 * close behind the jaw's angle folded under it.
 */
export const THROAT = {
  ...{ foot: 1.532, from: 2.25, face: 0.94 },
  ...{ out: [0.008, 0.025], back: [1.3, 0.35] },
};

/** The crown of the man's head at rest, metres. */
export const TOP = 1.803;

/**
 * Where the hair starts, by the angle from the front (0 to pi): the forehead, the temples, a
 * sideburn that tapers to a rounded point in front of the ear, over the ear, the nape.
 */
export const HAIRLINE_M = [
  // The forehead a third of the face, from the hairline to the brow (the user, 2026-11-14).
  [0, 1.768],
  [0.5, 1.762],
  [0.8, 1.746],
  [1.05, 1.725],
  [1.22, 1.7],
  [1.36, 1.67],
  [1.48, 1.692],
  [1.6, 1.712],
  [1.95, 1.712],
  [2.3, 1.645],
  [Math.PI, 1.625],
];
/** The woman's: a higher, rounder forehead, no sideburn, clear of the ear, a higher nape. hair.ts lays her styles down to it. */
export const HAIRLINE_F = [
  [0, 1.766],
  [0.55, 1.76],
  [0.95, 1.738],
  [1.25, 1.719],
  [1.95, 1.719],
  [2.35, 1.664],
  [Math.PI, 1.65],
];
/** The middle of the groove between the nose and the upper lip, metres up. */
export const PHILTRUM = 1.641;
