// What the red in the Jarl's fist sees (view.ts), tuned numbers: his face near, the fist and the
// forearm under it, a little sway. Small and slow on purpose: a view that shakes makes one ill.

/** His eye from the fist's middle, metres: over it, and back from it, his head shoved up and off by the thumb. */
export const EYE = { up: 0.24, back: 0.33 } as const;
/** The most the view leaves the eye the simulation has, metres (under body/constants.ts AWAY, past which his own body is not drawn). */
export const MOST = 0.85;
/** The stiffness (1 / s) of the springs that take the eye there, and give it back. */
export const EASE = { in: 16, out: 11 } as const;
/** The Jarl's face over his feet, and how far under it the middle of the look is, for the fist to show, metres. */
export const FACE = { up: 2.3, under: 0.42 } as const;
/** How far he may turn his look from there, radians to a side and up or down; what is past it comes back at `ease` (1 / s), `most` radians a second at the most; and within, the hand draws it to the middle at `draw` (1 / s). */
export const LOOK = { yaw: 0.4, pitch: 0.24, ease: 8, most: 5, draw: 1.6 } as const;
/** The sway: metres to a side, up and down, ahead, and radians of roll, each on its own slow drift. */
export const SWAY = { side: 0.016, up: 0.012, ahead: 0.009, roll: 0.022 } as const;
/** Each squeeze's jolt: metres down, radians of roll. */
export const JOLT = { down: 0.018, roll: 0.014 } as const;
