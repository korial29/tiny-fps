// The Dreadnought's chunk (kit.ts): its model, its joints and the points on them.
import { drawDread, dreadSteps, torn, tornAt } from './draw';
import { machineOn } from './acts/deed';
import { PLACES } from './data/places';
import { hinged, pointOf, solveDread, standing } from './pose';

export const dread = {
  /** Draws it on a posed runner (soldier/draw.ts). */
  draw: drawDread,
  /** Its fight on its runner, `dt` seconds on (acts/). */
  on: machineOn,
  /** Builds every piece of it, a step at a time, before it is seen. */
  steps: dreadSteps,
  /** A front plate torn off, and where it was. */
  torn,
  tornAt,
  /** Its neutral pose, its joints solved, a hinge's turn, a named point in the world. */
  standing,
  solve: solveDread,
  hinged,
  point: pointOf,
  /** Where an execution strikes and holds (glory/boss/marks.ts). */
  places: PLACES,
};
export type Dread = typeof dread;
