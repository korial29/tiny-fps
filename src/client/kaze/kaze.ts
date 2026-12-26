// Kazehime's chunk (kit.ts): her model, her joints and the points on them, her shrines and her blades.
import { drawKaze, drawShrine, kazeSteps, placeBlade } from './draw';
import { goddessOn } from './acts/deed';
import { fallen, hinged, pointOf, solveKaze, standing } from './pose';

export const kaze = {
  /** Draws her, or one of her shrines, on a posed runner (soldier/draw.ts). */
  draw: drawKaze,
  shrine: drawShrine,
  /** Her fight on her runner, `dt` seconds on (acts/). */
  on: goddessOn,
  /** Lays a blade of wind (blade.ts) in a frame's pieces. */
  blade: placeBlade,
  /** Builds every piece of them, a step at a time, before they are seen. */
  steps: kazeSteps,
  /** Her neutral pose and her fallen one, her joints solved, a hinge's turn, a named point in the world. */
  standing,
  fallen,
  solve: solveKaze,
  hinged,
  point: pointOf,
};
export type Kaze = typeof kaze;
