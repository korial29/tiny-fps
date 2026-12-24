// The squads being loaded (loading.ts): loaded, a squad takes the dropship, so that it lands
// DROP_DELAY after the click, as when it was bought at once. Each loading keeps a squad slot. A
// person's and the AI commander's (ai.ts) alike. No DOM (recruit.test.ts).
import type { Shop } from './force';
import { createLoading } from './loading';
import type { Loading } from './loading';
import { recruitCost } from './recruit';
import type { Squad } from './squads';

export const createTraining = (o: {
  squads: () => readonly Squad[];
  shops: () => readonly Shop[];
  bank: number[];
  /** Whether `team` holds the generator: its squads cost less. */
  generator: (team: number) => boolean;
  /** A squad of `kind` loaded: on the field by the dropship (recruit.ts). Whether it could be. */
  enlist: (team: number, kind: number, pad: boolean) => boolean;
}): Loading =>
  createLoading({
    bank: o.bank,
    price(team, kind, jobs) {
      const taken = [...o.squads(), ...jobs].filter(s => s.team === team).length;
      return recruitCost(taken, kind, o.shops()[team].kinds, o.generator(team));
    },
    enlist: j => o.enlist(j.team, j.kind, j.pad),
  });
