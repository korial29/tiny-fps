// Assassination (mode 'assassination', the user, 2026-12-18): the red team attacks, the blue team
// guards its officer, one of its players drawn in gold with his health in view as a conquest
// champion is. Red wins the round once the officer is downed Rules.scoreLimit times, blue when the
// clock runs out; ordinary kills score nothing. The cheap part the client reads too: the officer's
// kit is the one part of the mode that a PlayerState feels (his health at most), and the client's
// prediction must use it as the host does.
import { modeOf } from '../mode';
import type { Kit } from '../kit';
import type { Rules } from '../types';
import { OFFICER_HP } from './data';

export const isAssassination = (rules: Pick<Rules, 'mode'>): boolean =>
  modeOf(rules.mode) === 'assassination';

const kits = new WeakMap<Kit, Kit>();

/** The kit of `kit`'s player while he is the officer: OFFICER_HP times its health, built once. */
export const officerKit = (kit: Kit): Kit => {
  let out = kits.get(kit);
  if (!out) {
    out = { ...kit, hp: Math.round(kit.hp * OFFICER_HP) };
    kits.set(kit, out);
  }
  return out;
};
