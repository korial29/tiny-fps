export const BANDS = 22;
/** Diamonds a metre of the quilting on the trunk of the ninja's armour, along each diagonal: 2.5 cm each. */
export const QUILT = 40;
/** Folds a metre up the ninja's sash (the user, 2026-11-24: a big cloth belt with folds): 2.6 cm each, wavering round the waist. */
export const PLEATS = 38;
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
