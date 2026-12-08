// The slide's side-on body as numbers (slide.ts turns it): radians and metres.

/**
 * A baseball slide (the user, 2026-12-08: "with the legs on the side", after Mirror's Edge): the
 * pelvis turns this far toward the folded left leg, so that the right leg reaches ahead and a
 * little across, and rolls this far onto the left hip. The spine and the chest turn back the
 * shares of it given, so the shoulders still face the way he slides and looks.
 */
export const SLIDE_TURN = 0.6;
export const SLIDE_ROLL = 0.25;
export const SLIDE_BACK = [0.45, 0.45];
/**
 * The hips lead: the pelvis takes the spring's speed times this on top of its weight, so it turns
 * a little past the pose on the way in and settles back (seconds); the chest follows on the weight
 * alone.
 */
export const SLIDE_LEAD = 0.06;
