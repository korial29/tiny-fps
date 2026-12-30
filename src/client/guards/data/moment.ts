// A moment of a guard bearing his halberd (move.ts, bearing.ts): his whole body and where the shaft is. Degrees and
// metres, in his own frame. A right-hander's hold: the right hand leads, under the blade, the left behind it by his hip,
// so that the swing, which goes from his right to his left (shared/halberd/ ATTACK), is loaded over his right shoulder.

/** A moment of him. Turns are [to his left, bowed ahead, leant to his right], a joint's own over the gait's. */
export interface Moment {
  /** The hips' way: to his right, up, ahead. */
  hips: readonly number[];
  pelvis: readonly number[];
  spine: readonly number[];
  chest: readonly number[];
  /** The head's, off the way he looks. */
  head: readonly number[];
  /** Each foot's way from where the gait has it: to his right, ahead, up; its turn to the left, its toes up. */
  left: readonly number[];
  right: readonly number[];
  /** Where the leading hand holds the shaft, off his chest: to his right, up, ahead. */
  at: readonly number[];
  /** The shaft's way to its point: to his left of straight ahead, up. */
  way: readonly number[];
  /** How far up the shaft from its butt the right hand holds it, and the left. */
  grip: readonly number[];
  /** The way the blade's edge is turned round the shaft: 0 down, 90 to his left. */
  edge: readonly number[];
  /** The way each fist is turned round it, the right then the left: 0 its fingers down, 90 to his left. */
  fists: readonly number[];
}

/** The parts of a moment, in the order its numbers go in (flat()), and how many each has. */
export const PARTS = [
  ['hips', 3],
  ['pelvis', 3],
  ['spine', 3],
  ['chest', 3],
  ['head', 3],
  ['left', 5],
  ['right', 5],
  ['at', 3],
  ['way', 2],
  ['grip', 2],
  ['edge', 1],
  ['fists', 2],
] as const satisfies readonly (readonly [keyof Moment, number])[];

/** A move: its moments, each at its time. */
export type Keys = readonly (readonly [at: number, moment: Moment])[];
