// The stomp, tick by tick (the user, 2026-12-27: after a glory kill of DOOM 2016): he bounds in and
// takes his foe by both arms; pulls him down to his right as his right boot sweeps both legs away to
// the left; the foe drops on his left side, hips, shoulder, head, his head by the killer's right
// foot. A beat: winded, he rolls on his back, props himself on an elbow and holds a hand up at the
// boot. The knee comes up high, and the boot comes down through his head and stays. Places are
// [across, ahead, up] from where the foe stood, metres (the killer stands at -0.85 ahead); angles
// degrees (types.ts).
/** Both hands on his arms. */
export const GRAB = 13;
/** The boot meets his left leg, and lets the two of them fly. */
export const [SWEEP, SWEPT] = [20, 24];
/** His hips, his shoulder and his head on the floor. */
export const [HIPS, SHOULDER, SKULL] = [37, 40, 43];
/** The boot leaves the floor, and hangs at its highest. */
export const [LIFT, HIGH] = [58, 78];
/** The sole on his face; the kill (tick 88) bursts it, and the sole is on the floor. */
export const [LAND, FLOOR] = [86, 90];
/** The boot comes off, back beside the other. */
export const [OFF, BACK] = [103, 116];
