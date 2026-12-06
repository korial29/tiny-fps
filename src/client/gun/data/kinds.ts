// How each kind of gun is held: the long guns' grips' numbers (kinds.ts).
/**
 * The tilt of a long gun's grip in the hand, as TILT: the rail gun's and the rifle's are held at
 * the shoulder, the forearm rising to the grip from an elbow under it. With the pistol's tilt the
 * knuckles pointed 23 degrees under the barrel and the wrist was bent 70 degrees and more on the
 * grip (the user, 2026-11-25: a natural, anatomically correct hold). Here they point LONG_RAKE
 * radians over the barrel, toward the forearm's line, on a grip that stands nearly upright.
 */
export const LONG_RAKE = 0.1;
export const LONG_TILT = [-Math.sin(LONG_RAKE), Math.cos(LONG_RAKE)];
/**
 * Where a fist holds a grip, from the wrist: metres along the fingers and toward the palm (FIST in
 * body.ts), and how closed it is. A long gun's is held further into an opener hand: its grip, 2.6
 * cm across, lies on the palm inside the fingers, which go round its front and close on its far
 * side. In the fist of 0.9 that holds the pistol they went through it (the user, 2026-11-25).
 */
export const HOLD = [0.078, 0.022];
export const LONG_HOLD = [0.066, 0.029];
export const LONG_CURL = 0.72;
