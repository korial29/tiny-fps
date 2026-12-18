// The own first-person grip eased in steps (grip-steps.ts): each new value of a curl, a point, a
// push or a cup is a hand built again (hand() in glove.ts, some 3 to 4 ms), and an ease made a new
// one every frame, both hands, for the whole of a weapon switch or a reload (2026-12-18).

/**
 * The steps over a value's unit (a fist's curl, a thumb's full push), as a runner's curls are
 * snapped to (notch() in soldier/hands.ts): the moving grip lands on these, the hands built once a
 * step and kept. 0 and 1 are steps, so a hand fully open, closed or pushed is the same hand.
 */
export const GRIP_STEPS = 8;
/**
 * Units a second under which a value is coming to rest: it is held where it was, exact, until it
 * moves a step from there or stops, when it takes its rest value to the bit, the hand as master
 * built it (a 0.9 curl, met slowly from below, was held on the step under it for a second).
 */
export const GRIP_STILL = 0.05;
