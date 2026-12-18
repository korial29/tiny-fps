// Conquest test fixtures shared by src/client/conquest/state*.test.ts.
import { ROLE } from '../src/shared/kit';
import { NEIGHBOURS, TERRITORIES } from '../src/client/conquest/data';
import { attack, begin, record, targets } from '../src/client/conquest/state';
import type { Conquest } from '../src/client/conquest/types';

export const ids = (r: string) => TERRITORIES.filter(t => t.region == r).map(t => t.id);
export const count = (c: Conquest, who: number) =>
  Object.values(c.owners).filter(o => o == who).length;

/** Plays a lost attack on the first target, and returns the state after the enemy phase. */
export const lose = (c: Conquest) => record(attack(c, targets(c)[0]), false);

/** The first seed whose lost-attack enemy phase starts a defence of `kind`, with its conquest. */
export const seeded = (kind: string, make: (seed: number) => Conquest) => {
  for (let seed = 0; seed < 400; seed++) {
    const c = lose(make(seed));
    if (c.pending?.kind == kind) {
      return c;
    }
  }
  throw new Error(`no ${kind}`);
};

/** The player holds his region plus the neutral `extra`, taken last turn. */
export const withTaken = (seed: number, extra: string[]): Conquest => {
  const c = begin(ROLE.MARINE, 3, seed);
  for (const id of extra) {
    c.owners[id] = ROLE.MARINE;
    c.taken[id] = 0;
  }
  c.offered = NEIGHBOURS['cinder-roof'].filter(n => c.owners[n] != ROLE.MARINE).slice(0, 2);
  // The forecast drawn at begin() knew nothing of the taken land: the enemy phase draws its own.
  c.forecast = undefined;
  return c;
};
