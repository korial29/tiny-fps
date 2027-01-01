// The Dictator's guards' code (index.ts), which only the maps they are met on load, and wait for before a match's first frame
// (play/entry.ts). The entry's code and the classes' chunk reach it through `guardsKit`, empty until then.
import type { WorldDef } from '../../shared/world';
import type { GuardsPart } from './index';

/** Their own code, once loadGuardsKit() is done; empty before, and on every other map. */
export const guardsKit: Partial<GuardsPart> = {};

/** Whether they are met on the map `def`: the caves' way out, the Dictator's palace. */
export const guarded = (def: Pick<WorldDef, 'caves' | 'scenery'>): boolean =>
  !!def.caves || def.scenery === 'palace';

/** Loads their chunk, fills `guardsKit` and gives it. */
export const loadGuardsKit = () =>
  import('./index').then(m => {
    m.lead();
    return Object.assign(guardsKit, m.part);
  });
