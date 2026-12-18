export const BANDS = 22;
/**
 * Diamonds a metre of the quilting on the trunk of the ninja's armour, along each diagonal: 2.5 cm
 * each. Laid on the plate's rest place on its shell (vert.ts), not on the skin's under it: there,
 * at the trunk's split, thin triangles of the skin tilted every way, and the quilting, laid on the
 * plane each faced, jumped in dark blades across the chest (the user, 2026-12-06: a crack).
 */
export const QUILT = 40;
/** Folds a metre up the ninja's sash (the user, 2026-11-24: a big cloth belt with folds): 2.6 cm each, wavering round the waist. */
export const PLEATS = 38;
/**
 * The stitching along the sash's rolls (the user, 2026-12-06): a row each side of every fold, `at`
 * of a fold up from it, its half width (m), stitches a radian round the waist (some 195 round),
 * stitches a metre (it fades out where they shrink to a few pixels each: no shimmer) and how much
 * it darkens the cloth.
 */
export const SEAM = { at: 0.12, w: 0.0005, round: 31, per: 200, dark: 0.6 };
/** Threads a metre of the woven cloth (WEAVE): 1.6 mm each, coarse enough to show on a runner a few metres off. */
export const PITCH = 620;
/** Metres a height of 1 in a texture's alpha stands for. */
export const RELIEF = 0.06;
/** Landfall's floors' grating stands out this much more than RELIEF (the user, 2026-11-26: a bump map on it); no other map's GRATE changes. */
export const GRATE_RELIEF = 4;
/** Landfall's steel and plates, shiny (the user, 2026-11-26): their Blinn-Phong strength and exponent, sharper than SPEC's; they mirror the sky more too, in shade as in the sun. */
export const BRIGHT_METAL = [3, 200];
/** Landfall's floors' grating, lightly shiny (the user, 2026-11-26): a highlight between SPEC's and BRIGHT_METAL's, and a little of the sky on its bars, none in its gaps. */
export const BRIGHT_GRATE = [3, 180];
/** Landfall's dull steel (paint.ts DULL): a soft highlight and a quarter of the sky the shiny steel mirrors. */
export const DULL_METAL = [0.5, 60];
/**
 * The capital's champion in gold (Au, the user, 2026-12-18: gold to tell him apart): the metal's
 * colour, what of the lit picture's brightness it keeps (a floor, a gain), how much of the sky it
 * mirrors (head on, at grazing), and its sun glint's colour, sharpness and strength.
 */
export const GOLD = {
  rgb: [1, 0.72, 0.3],
  lift: 0.1,
  gain: 1.1,
  sky: [0.35, 0.9],
  glint: [1, 0.92, 0.66],
  sharp: 40,
  shine: 2,
};
