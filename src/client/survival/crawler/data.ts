// The crawler's tuned numbers (model.ts on the ground, grip.ts on a face). The user, 2026-12-12:
// Husk picked, of three proposals (a pale segmented body under ribbed plates, eight hooked
// three-joint legs and a tail; a palm; a tick): its blockout made the model.

/** Its colours: pale flesh, the darker plates of its ribbed back, the sinew at its joints and lips. */
export const [FLESH, PLATE, SINEW] = [
  [0.64, 0.49, 0.41],
  [0.34, 0.24, 0.19],
  [0.27, 0.15, 0.13],
];
/** Its belly, wet: FLESH a shade pinker, in the glossy layer (mesh.ts MOTTLED). */
export const BELLY = [0.66, 0.42, 0.37];
/**
 * On the ground, metres in its own frame (x to its right, y up, z ahead): its body's height over
 * its feet, and its segments head to tail, each [z, half width, half height, half length]; each
 * under a plate PLATE_K of its size, PLATE_UP of its height up, its back rim raised by PLATE_TILT
 * radians over the next one, as shingles.
 */
export const HUSK_H = 0.15;
/**
 * How much larger it is drawn on the ground and in a leap than these numbers (the user, 2026-12-12:
 * too small in a match): 0.45 m tall, its feet 1 m apart. On a head (grip.ts) it keeps the head's
 * size; it shrinks to it over the first LAND_S seconds of the latch.
 */
export const [HUSK_K, LAND_S] = [1.5, 0.3];
export const SEGMENTS = [
  [0.14, 0.055, 0.038, 0.048],
  [0.08, 0.071, 0.047, 0.045],
  [0.02, 0.08, 0.052, 0.045],
  [-0.04, 0.074, 0.048, 0.043],
  [-0.095, 0.058, 0.041, 0.039],
];
export const [PLATE_K, PLATE_UP, PLATE_TILT] = [[1.06, 0.6, 0.86], 0.52, -0.3];
/** Its belly under the segments [down, half width, half height, half length], and its lip ahead [z, half sizes]. */
export const BELLY_EGG = [-0.018, 0.055, 0.026, 0.12];
export const LIP = [0.185, 0.022, 0.012, 0.02];
/**
 * Its tail from the last segment: where it starts (z), its length, how far it curls up at the tip
 * (on the ground, in a leap), its sway each way with the step, its radius root to tip; TAIL_N
 * pieces, a rib at each joint.
 */
export const [TAIL_Z, TAIL_LEN, TAIL_CURL, TAIL_FLY, TAIL_SWAY] = [-0.12, 0.28, 0.125, 0.02, 0.05];
export const [TAIL_R, TAIL_TIP, TAIL_N] = [0.032, 0.008, 6];
/**
 * Its legs, a pair to each of the four front segments: each hip [across, up, z] of the right one
 * (the left mirrored) and its foot's way out, degrees from ahead; the foot LEG_OUT metres out.
 */
export const HIPS = [
  [0.056, -0.005, 0.1, 35],
  [0.068, -0.005, 0.04, 75],
  [0.068, -0.005, -0.02, 110],
  [0.058, -0.005, -0.075, 145],
];
export const LEG_OUT = 0.275;
/**
 * A leg's joints hip to claw, each [share of the way to the foot, height over that line, out past
 * it]: the coxa, the knee high, the ankle out over the foot, then the claw (from HOOK on, dark),
 * bowed down and in under it.
 */
export const JOINTS = [
  [0, 0, 0],
  [0.12, 0.05, 0],
  [0.5, 0.215, 0],
  [0.95, 0.1, 0.04],
  [1, 0.04, 0.04],
  [1, 0, 0],
];
export const HOOK = 3;
/** The joints kept far off (lod 0): neither the coxa nor the claw's bow shows there. */
export const FAR_JOINTS = [0, 2, 3, 5];
/**
 * A leg's radius at each joint, metres, its flesh SWELL thicker between two (muscle, not a pipe);
 * far off (lod 0) FAR_K thicker, not to shimmer to nothing.
 */
export const LEG_R = [0.013, 0.016, 0.0125, 0.0085, 0.006, 0.0015];
export const [SWELL, FAR_K] = [1.15, 1.3];
/**
 * Its run (it goes 1.5 times a man's pace), metres as drawn: how far a foot swings each way, the
 * share of the step cycle it bears, and how high it lifts in the rest. A cycle takes STRIDE along
 * the ground, the swing there over that share, so a foot stays put while it bears.
 */
export const [SWING, BEAR, LIFT] = [0.2, 0.4, 0.1];
export const STRIDE = (2 * SWING) / BEAR;
/** The metres over which it gets into its run, and the seconds its feet take to come to rest. */
export const [RUN_IN, REST_S] = [0.15, 0.18];
/** Its body's bob with the step, metres before HUSK_K. */
export const BOB = 0.008;
/**
 * In a leap, the front pairs' feet ahead [out share, up, ahead share of LEG_OUT], the back ones
 * trailing [out share, down share of HUSK_H, behind share]; the knees LEAP_KNEE as high, the legs
 * stretched out.
 */
export const LEAP_FRONT = [0.55, 0.2, 1.7];
export const LEAP_BACK = [0.7, 0.5, 0.9];
export const LEAP_KNEE = 0.35;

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
 * hood). The Hunter's head is of another shape, its mask tall and its skull sloping back: it has
 * rows of its own.
 */
export interface Fit {
  stretch: readonly [number, number, number];
  up: number;
  /** A row for each of PROFILE's: [height, half width, depth ahead, depth behind, its middle's z]. */
  rows: readonly (readonly number[])[];
  /** The crawler's own thickness on it: its domes, its lifts and its legs. */
  size: number;
}
export const BARE_FIT: Fit = { stretch: [1, 1, 1], up: 0, rows: PROFILE, size: 1 };
export const HELMET_FIT: Fit = { stretch: [1.4, 1.15, 1.45], up: 0.02, rows: PROFILE, size: 1 };
/** Measured on his head's pieces (hunter/model/), the mask's front and the skull over his dreads. */
export const HUNTER_FIT: Fit = {
  stretch: [1, 1, 1],
  up: 0,
  size: 1.5,
  rows: [
    [0, 0.09, 0.09, 0.09, 0],
    [0.04, 0.105, 0.21, 0.1, 0],
    [0.09, 0.13, 0.222, 0.11, 0],
    [0.125, 0.145, 0.223, 0.13, 0],
    [0.16, 0.15, 0.22, 0.15, 0],
    [0.195, 0.152, 0.195, 0.16, 0],
    [0.23, 0.153, 0.19, 0.17, 0],
    [0.26, 0.153, 0.178, 0.18, 0],
    [0.29, 0.152, 0.162, 0.19, 0],
    [0.32, 0.152, 0.15, 0.18, 0.03],
    [0.35, 0.15, 0.145, 0.17, 0.06],
    [0.38, 0.147, 0.125, 0.155, 0.09],
    [0.41, 0.135, 0.115, 0.145, 0.105],
    [0.44, 0.09, 0.09, 0.1, 0.11],
    [0.465, 0, 0, 0, 0.11],
  ],
};
/** Where his eyes are in that frame: the victim's own camera (Head.own) and a head without a rig. */
export const FACE_EYE = [0, 0.08, -0.09];
/**
 * Its body on the face, brow to chin: its segments laid over the skin as bands (the kit's ball,
 * its belly on the skin, SINK into it), each [height of its middle, half its height, half its span
 * round from ahead (radians), its back's dome]: the mouth at the chin, the last over the brow. Each
 * under its plate, PLATE_FACE of its [span, height, dome] and PLATE_LIFT metres higher, clear of the
 * flesh at its middle and sinking into it at its rim.
 */
export const FACE_SEGS = [
  [-0.02, 0.034, 0.55, 0.022],
  [0.025, 0.037, 0.85, 0.03],
  [0.07, 0.037, 0.95, 0.034],
  [0.115, 0.034, 0.85, 0.03],
];
export const PLATE_FACE = [0.95, 0.88, 1.12];
export const PLATE_LIFT = 0.003;
export const SINK = 0.004;
/**
 * The ball a segment is laid from (the kit's capsule), by level of detail and last in the victim's
 * own eyes, where it fills his view: [sides, rings an end].
 */
export const BELLY_DETAIL = [
  [8, 2],
  [12, 3],
  [16, 4],
  [22, 6],
];
/**
 * Its legs, four a side, each [from, to] as [round from ahead (radians), height]: from under the
 * segments' sides, the front pair over the skull, the next over the temple above the ear, the
 * third round under the ear to the nape, the back pair under the jaw round the throat.
 */
export const LEGS = [
  [0.7, 0.12, 2.95, 0.165],
  [0.85, 0.075, 3.0, 0.105],
  [0.85, 0.03, 2.95, 0.02],
  [0.5, -0.015, 2.8, -0.07],
];
/**
 * A leg's joints along its way (shares of it: coxa, knee, ankle, claw) and how high off the skin
 * each stands (the claw a hair in, holding), wrapped; open, at the slam, they stand that much
 * further out and reach that share of the way.
 */
export const LEG_AT = [0, 0.12, 0.45, 0.85, 1];
export const LEG_LIFT = [0.01, 0.02, 0.026, 0.014, -0.002];
export const [OPEN_LIFT, OPEN_REACH] = [0.1, 0.15];
/** A leg's radius on the face at each joint, metres, its claw (from FACE_HOOK on) dark. */
export const FACE_LEG_R = [0.009, 0.01, 0.0085, 0.006, 0.002];
export const FACE_HOOK = 3;
/**
 * Its tail on the head: [round from ahead, height, lift] from the brow over the crown and down the
 * back of the skull to the nape, its radius root to tip.
 */
export const FACE_TAIL = [
  [0, 0.14, 0.022],
  [0, 0.165, 0.02],
  [0, 0.185, 0.017],
  [3.14, 0.185, 0.016],
  [3.14, 0.16, 0.014],
  [3.14, 0.11, 0.012],
  [3.14, 0.06, 0.01],
  [3.14, 0.01, 0.008],
];
export const [FACE_TAIL_R, FACE_TAIL_TIP] = [0.022, 0.007];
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

/**
 * The victim's struggle under the latch (struggle.ts, the user, 2026-12-12: not frozen with his arms
 * out), in ticks of the lock (GLORY_TICKS). His back as Spine keys [tick, curl, side]: thrown back
 * as it lands (curl under 0 arches it), past upright and back, then bowing as his knees give.
 */
export const STRUGGLE_BACK: [number, number, number, boolean?][] = [
  [0, 0, 0],
  [5, -0.5, 0, true],
  [13, 0.16, 0.06],
  [22, -0.1, -0.04],
  [32, 0.06, 0],
  [80, 0.04, 0],
  [112, 0.5, 0.12],
];
/** The head snapped back as it lands, radians, eased in by SNAP[1] ticks and out by SNAP[2] to SNAP[3]. */
export const SNAP = [0.55, 3, 6, 20];
/**
 * His pulls at it: the ticks each yank starts on, over YANK_TICKS ticks, each weaker by YANK_TIRE;
 * the head jerked forward by YANK_HEAD radians, the back by YANK_BACK of a curl, the hands out and
 * forward [across, ahead] metres.
 */
export const YANKS = [20, 33, 44, 57, 68, 79];
export const [YANK_TICKS, YANK_TIRE, YANK_HEAD, YANK_BACK] = [9, 0.12, 0.22, 0.14];
export const YANK_HANDS = [0.025, 0.04];
/** The twist of his shoulders on his hips and his head's thrash, radians at full strength. */
export const [WRITHE, THRASH] = [0.42, 0.28];
/**
 * His hands up to it from tick HANDS[0] over HANDS[1] ticks, the left HANDS[2] later; his wrists by
 * his cheeks in the head joint's frame (WRIST: across, up, ahead; the fingers on over the crawler's
 * rim and its legs' roots), his elbows out to the side (ELBOW: out, up, back).
 */
export const HANDS = [3, 15, 2];
/** The Hunter's wrists [higher, further ahead], metres of the man's skeleton he is posed on: his head and the crawler on it (HUNTER_FIT) stand over the man's. */
export const HUNTER_HOLD = [0.12, 0.03];
export const WRIST = [0.13, 0.05, 0.08];
export const ELBOW = [1, -0.3, -0.3];
/** The forearms turned in on it (pronation), radians. */
export const TURN_IN = 0.35;
/** The fingers' curl round its legs, and as they let go. */
export const [CLUTCH_CURL, SLACK_CURL] = [0.62, 0.35];
/**
 * His knees giving from tick BUCKLE[0] over BUCKLE[1] ticks, down on his right knee; his hands
 * dropping off it from DROP[0] over DROP[1], onto his left thigh and by his right hip (DROPPED, from
 * the pelvis: across, ahead, up).
 */
export const BUCKLE = [78, 36];
export const DROP = [86, 28];
export const DROPPED = [0.17, 0.16, -0.02];
/** His stagger: [tick, foot (-1 left), across, ahead] each step, metres from where it stood, LIFT high mid-step over STEP_TICKS. */
export const STEPS: [number, number, number, number][] = [
  [5, -1, -0.04, -0.14],
  [9, 1, 0.05, -0.08],
  [38, 1, 0.07, 0.04],
  [58, -1, -0.06, 0.1],
];
export const [STEP_TICKS, STEP_LIFT] = [9, 0.09];
