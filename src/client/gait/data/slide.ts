// The slide's side-on body as numbers (slide.ts turns it): radians and metres.

/**
 * A baseball slide (the user, 2026-12-08: "with the legs on the side", after Mirror's Edge): the
 * pelvis turns this far toward the folded right leg (negative: to the right), so that the left
 * leg reaches ahead and a little across, and rolls this far onto the right hip. The lead was the
 * right leg; Mirror's Edge's frames show the lead thigh in the lower left and the other knee to
 * its right (the user, 2026-12-08). The spine and the chest turn back the
 * shares of it given, so the shoulders still face the way he slides and looks.
 */
export const SLIDE_TURN = -0.6;
export const SLIDE_ROLL = -0.25;
export const SLIDE_BACK = [0.45, 0.45];
/**
 * The hips lead: the pelvis takes the spring's speed times this on top of its weight, so it turns
 * a little past the pose on the way in and settles back (seconds); the chest follows on the weight
 * alone.
 */
export const SLIDE_LEAD = 0.06;
/**
 * The rounded back of a slide (the user, 2026-12-08: the back was hyper-arched): the pelvis tips
 * back this much further, and the spine and the chest each bend forward this much on it, so the
 * trunk keeps about its lean but in a C curve, the shoulders forward, not an arch.
 */
export const SLIDE_CURL = [0.4, 0.3, 0.3];
/**
 * The folded right foot's turn on its shin, radians about its x (negative: pointed, the toes
 * back): it lies on its side along the shin, not flat on the floor across it, which wrung the
 * ankle 48 degrees outward (2026-12-08).
 */
export const SLIDE_FOOT = -0.4;
