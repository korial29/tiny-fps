// The Jarl's chunk (kit.ts): his model, his acts (acts/), and the poses its shape is judged in.
import { createIntro } from '../boss/intro/intro';
import { giantHolds, giantOn, giantPose } from './acts/deed';
import { heeds } from './guards';
import { heldPose, swung } from './acts/held';
import { axePart, drawJarl, jarlSteps } from './draw';
import { maskPart } from './mask';
import { stand } from './stand';

export const jarl = {
  /** His fight a frame on, on his runner (soldier/animate.ts); its pose (soldier/stance.ts). */
  on: giantOn,
  pose: giantPose,
  holds: giantHolds,
  /** The red he holds up, and the way into that pose and out of it. */
  held: heldPose,
  swung,
  /** Draws him on a posed runner (soldier/draw.ts). */
  draw: drawJarl,
  /** Builds every piece of him, a step at a time, before he is seen. */
  steps: jarlSteps,
  /** The great axe alone, round the middle it spins about, for its flight. */
  axe: axePart,
  /** The war mask alone, from the point of the chin, for when it breaks off. */
  mask: maskPart,
  /** His cinematic before the fight (boss/intro/). */
  createIntro,
  /** Where a guard of his looks in it. */
  heeds,
  /** A standing pose of each look, for the shots. */
  stand,
};
export type Jarl = typeof jarl;
