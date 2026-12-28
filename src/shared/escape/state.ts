// How far the escape is (docs/ESCAPE.md), kept in the World as the weak spots are (weak/state.ts): his
// own steps move it on (step.ts), on the host and in his page's prediction alike, and the snapshot has the host's.
// Read by world.ts build(): no import of world.ts at run time here.
import type { PlayerState } from '../types';
import type { WorldDef } from '../world';
import { STEP } from './types';
import type { EscapeDef, Step, Zone } from './types';

/** What a snapshot carries of it (SneakState.escape): the STEP, and the finds taken (data.ts FOUND). */
export interface EscapeWire {
  step: Step;
  found: number;
}

export interface EscapeState extends EscapeWire {
  readonly def: EscapeDef;
}

/** A new world's, at the first step with nothing found; undefined on every other map. */
export const escapeOf = (def: WorldDef): EscapeState | undefined =>
  def.escape && { def: def.escape, step: STEP.CELL, found: 0 };

/** The escape of a world as a snapshot has it. */
export const takeEscape = (s: EscapeState | undefined, wire: EscapeWire | undefined): void => {
  if (s && wire) {
    [s.step, s.found] = [wire.step, wire.found];
  }
};

/** Whether his feet are in `z`. */
export const inZone = ({ min, max }: Zone, { x, y, z }: Pick<PlayerState, 'x' | 'y' | 'z'>) =>
  x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2];
