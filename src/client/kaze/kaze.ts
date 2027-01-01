// Kazehime's chunk (kit.ts): her model, her joints and the points on them, her shrines and her blades.
import { bladeOf, drawKaze, drawShrine, kazeSteps, placeBlade, placeShrine } from './draw';
import { goddessOn } from './acts/deed';
import { PLACES } from './data/places';
import { fallen, hinged, pointOf, solveKaze, standing } from './pose';

export const kaze = {
  /** Draws her, or one of her shrines, on a posed runner (soldier/draw.ts). */
  draw: drawKaze,
  shrine: drawShrine,
  /** Her fight on her runner, `dt` seconds on (acts/). */
  on: goddessOn,
  /** Lays a blade of wind (blade.ts) in a frame's pieces. */
  blade: placeBlade,
  /** The same blade's numbers, for one that a cover has cut. */
  cut: bladeOf,
  /** Lays what is left of a broken shrine. */
  wreck: placeShrine,
  /** Builds every piece of them, a step at a time, before they are seen. */
  steps: kazeSteps,
  /** Her neutral pose and her fallen one, her joints solved, a hinge's turn, a named point in the world. */
  standing,
  fallen,
  solve: solveKaze,
  hinged,
  point: pointOf,
  /** Where an execution strikes and holds (glory/boss/marks.ts). */
  places: PLACES,
};
export type Kaze = typeof kaze;
