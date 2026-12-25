// The Jarl's chunk (kit.ts): his model, and the poses its shape is judged in.
import { axePart, drawJarl, jarlSteps } from './draw';
import { stand } from './stand';

export const jarl = {
  /** Draws him on a posed runner (soldier/draw.ts). */
  draw: drawJarl,
  /** Builds every piece of him, a step at a time, before he is seen. */
  steps: jarlSteps,
  /** The great axe alone, round the middle it spins about, for its flight. */
  axe: axePart,
  /** A standing pose of each look, for the shots. */
  stand,
};
export type Jarl = typeof jarl;
