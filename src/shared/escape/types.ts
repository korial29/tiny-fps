// The places of the escape (Rules.escape, docs/ESCAPE.md): what the cells' map gives to its rules on
// top of the infiltration's FortDef (rounds, searchlights, weak spots). Types, shared by the map, the
// room and the page.
import type { Vec3 } from '../infiltration/types';
import type { Spawn } from '../world';

/** The steps in their order; the player only goes forward. */
export const STEP = { CELL: 0, SEWER: 1, POST: 2, YARD: 3, ARMOURY: 4, FLIGHT: 5 } as const;
export type Step = (typeof STEP)[keyof typeof STEP];

/** A box his feet are in. */
export interface Zone {
  min: Vec3;
  max: Vec3;
}

export interface EscapeStep {
  /** Reached by stepping into it: it becomes the current step. The first step has none. */
  enter?: Zone;
  /** Where a death puts him back while this step is the current one, out of every guard's sight. */
  back: Spawn;
  /** What the objective's mark points at. */
  goal: Vec3;
}

/** A weapon to take, by walking onto it. */
export interface Find {
  /** `first`: the class's own weapon, taken from him; `second`: the one his new rank gives. */
  kind: 'first' | 'second';
  at: Vec3;
}

export interface EscapeDef {
  /** One for each STEP, in its order. */
  steps: EscapeStep[];
  finds: Find[];
  /** Where the reinforcements of the FLIGHT step come in, out of his sight. */
  gates: Spawn[];
  /** The shuttle's ramp: he wins by stepping into it at the FLIGHT step. */
  exit: Zone;
}
