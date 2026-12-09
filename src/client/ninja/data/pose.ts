// The ninja's arms with his yumi as numbers (pose.ts poses them): metres and radians.

/**
 * How far the trunk turns side-on with the yumi raised (rad), the bow hand's reach (m), how much
 * further the trunk turns after the right hand reaching back to the quiver (rad), and how far the
 * bow cants over while he nocks (its up's lean to his right).
 */
export const ARCHER = { turn: 1.1, reach: 0.77, back: 0.35, cant: 0.8 };
/** How far settle() runs past 1 before it comes back (an ease-out-back's overshoot). */
export const OVERSHOOT = 0.9;
/** How the trunk's turn side-on is shared between the spine and the chest. */
export const TURNED = [0.4, 0.6];
/**
 * The next arrow's way to the string, as shares of the nock's progress (0 to 1): the bow drops
 * from `drop` seconds after the loose and comes back as it nocks; the hand fetches, brings, lays
 * it; the arrow shows past `shows`.
 */
export const NOCKING = {
  drop: [0.1, 0.3],
  back: [0.5, 0.92],
  fetch: [0.04, 0.3],
  bring: [0.32, 0.6],
  lay: [0.6, 0.92],
  shows: 0.3,
};
/** How much the raise falls as the bow drops, and the back's bend forward as the hand goes down to the hip (rad). */
export const [DROP_RAISE, BEND] = [0.4, 0.18];
/** The cheek from the head (up, right); the bow low before the hips (right, forward, up from the pelvis). */
export const CHEEK = [0.03, 0.07];
export const LOW = [-0.02, 0.4, 0.04];
/** How far the bow drops as he nocks, how far down its way points low, and the bow elbow's way (right, up). */
export const [GRIP_DROP, LOW_DOWN] = [0.12, 0.2];
export const BOW_ELBOW = [-0.4, -1];
/**
 * How far the bow's upper limb rises toward his left shoulder at rest, as a share of its way to his
 * left (1: 45 degrees). Flat (0) turned the bow hand palm up 140 degrees, past a man's 85.
 */
export const LOW_TILT = 1;
/**
 * How far the arrow points across to his left at rest, as a share of forward (the user,
 * 2026-12-09: the draw hand along the arrow): the right forearm comes along it from his right,
 * clear of his belly.
 */
export const LOW_ACROSS = 0.5;
/** How straight the bow arm locks: its least, and how much more raised. */
export const LOCK = [0.985, 0.012];
/** The draw elbow's way (right, forward, up: more down as he raises). */
export const POLE = [0.4, -1, -0.3];
/**
 * Where the draw forearm comes from to the nock (m): at rest from his right, down and back (right,
 * up, forward of the nock), so that it runs clear of his belly; raised, from behind the hand along
 * the arrow, the forearm on the arrow's line as an archer's at full draw.
 */
export const DRAW_ELBOW = [0.25, 0.15, -0.2, 0.26];
/** The quiver at the right hip (right, forward, up from the pelvis). */
export const QUIVER = [0.2, -0.1, 0.08];
/** The arrow before the chest on its way: back along the bow and down from the grip; the cheek's hand back along the look. */
export const BEFORE = [-0.32, -0.12];
export const FROM_CHEEK = -0.06;
/** How far the elbow drops as the hand reaches back, and how far up the arrow's head is on its way. */
export const [REACH_DROP, HEAD_UP] = [0.6, 0.5];
/** The charge (ticks) at which the bow is fully up. */
export const RAISED = 8;
