// The bunkers' laser machine guns as drawn (gunpost.ts, issues #961 and #963): how they glow, droop
// and fade. The model's own numbers are in gun/data.ts.

/** How bright the emitters glow cold, and how much more at full heat (GunHeat.heat / GUN_HEAT). */
export const GLOW_COLD = 0.6;
export const GLOW_HOT = 2.4;

/** The pitch an unmanned gun droops to, radians. */
export const DROOP = -0.12;

/** Beyond this from the eye a gun is not drawn, metres. */
export const FAR = 140;
