// The motion's timing and its small life, as numbers.
import type { Part } from '../rows';

/** How late each part is in a cut, a share of its half: the hips lead, the head and the free arm come after. */
export const LATE: Partial<Record<Part, number>> = {
  ...{ hips: -0.1, pelvis: -0.08, spine: -0.03, footL: -0.12, footR: 0.02 },
  ...{ head: 0.08, wrist: 0.05, faces: 0.09, elbowL: 0.05 },
};
/** A cut comes on out of the hold he was in over its first share, and goes back into it from the second on. */
export const [COMES, GOES] = [0.42, 0.38];
/** Chained, he gathers for the next cut from here on instead, this far toward the top of its wind-up. */
export const [GATHERS, GATHERED] = [0.3, 0.85];
/** What a move broken off, or the last one, has left in him wears off at this rate (1 / s). */
export const WEARS = 22;
/** The held guard's springs, rate (rad / s) and damping, up then down: the hips, the trunk, the shield arm, the sword arm, the head. */
export const RISE = [
  [26, 0.8],
  [21, 0.74],
  [25, 0.8],
  [17, 0.76],
  [11, 0.72],
] as const;
export const FALL = [
  [14, 0.85],
  [11, 0.82],
  [13, 0.86],
  [9, 0.8],
  [6, 0.85],
] as const;
/** Each part's spring, and the shield arm's. */
export const SPRING: Record<Part, number> = {
  ...{ hips: 0, pelvis: 0, footL: 1, footR: 3, spine: 1, chest: 1, head: 4 },
  ...{ wrist: 2, faces: 1, elbowL: 4, grip: 3, blade: 4, edge: 0, elbowR: 1 },
};
/** The shield grows over this span of its arm's way up, and is gone by its start on the way down. */
export const GROWS = [0.42, 0.97] as const;
/** Seconds he keeps the guard up after a cut met. */
export const KEPT = 0.26;
/** Seconds ahead he sees a shot he is to turn aside with his guard down (the user, 2026-12-31: lasers too), where its coming is known. */
export const SEES = 0.1;

/** How far each part strays, still, and how often it changes its mind (Hz). */
export const STRAY: Record<Part, readonly [number, number]> = {
  hips: [0.013, 0.47],
  pelvis: [2.3, 0.37],
  spine: [1.3, 0.53],
  chest: [2.3, 0.61],
  head: [3, 0.47],
  grip: [0.011, 0.71],
  blade: [0.055, 0.83],
  edge: [0.05, 0.57],
  elbowR: [0.1, 0.43],
  wrist: [0.012, 0.67],
  faces: [0.05, 0.59],
  elbowL: [0.12, 0.39],
  footL: [0, 1],
  footR: [0, 1],
};
/** No two cuts alike: how far each part goes off its keys between the strike and the ends. */
export const VARIED: Partial<Record<Part, number>> = {
  ...{ grip: 0.016, blade: 0.055, chest: 2.4, spine: 1.6, wrist: 0.025, head: 2 },
};
/** The breath: its rate, the chest's and the spine's bow (degrees), the hands' lift (m). */
export const BREATH = { hz: 0.31, chest: 1.3, spine: 0.7, lift: 0.004 } as const;
/** The weight from leg to leg: the hips across and down (m), the pelvis's tip and turn (degrees), how long on one and how long to change (s). */
export const SHIFT = { by: 0.022, sink: 0.012, tip: 2, turn: 3, every: 2.7, go: 0.8 } as const;
/** His toes turn and his heels lift a little as it goes over (degrees). */
export const TREAD = { nose: 2.5, heel: 2.2, hz: 0.31 } as const;

/** Speeds (m / s): on the run's hold from the first to the second; his feet the gait's alone by the third. */
export const PACED = { from: 0.8, run: 5.5, feet: 1.6, rate: 9 } as const;
/** How much of the gait's own swing of the arms each hand has, the left then the right: standing, on the run, and of it in his own eyes. */
export const SWUNG = { still: [0.1, 0.06], run: [0.45, 0.4], own: 0.5 } as const;
/** How much less he sinks into the guard on the move: his ankles could not follow. */
export const WALK_SINK = 0.9;
/** How much of the look up or down his arms go with, as others see him; the furthest down they go with his own eyes (radians). */
export const PITCHED = { seen: 0.55, own: 0.3 } as const;
/** How much of his trunk's way his own eyes' body has, the head staying where the eye is. */
export const TRUNK_OWN = 0.55;
/** The neck's share of the way his head goes. */
export const NECK = 0.45;
/** The neck goes this long ahead of the trunk's turn, seconds, the head coming after it; and strays of its own (degrees, Hz). */
export const NECK_LEADS = 0.045;
export const NODS = [2.6, 0.57] as const;
/** The left wrist's own give (degrees, Hz); the bracelet's is the forearm's. */
export const LEFT_WRIST = [4, 0.73] as const;
/** How much of the hips' turn each foot goes with, on its ball, and the rate it comes after them at (1 / s): the left, the right. */
export const PIVOTS = [
  [0, 9],
  [0.45, 7],
] as const;
/** A foot put elsewhere is lifted off, as far as this, at this speed on (m, m / s). */
export const LIFTED = [0.035, 0.5] as const;
/** The weapon in hand, each joint of the arms takes its pose sooner or later: a power of the pose's share, shoulder to hand. */
export const TAKES = { left: [0.8, 1.4, 6], right: [0.6, 0.8, 1] } as const;
/** The arm trembles as he holds a charged cut (m); a heavy one goes further. */
export const [TREMBLE, HEAVIER] = [0.004, 1.12];
/** How closed his left hand is: loose, and behind the shield. */
export const FISTED = [0.62, 0.92] as const;
/** The roll of his own view, radians to his left: by cut (THRUST, LEFT, RIGHT, SLASH), and as his shield meets one. */
export const ROLL = { cuts: [0, -0.04, 0.045, 0.01], block: -0.03, parry: 0.035 } as const;
/** What his right wrist gives, radians: toward the back of the hand and toward the little finger, short of a man's range. */
export const WRIST = { bent: [-1.25, 1.1], slant: [-0.31, 0.56] } as const;
/** And in his own eyes, where it is near: in line with the forearm, never wrung (the user, 2026-12-31). */
export const WRIST_OWN = { bent: [-0.6, 0.6], slant: [-0.26, 0.49] } as const;
