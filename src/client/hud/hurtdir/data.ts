/** Tuned numbers of the damage arcs round the crosshair (hurtdir/). */

/** Arcs shown at once; a new direction past it takes the oldest one's place. */
export const ARCS = 4;
/** Seconds an arc takes to fade out after its last hit. */
export const FADE = 1;
/** Degrees: a hit this close to a showing arc refreshes it instead of adding another. */
export const MERGE = 20;
/** Degrees an arc spans round the crosshair. */
export const SPAN = 50;
/** The overlay's side, in vmin: the arcs scale with the viewport like the rest of the HUD (~216 px at 1080p). */
export const SIZE = 20;
/** The overlay's viewBox is -VIEW to VIEW on both axes; the arc's radius and stroke width are in those units (~81 px and ~7.5 px at 1080p). */
export const VIEW = 100;
export const RADIUS = 75;
export const STROKE = 7;
/** The arcs' red and the glow round them. */
export const COLOR = '#ff3a2a';
