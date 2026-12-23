// The squads being loaded (loading.ts): loaded, a squad takes the dropship, so that it lands
// DROP_DELAY after the click, as when it was bought at once. Each loading keeps a squad slot. A
// commander's page alone loads them. No DOM (recruit.test.ts).
import type { Shop } from './force';
import { createLoading } from './loading';
import { recruitCost } from './recruit';
import type { Squad } from './squads';

export const createTraining = (o: {
  squads: () => readonly Squad[];
  shops: () => readonly Shop[];
  bank: number[];
  /** A squad of `kind` loaded: on the field by the dropship (recruit.ts). Whether it could be. */
  enlist: (team: number, kind: number, pad: boolean) => boolean;
}) =>
  createLoading({
    bank: o.bank,
    price(team, kind, jobs) {
      const taken = [...o.squads(), ...jobs].filter(s => s.team === team).length;
      return recruitCost(taken, kind, o.shops()[team].kinds);
    },
    enlist: j => o.enlist(j.team, j.kind, j.pad),
  });
