// The crawler stand-in's tuned numbers (standin.ts, grip.ts), until its own model.

/** Its chitin, a shade under the xenomorph's. */
export const BLACK = [0.22, 0.22, 0.24];
/** Metres: the body's length and radii, the head's radius, a leg's reach out and its knee's height. */
export const [BODY, BODY_R, HEAD_R, REACH, KNEE] = [0.34, 0.11, 0.07, 0.55, 0.22];
/** Metres along the ground a full step cycle takes, how far a foot swings each way, how high it lifts. */
export const [STRIDE, SWING, LIFT] = [0.45, 0.14, 0.1];

/**
 * The latch (grip.ts), the user, 2026-12-12: it wraps the whole front of the face and squeezes the
 * head all round with its legs, not a helmet on the skull. The head its belly and its legs lie on,
 * in the head joint's frame (the rig's, rest pose: x to his right, y up, -z ahead), metres: by
 * height [y, half width, depth ahead, depth behind], the man's skin measured (head and neck,
 * skin/pose.ts body()) 4 mm out for his hair and the nose and ears under the belly; an ellipse
 * round each row.
 */
export const PROFILE = [
  [-0.1, 0.062, 0.062, 0.062],
  [-0.07, 0.064, 0.074, 0.066],
  [-0.04, 0.07, 0.095, 0.072],
  [-0.02, 0.074, 0.105, 0.074],
  [0, 0.079, 0.1, 0.078],
  [0.02, 0.09, 0.102, 0.085],
  [0.04, 0.097, 0.108, 0.097],
  [0.06, 0.098, 0.106, 0.107],
  [0.08, 0.096, 0.102, 0.109],
  [0.1, 0.085, 0.102, 0.109],
  [0.12, 0.083, 0.092, 0.106],
  [0.14, 0.081, 0.084, 0.1],
  [0.16, 0.072, 0.073, 0.091],
  [0.18, 0.052, 0.046, 0.071],
  [0.196, 0, 0, 0],
];
/**
 * What some heads wear over the man's skin, PROFILE stretched to it about the head joint
 * [across, up, deep] and lifted, metres: the astronaut's helmet (helmets on, not the ninja's
 * hood), the Hunter's head and mask (his stature, 1.2, and his mask's breadth).
 */
export const HELMET_FIT = [1.4, 1.15, 1.45, 0.02];
export const HUNTER_FIT = [1.55, 1.75, 2.2, 0.18];
/** Where his eyes are in that frame: the victim's own camera (Head.own) and a head without a rig. */
export const FACE_EYE = [0, 0.08, -0.09];
/**
 * Its body on the face: half its span cheek to cheek, radians round from ahead; its middle's height
 * and half its height, brow to chin, metres; its back's dome, and how far its belly sinks into the
 * skin.
 */
export const [BELLY_W, BELLY_MID, BELLY_H, DOME, SINK] = [1, 0.045, 0.095, 0.03, 0.004];
/**
 * The ball its body is laid from (the kit's capsule), by level of detail and last in the victim's
 * own eyes, where it fills his view: [sides, rings an end].
 */
export const BELLY_DETAIL = [
  [10, 3],
  [16, 5],
  [28, 8],
  [44, 11],
];
/**
 * Its legs, four a side, each [from, to] as [round from ahead (radians), height]: the front pair
 * over the skull, the next over the temple above the ear, the third round the jaw under the ear to
 * the nape, the back pair under the jaw round the throat; the tips meet behind.
 */
export const LEGS = [
  [0.45, 0.115, 3.05, 0.175],
  [0.85, 0.08, 3.05, 0.115],
  [0.8, 0, 3.0, 0],
  [0.4, -0.035, 2.85, -0.075],
];
/**
 * A leg's joints along its way (shares of it: knee, ankle) and how high off the skin each stands
 * (hip, knee, ankle, tip; the tip a hair in, its claw holding), wrapped; open, at the slam, they
 * stand that much further out and reach that share of the way.
 */
export const [LEG_KNEE, LEG_ANKLE] = [0.38, 0.72];
export const LEG_LIFT = [0.012, 0.024, 0.014, -0.002];
export const [OPEN_LIFT, OPEN_REACH] = [0.1, 0.15];
/** A leg's thickness at the hip and at the tip, metres. */
export const [LEG_R, TIP_R] = [0.009, 0.005];
/**
 * The latch in seconds (its lock, GLORY_TICKS): the slam onto the face from GRIP_FROM metres
 * ahead, its legs open; then they close round the head in GRIP_CLOSE, the front pair first, the
 * next GRIP_LAG later each, overshooting by GRIP_OVER; then they squeeze GRIP_BEAT times a second,
 * GRIP_SQUEEZE of the way further round and down onto the skin, the body throbbing by GRIP_THROB of
 * its dome. A zombie's rider breathes RIDE_BEAT times a second, at RIDE_K of the squeeze.
 */
export const [GRIP_SLAM, GRIP_FROM, GRIP_CLOSE, GRIP_LAG, GRIP_OVER] = [0.16, 0.3, 0.3, 0.04, 1.8];
export const [GRIP_BEAT, GRIP_SQUEEZE, GRIP_THROB] = [1.4, 0.05, 0.18];
export const [RIDE_BEAT, RIDE_K] = [0.4, 0.6];
/**
 * In the victim's own eyes the crawler is the one on his face scaled about his eyes, OWN_K across
 * and OWN_KZ along his look, and pushed OWN_AHEAD metres ahead: its belly fills the middle of his
 * view and its legs, wider than his head, round the view's edges past the near plane (0.1 m)
 * instead of crossing it in view.
 */
export const [OWN_K, OWN_KZ, OWN_AHEAD] = [1.4, 0.5, 0.13];
/** There its legs stand this much further off his head (metres before OWN_K), out of the belly's way. */
export const OWN_SPREAD = 0.035;
