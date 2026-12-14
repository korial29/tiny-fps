// The ninja's yumi in his own first-person view as numbers (view.ts poses it): camera space
// (right, up, forward), metres from the eye, and seconds since the loose.
import type { Vec3 } from '../../mesh';

/**
 * The right hand's draw on the string (the user, 2026-12-02, after The Finals' recurve bow): the
 * Mediterranean hook, three fingers barely closed at the knuckles and hooked at the last joints,
 * the string in the crease of the last joint, the nock between the index above and the middle
 * finger below, the back of the hand out to the right. `curl` and `hook` close the fingers
 * (phalanges()); `at` is where the string crosses the hand from the wrist, along the fingers and
 * toward the palm (wield()'s FIST); the little finger curled in and the thumb hanging relaxed toward
 * the palm, as in the video; `below` how far the hand's middle is under the nock, the string's way.
 * view.ts DRAW, the thumb's way made unit.
 */
export const HOOK_DRAW = {
  curl: 0.55,
  hook: 1.1,
  at: [0.104, 0.043],
  below: 0.023,
  /** The little finger curled in off the string, and the thumb's tip toward the palm and the wrist, relaxed (hand space: x the thumb, y the back, z the fingers). */
  little: 0.85,
  /** How far the fingers close while the hand brings the next arrow up to the string: open, reaching. */
  open: 0.3,
  thumb: [-0.6, -0.6, -0.3] as Vec3,
};

/** Camera space (right, up, forward), metres from the eye. */
export const VIEW = {
  /** The anchor, where the full draw brings the nock: under the jaw, right of the eye, out of the view. */
  anchor: [0.06, -0.15, -0.01] as Vec3,
  /**
   * How far the grip is from the anchor along the arrow, raised, and how much larger than its own
   * the bow is drawn in this view: its own size (the user, 2026-12-14: it takes less of the screen;
   * 1.75 times until then, after The Finals' bow). Closer than the left arm's length: the draw seen
   * is SEEN of the bow's own, which brings the nock to the anchor from there.
   */
  reach: 0.57,
  size: 1,
  /**
   * At rest and nocking: the grip at the bottom edge of the view, the right hand on the string out
   * of it below (the user, 2026-12-14: no need to see the hand that takes the arrow), the arrow forward and a little down, the upper
   * limb canted 60° (45° until 2026-12-09: the draw hand square to the bow read the forearm turned
   * past a man's range, REST_HAND).
   */
  low: [0.08, -0.3, 0.46] as Vec3,
  lowFwd: [0, -0.12, 1] as Vec3,
  lowUp: [1, 0.55, 0] as Vec3,
  /** After the loose, while the right hand fetches the next arrow: dropped to the lower right, canted over further. */
  down: [0.1, -0.34, 0.46] as Vec3,
  downFwd: [0.1, -0.25, 1] as Vec3,
  downUp: [1.7, 1, 0] as Vec3,
  /** Raised, the upper limb canted far to the right, out past the top right corner. */
  cant: [1.8, 1, 0] as Vec3,
  /**
   * Where the left fist's middle goes from the grip's middle, in the bow's frame (right, up,
   * forward): up the grip, so that the fist covers it and the arrow rests on its top (the
   * user, 2026-12-06: the fist sat under the grip, off the riser).
   */
  fist: [0, 0.03, 0] as Vec3,
  /** Ticks of draw (the gun's `charge`) that bring the bow up. */
  rise: 14,
  /** The own arrow's thickness against its own: near the cheek a true one would fill the view. */
  thin: 0.5,
  /** Where the right hand flies after the loose (from the anchor), and the quiver at the right hip. */
  fly: [0.1, 0.04, -0.08] as Vec3,
  quiver: [0.24, -0.5, 0.05] as Vec3,
  /** How far the bow tips forward on the loose (rad), and how it drops (down and out to the right). */
  tip: 0.35,
  drop: [0.03, -0.05, 0] as Vec3,
  /** Where the right hand brings the next arrow up, below the view (2026-12-14), only the arrow's head in it, and the arrow's heading there. */
  bring: [0.04, -0.34, 0.3] as Vec3,
  bringFwd: [-0.1, 0.25, 1] as Vec3,
  /**
   * Where the right elbow goes (wield()'s `held`): out right with the bow low; down under the hand
   * as the draw folds the arm past the shoulder; down and back at the anchor. Out of the view all
   * along (out to the side or up, the forearm crossed it).
   */
  elbow: [
    [0.35, -0.34, 0.12],
    [0.35, -0.45, 0.15],
    [0.26, -0.48, -0.1],
  ] as Vec3[],
  /** How far ahead the look's end is when the sight is set (m): it sits on the look beyond that. */
  zero: 30,
};

/**
 * The draw arm raised in the own view, as pose.ts DRAW_ARM has it for the others, the trunk turned
 * side-on (2026-12-09: square to the look, the drawn elbow went straight back from the shoulder, 85
 * degrees where a man's arm goes 60, and the wrist bent 30 toward the thumb, past its 20). The hand
 * canted `roll` (rad) about the arrow at the anchor, `down` more per radian aimed below level,
 * `loose` more as the loose throws it back off the anchor (the forearm read turned 115 there) and
 * `raise` the other way halfway up from rest (0.9 until 2026-12-14: with the elbow low at rest,
 * REST_HAND, the forearm read turned 106 degrees as the bow came up). The elbow's way from the shoulder (right, up, forward, of an upper arm's length):
 * under the shoulder on the undrawn string (`from`), out to his right, low and back at the anchor
 * (`out`), `ahead` per radian aimed below level; and `dip` (shares of an upper arm) more halfway up
 * from rest, the elbow swung round under the hand (over it, it went left of the eye). Off the
 * string fetching the next arrow, the elbow keeps `fetch` of its drawn way (2026-12-10: on its
 * rest way the upper arm read 82 degrees across reaching for it, past master's 76).
 */
export const DRAW_HAND = {
  roll: 0.25,
  down: 0.5,
  loose: 1,
  raise: 0.2,
  from: [0.3, -1, 0] as Vec3,
  out: [0.6, -0.5, -0.8] as Vec3,
  ahead: [0, 0, -0.6] as Vec3,
  dip: [0, -1, 0] as Vec3,
  fetch: 0.35,
};

/**
 * The right arm with the bow low, at rest or nocking: the hand canted a further `roll` (rad) about
 * the arrow, within the 15 degrees off square to the bow the hand keeps (view.test.ts), its fingers
 * still across the string; and the elbow's way from the shoulder, camera space (right, up,
 * forward), an upper arm's length `upper` (m), down under the shoulder as the draw starts
 * (DRAW_HAND.from). It was up and in until 2026-12-14: with the hand below the view, the upper arm
 * came up before the eye.
 */
export const REST_HAND = { roll: 0.2, elbow: [0.3, -1, 0] as Vec3, upper: 0.29 };

/**
 * How the yumi moves with the stride (the user, 2026-12-01: it kept still walking and running), at
 * an amp of 1, low in the hand: metres across with each stride and down with each step, metres
 * forward, and a roll and a nod (rad). Raised, it keeps RAISED of that: the arms hold it steady.
 * Cut to about 0.4 of the first numbers (the user, 2026-12-09: "too exaggerated, less motion"):
 * the bow was then drawn 1.75 times its size, so a 0.1 rad roll swept its upper limb 10 cm a stride.
 * Halved again (the user, 2026-12-09: "move a little less still when running").
 */
export const SWAY = {
  across: 0.006,
  down: 0.005,
  ahead: 0.0025,
  roll: 0.018,
  nod: 0.011,
  raised: 0.35,
};

/**
 * The strain of holding the draw (the user, 2026-12-02: small human wavers from the effort), at
 * `effort` 1, the bow at full draw: a slow drift of the arms (metres across and down, radians of
 * roll and nod) and a fine quick tremor on top, each as a share of the drift. The bead wanders
 * round the mark with them; the shot keeps to the look.
 */
export const STRAIN = { across: 0.004, down: 0.003, roll: 0.012, nod: 0.007, tremor: 0.2 };

/**
 * The strain's waves: a drift under 1 Hz of two sines (their shares, the second's phase) and a
 * tremor near 8 Hz (its phase); the rates (rad/s) of drift, drift, tremor for across, down, roll
 * and nod, unrelated so that it never repeats in a way the eye catches.
 */
export const STRAINS_SHARES = [0.6, 0.4];
export const STRAINS_PHASES = [1.7, 0.4];
export const STRAINS_ACROSS = [2.1, 3.7, 47];
export const STRAINS_DOWN = [1.6, 4.3, 53];
export const STRAINS_ROLL = [1.3, 2.9, 41];
export const STRAINS_NOD = [1.9, 3.3, 59];
/** How fast standing still takes over from the stride (still = 1 - its amplitude times this). */
export const WALK_STILL = 4;
/** The loose's kick: over after `end` s, dying away over `decay` s, swinging `rate` rad/s. */
export const KICK_END = 0.45;
export const KICK_DECAY = 0.09;
export const KICK_RATE = 11;
/**
 * How much further the arrow's head is from the anchor than the grip (m), how far past the grip it
 * sits at full draw.
 */
export const [NOCK_OFF, HEAD_PAST] = [0.03, 0.07];
/**
 * The bow's beats after the loose (s): it holds its aim, then comes down; it drops a little toward
 * the middle and comes back; it goes down to the lower right while the hand fetches the next arrow;
 * the limb tips forward. The right hand thrown back off the anchor; from the anchor until `anchor`.
 * And through the nock (its progress 0 to 1): back to the middle, the fetch, the bring, the lay; the
 * arrow shows in the hand past `shows`; the right hand leaves the bow with none left to nock.
 * (2026-12-10: the limb's tip and the drop over 0.035 and 0.06 s snapped the bow in one frame from
 * still to its fastest at the loose; over 0.07 and 0.1 s it follows through.)
 */
export const BEATS = {
  lower: [0.12, 0.4],
  drop: [0.1, 0.25, 0.55],
  down: [0.12, 0.35],
  back: [0.5, 0.92],
  tip: 0.07,
  thrown: [0.04, 0.25, 0.5],
  anchor: 0.6,
  fetch: [0.04, 0.3],
  bring: [0.32, 0.6],
  lay: [0.6, 0.92],
  shows: 0.3,
  leave: [0.3, 0.5],
};
/** The bow elbow's way: right, up, forward (more back as it is raised). */
export const BOW_ELBOW = [-0.5, -1, -0.1, -0.3];
/**
 * How much further the bow fist leans along the grip raised (rad): side-on, the arm reaches out to
 * his left and the fist on its line read bent 42 degrees toward the little finger (2026-12-09).
 */
export const BOW_LEAN = 0.3;
/** How straight the bow arm locks: its least, and how much more raised (the user, 2026-12-06). */
export const LOCK = [0.985, 0.012];
/** Where the right elbow's way bends from its first leg to its second, along the draw, and the second leg's length. */
export const KNEE = [0.7, 0.3];
/**
 * How far the draw hand turns from the forearm's line onto the arrow's (0 to 1): along it, the back
 * of the hand faces out edge-on to the eye and the fingers hook the string in the bow's plane.
 */
export const ALONG = 1;
/** The draw elbow's pole: right, up (more raised), forward. */
export const DRAW_POLE = [0.8, -0.5, 0.2, -0.6];
/** How closed the left fist is round the grip, and the right fingers with an arrow on the string. */
export const [FIST_CURL, NOCKED_CURL] = [0.95, 0.6];
