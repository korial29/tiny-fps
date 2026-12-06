// The ninja's projectiles in flight as numbers (flight.ts draws them, hooked.ts places the hook).

/** Turns a second: a shuriken's spin. */
export const SPIN = { shuriken: 4.5 };
/** How much larger than in hand a shuriken is drawn flying, and how far behind the ball an arrow's nock is (its head at the ball). */
export const [FLYING_SHURIKEN, ARROW_BACK] = [1.25, -0.81];
/** The chain's sag (of its length) going out, and coming back empty; under `SHORT` (m) none is drawn. */
export const SAG_OUT = 0.025;
export const SAG_BACK = 0.045;
export const SHORT = 0.05;
/** How far (m) the hooked body may be drawn from the hook's own place: the two are drawn at different times. */
export const APART = 5;
