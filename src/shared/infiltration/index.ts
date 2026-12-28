// The infiltration (Rules.infiltration in mode 'assassination', docs/INFILTRATION.md; the user,
// 2026-12-28): one human alone, by night, against the officer and his guards in their fort. Red is
// the human, blue the garrison. One down of the officer wins, the third death or the clock loses.
// The light part: whether it is played, and the kits of guards who walk.
import { isAssassination } from '../assassination';
import type { Kit } from '../kit';
import type { Rules } from '../types';
import { BRISK, WALK } from './data';

export const isInfiltration = (rules: Pick<Rules, 'mode' | 'infiltration'>): boolean =>
  !!rules.infiltration && isAssassination(rules);

/** How a guard goes: his round's walk, a quicker one, or as his class runs. */
export type Pace = 'walk' | 'brisk' | 'run';

const kits = new WeakMap<Kit, Record<'walk' | 'brisk', Kit>>();

/** `kit` at `pace`: the run alone is held, never a route's jumps nor sprints. Built once a kit. */
export const pacedKit = (kit: Kit, pace: Pace): Kit => {
  if (pace === 'run') {
    return kit;
  }
  let out = kits.get(kit);
  if (!out) {
    out = {
      walk: { ...kit, run: Math.min(kit.run, WALK) },
      brisk: { ...kit, run: Math.min(kit.run, BRISK) },
    };
    kits.set(kit, out);
  }
  return out[pace];
};
