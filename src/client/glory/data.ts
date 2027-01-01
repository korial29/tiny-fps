// The numbers shared by every glory kill seen by its killer. Ticks are the lock's, on past the kill.
import { EXEC } from '../../shared/constants/health';
import type { Vec3 } from '../mesh';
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
  /** How fast the view goes after a boss it is turned to (Move.boss), a second. */
  WATCH: 16,
} as const;

/** Ticks between two frames of the moves run through at load (warm.ts). */
export const WARM = { step: 4 } as const;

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
  /**
   * The same for one flat on his front, his rump to the sky: down over it and along the floor beside
   * his legs. No hook, which stood the tip up and swayed with the clock: a dead tail lies still.
   */
  PRONE: [-0.4, 2, 0, 0, 0, -1.2, 0.1, 0, 0],
} as const;

/** How far the wrist of a laid hand goes, degrees: toward its back, and toward the little finger (a man's range, a little inside). */
export const WRIST = { back: [-76, 68], little: [-20, 34] } as const;

/**
 * The cigar that falls from a foe's lips (Move.spits): where they hold it in the head's own frame, its way (his head is pulled down as it leaves) and
 * the axis it tumbles about there, m/s, radians a second, its fall and how long it is seen, seconds.
 */
export const SPIT = {
  lips: [0.022, 0.022, -0.115] as Vec3,
  way: [0.3, -1.9, -0.6] as Vec3,
  about: [0.8, 0.3, 0.5] as Vec3,
  spin: 13,
  pull: 9.8,
  gone: 0.55,
};

/** The middle of an open palm's skin in the hand's own space (body/glove.ts hand()): toward the thumb, out of the back, along the fingers from the wrist, metres. */
export const PALM = [0.004, -0.02, 0.068] as const;

/** How much higher a hand lies on a larger foe's head (a Hunter's, long under his mask) than its spot scaled with him, metres for each time larger. */
export const TALLER = 0.35;
/** And a boot on it, over the middle of his helmet. */
export const CROWN = 0.8;

/** Where the root of the killer's neck is from his eye, metres: behind it and under it. */
export const NECK = [0.13, 0.2] as const;

/** A blade through the foe (steel.ts): how far its point is from the wrist, and the wrist from the elbow, for the first pass, metres; the passes after it, and what a radian off its way weighs, metres. */
export const STEEL = {
  REACH: 0.274,
  FOREARM: 0.26,
  PASSES: 9,
  SKEW: 0.15,
  EASE: [0.7, 0.5],
} as const;

/** The katana in both hands (hilt.ts): how many times the arms are laid, each hand turned round the grip as its forearm then comes. */
export const HILT = { PASSES: 4 } as const;

/** How far out a hand on the skull is held by a helmet (trophy.ts), metres: the astronaut's, and the ranked marine's. */
export const HELM = { space: 0.055, combat: 0.03 } as const;

/** The way a thrown foe needs clear (room.ts), metres: his length past his hips, half his width, the heights looked along, the steps his floor is looked for at, from how far over it, and how far off level it may be. */
export const ROOM = {
  length: 1,
  half: 0.25,
  heights: [0.3, 1.1],
  step: 0.25,
  over: 0.5,
  level: 0.12,
} as const;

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
  /** How much lower its hands shut on its killer's arms (Figure.clenchL), metres. */
  grip: 0.055,
} as const;
