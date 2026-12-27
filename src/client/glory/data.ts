// The numbers shared by every glory kill seen by its killer. Ticks are the lock's, on past the kill.
import { EXEC } from '../../shared/constants/health';
import { JOINT as J } from '../rig';

/** The kill's tick: every move's last blow lands on it. */
export const KILL = EXEC.TICKS;

export const LED = {
  /** The view and the body go from the player's own into the move's over the first ticks. */
  IN: [0, 11],
  /** And back to his real aim: the gun comes up on the way. */
  OUT: [KILL + 18, KILL + 46],
  /** The gun is out of the hands until here; it takes some ten ticks to come up. */
  GUN: KILL + 26,
  /** The crosshair comes back. */
  SIGHT: KILL + 38,
  /** The kill is named on the screen: the arm's follow-through is over, nothing of the foe is hidden (the user, 2026-12-26). */
  SAY: KILL + 30,
  /** The foe's own pose goes into the move's. */
  FOE: [2, 15],
  /** The foe's fall is over: he lies there as he is until he is gone. */
  LIES: KILL + 60,
  /** Ticks before the kill that a slow frame may have seen last, the foe down the next. */
  LATE: 24,
  /** A lock let go of before the kill: ticks back to the player's own view. */
  CUT: 10,
} as const;

/** The kill seen from outside (played.ts). Ticks after the kill, unless said. */
export const SEEN = {
  /** The killer goes back to his own pose from LEAVE on if he walks (over WALK m/s), else from STAY; in QUICK ticks, or SLOW. */
  WALK: 0.8,
  LEAVE: 5,
  STAY: 20,
  QUICK: 12,
  SLOW: 28,
  /** Ticks into the lock within which it is seen from its start. */
  FRESH: 6,
  /** A foe not told down by then was let go of. */
  WAIT: 10,
  /** His blood is thrown this many times as hard as before the killer's lens, the burst and what one joint bleeds; the joint the burst leaves from. */
  WIDE: [2.4, 1.15],
  HEAD: J.HEAD,
  /** Times a Hunter's hand or boot is sent again, for his own longer bones to bring it to the foe. */
  PASSES: 2,
  /** A dead xeno's tail comes down over these ticks past the kill, turned out to his side and curled on the floor (Lash). */
  LIMP: [3, 24],
  TRAIL: [0, 2, 0, 0, 0.8, 0, 0.25, 0, 0],
} as const;

/** How far the wrist of a laid hand goes, degrees: toward its back, and toward the little finger (a man's range, a little inside). */
export const WRIST = { back: [-76, 68], little: [-20, 34] } as const;

/** The middle of an open palm's skin in the hand's own space (body/glove.ts hand()): toward the thumb, out of the back, along the fingers from the wrist, metres. */
export const PALM = [0.004, -0.02, 0.068] as const;

/** How much higher a hand lies on a larger foe's head (a Hunter's, long under his mask) than its spot scaled with him, metres for each time larger. */
export const TALLER = 0.35;

/** Where the root of the killer's neck is from his eye, metres: behind it and under it. */
export const NECK = [0.13, 0.2] as const;

/** What no key says: how far the parts wander (degrees, metres), a strain's tremor and a breath's heave (degrees). */
export const LOOSE = {
  turn: 1.3,
  bend: 1.8,
  girdle: 3,
  hand: 0.012,
  foot: 0.004,
  eye: 0.006,
  look: 0.5,
  tremor: 1.1,
  pant: 4,
  /** Breaths a second. */
  breath: 2.3,
  /** Drops of blood that leave from one place together. */
  clot: 5,
  /** Under this height a hand is on the floor, and still. */
  floor: 0.14,
} as const;

/**
 * A man's keys on a xeno's bones (rig.ts): how far its hips go up on its knees (metres), about the
 * height `at` and `within`; its ankles up and its soles down (degrees) once they are pitched `from`
 * on, over `over` degrees, its `toes` bent back under them (left, right); its heels no nearer its hips than `fold`, its ankles bent up or twisted by
 * `dorsi` degrees at most.
 */
export const XENO_FIT = {
  hips: 0.07,
  at: 0.53,
  within: 0.22,
  ankle: 0.08,
  sole: 35,
  from: -45,
  over: 15,
  toes: [38, 24],
  dorsi: 34,
  fold: 0.275,
} as const;
