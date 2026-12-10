// The numbers pose-report judges a pose by: each joint's range, degrees, and the distances its
// contact checks allow, metres. Readings are angles.ts's; contacts.ts's checks use the rest.

/** A joint's allowed range for each of its movements: [lowest, highest], degrees. */
export type Limits = Record<string, Record<string, readonly [number, number]>>;

/**
 * A man's active ranges (the usual clinical tables: AAOS, Kapandji), at their wide end so that only
 * a pose a body cannot take is flagged. Signs as angles.ts reads them: flexion, elevation,
 * protraction, external rotation, pronation, extension of the wrist, ulnar deviation, abduction,
 * dorsiflexion and inversion positive.
 */
export const HUMAN: Limits = {
  // The spine and the chest together on the pelvis: the lumbar and thoracic spine, about 85
  // forward, 30 back, 35 to each side and 45 of twist. The rig has two joints for them.
  trunk: { flex: [-35, 90], lateral: [-40, 40], twist: [-50, 50] },
  // The neck and the head together on the chest: the cervical spine, 50 down, 70 up (looking up
  // as a runner on a wall does), 45 to each side, 80 of turn.
  neck: { flex: [-75, 60], lateral: [-45, 45], twist: [-80, 80] },
  // The collarbone: up 45, down 10, forward 30, back 25.
  clavicle: { elev: [-15, 45], protract: [-25, 35] },
  // The upper arm on the chest, the shoulder blade's part included: back behind the body as far
  // as extension's 60, across the front (horizontal adduction past forward) 50, turned 90 out and
  // 90 in (the hand on the belly).
  shoulder: { back: [-90, 60], across: [-180, 50], rotate: [-90, 95] },
  // The elbow: 0 to 150 of flexion, 5 of hyperextension; its bend at most 30 off the upper arm's
  // frame (the carrying angle is 10 to 15; past 30 the skin's crease is on the wrong side).
  elbow: { flex: [-5, 150], plane: [-30, 30] },
  // The forearm's turn from the thumb forward: 80 of pronation, 85 of supination.
  forearm: { pronate: [-85, 80] },
  // The wrist: 70 back (extension), 80 toward the palm, 20 toward the thumb, 35 toward the little
  // finger. wrist.ts (body/data/wrist.ts) holds the gun hand a margin inside these.
  wrist: { extend: [-80, 70], ulnar: [-20, 35] },
  // The hip: 125 forward with the knee bent, 30 back (a runner's push-off, the pelvis tilting),
  // 45 out, 30 in, and turned 45 out and 40 in.
  hip: { flex: [-30, 125], abduct: [-30, 45], rotate: [-40, 45] },
  // The knee: 0 to 150, 5 of hyperextension, and its bend within 15 of the thigh's frame: a knee
  // does not bend sideways (the knock-knees the user rejected show here and in contacts.ts).
  knee: { flex: [-5, 150], plane: [-15, 15] },
  // The ankle: 50 of plantar flexion, dorsiflexion 20 free but 45 with the body's weight on it
  // and the knee forward (the lunge test's upper normal; a fighter's guard reaches 40), 35 of
  // inversion, 20 of eversion.
  ankle: { dorsi: [-50, 45], invert: [-20, 35] },
  // The toes: 40 down, 90 up (the ball of the foot pushing off).
  toe: { extend: [-40, 90] },
};

/**
 * The xenomorph's ranges where its body is not a man's (the user, 2026-11-15: an animal's legs,
 * the foot's long bone near upright over its ball, FOOT_UP in xeno/data/fours.ts; on all fours its
 * arms are forelegs, its back bends and its head looks ahead from a level spine). These are the
 * design's, not an anatomy's: the human table with the joints that design moves opened up.
 */
export const XENO: Limits = {
  ...HUMAN,
  trunk: { flex: [-60, 110], lateral: [-55, 55], twist: [-70, 70] },
  neck: { flex: [-110, 80], lateral: [-60, 60], twist: [-100, 100] },
  shoulder: { back: [-90, 90], across: [-180, 60], rotate: [-120, 120] },
  // Its ankle tips the foot up onto the ball (plantar flexion) and its toes stay flat beneath.
  ankle: { dorsi: [-110, 40], invert: [-30, 40] },
  toe: { extend: [-40, 120] },
};

/**
 * How far past a joint's range an angle may go before it is reported, degrees, on either bound
 * (the user, 2026-12-08: the report lists real defects only). The ranges are a population's wide
 * end and the angles are read on the skeleton's segments, not the skin: 2 or 3 degrees over is
 * within that error, not a pose a player would see as wrong.
 */
export const MARGIN = 5;

/**
 * How far past a contact's bound a distance may go before it is reported, metres (the user,
 * 2026-12-08: sub-centimetre excesses on a frame or two are noise, not a defect a player sees).
 */
export const CONTACT_MARGIN = 0.01;

/** The contact checks' thresholds, metres. */
export const CONTACT = {
  /** How far the support hand's palm may be off a long gun's fore-end (fore() in gun/reload.ts). */
  grip: 0.02,
  /** How far a knee may sit inside the line from its hip to its ankle (knock-knee). */
  knock: 0.02,
  /** How much narrower the knees may be than the ankles and the hips, on the pelvis's line across. */
  gap: 0.03,
  /** How far under the floor a heel or a ball of the foot may go. */
  sole: 0.015,
  /** How far under the floor any joint's centre may go. */
  joint: 0.0,
  /** How far one capsule may sink into another before it counts. */
  sink: 0.02,
};

/**
 * The body's capsules for the checks of limbs through the body, radii in metres: a lean trunk (a
 * man's chest is about 22 cm deep, his belly 20), the forearm and the hand, the legs.
 */
export const RADII = {
  chest: 0.11,
  belly: 0.1,
  head: 0.1,
  forearm: 0.035,
  hand: 0.025,
  thigh: 0.065,
  shin: 0.045,
  /** A gun's barrel and body, to the muzzle. */
  gun: 0.025,
};

/** The sole's heel and ball in the foot's frame, as the gait tests take them (test/gait.ts sole()). */
export const SOLE: readonly (readonly [number, number, number])[] = [
  [0, -0.06, 0.07],
  [0, -0.06, -0.13],
];

/** How far the hand's fingertips are from the wrist, along the fingers (test of the gait contacts). */
export const FINGERS = 0.19;

/** How long each kind of gun is from its grip to the muzzle (kindOf(): 0 the pistol, 2 to 5 the long guns). */
export const BARREL = [0.2, 0.2, 0.7, 0.65, 0.6, 0.9];

/**
 * The clearance between two parts of the skin over a move (clearance.ts, `--clearance a:b`), on
 * the skin's own vertices (2026-12-10, the user: collisions go through the gate, not the eye).
 */
export const CLEARANCE = {
  /** The skin's level of detail measured: 1 near (body() in skin/pose.ts), when --lod is absent. */
  lod: 1,
  /** The least clearance a pair may have, metres, when --min is absent: 0, touching but not through. */
  min: 0,
  /**
   * A vertex hangs on a part when it carries more than this weight of the part's joint: such a
   * vertex is the skin between the two parts of a pair, not either's surface, and is left out.
   */
  tied: 0.001,
  /**
   * On the open rim of a part's patch, a point is inside only when it lies within this cosine of
   * straight in along the surface's normal: beside the rim, a little under its plane, is outside.
   */
  rim: 0.7,
};
