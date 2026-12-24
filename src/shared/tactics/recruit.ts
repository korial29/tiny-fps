// A new squad bought during the match (the user, 2026-12-21: a side deployed with one squad of
// Scouts stayed at 3 fighters against 14, its bank of no use): while a side has fewer than
// MAX_SQUADS, its bank pays for one more at its kind's price. The one way to add troops since
// 2026-12-24 (the user, as in Dune 2000), a person's as the AI commander's. Its fighters are bodies
// of the room in no squad, loaded first (training.ts), then flown in by the dropship. No DOM
// (recruit.test.ts).
import type { Room } from '../room';
import { FLIGHT_TIME, GENERATOR_CUT, MAX_SQUADS } from './data';
import type { Kinds } from './data';
import { dressed } from './dress';
import type { Shop } from './force';
import { FORMATIONS } from './formation';
import type { Roll } from './roll';
import type { Squad } from './squads';
import { isCrew } from './vehicles/fleet';

/**
 * What a squad of `type` more costs a side that has `count`, those being loaded with them: its
 * kind's price, GENERATOR_CUT off with the generator held (`cheaper`; the user, 2026-12-24),
 * Infinity with no slot left or for an unknown kind.
 */
export const recruitCost = (count: number, type: number, kinds: Kinds, cheaper = false): number =>
  count < MAX_SQUADS && kinds[type]
    ? Math.round(kinds[type].cost * (cheaper ? 1 - GENERATOR_CUT : 1))
    : Infinity;

export const createRecruits = (o: {
  room: Room;
  squads: () => readonly Squad[];
  shops: () => readonly Shop[];
  roll: Roll;
  /** The bodies in no squad since the drop, or in a new one in flight: undrawn. */
  benched: () => Set<number>;
  /** Each seat's hero, by team. */
  heroes: () => readonly (number | undefined)[];
  /** Sends the squad's fighters by the dropship (drops.ts): bought, `delay` seconds away. */
  send: (sq: Squad, pad: boolean, delay: number) => void;
}) => {
  /**
   * A squad of `type` made for `team`, in no dropship yet: of the bodies benched since the drop
   * first, then of those fallen with a lost squad, a hero's last. Undefined: too few.
   */
  const raise = (team: number, type: number): Squad | undefined => {
    const { size, role, trait } = o.shops()[team].kinds[type];
    const taken = new Set(o.squads().flatMap(s => s.ids));
    const rank = (id: number) => (o.heroes().includes(id) ? 2 : o.benched().has(id) ? 0 : 1);
    const bodies = o.room
      .players()
      .filter(p => p.info.team === team && !isCrew(p.info.id) && !taken.has(p.info.id))
      .sort((a, b) => rank(a.info.id) - rank(b.info.id))
      .slice(0, size);
    if (bodies.length < size) {
      return undefined;
    }
    for (const p of bodies) {
      p.info = dressed(p.info, role, trait);
      // Undrawn till it lands, where it fell too.
      o.benched().add(p.info.id);
    }
    const sq: Squad = {
      team,
      ...o.roll.place(team),
      type,
      role,
      ids: bodies.map(p => p.info.id),
      command: { kind: 'hold', spots: new Map() },
      aggressive: true,
      formation: FORMATIONS[0],
    };
    o.roll.join(sq);
    o.room.roster();
    return sq;
  };
  return {
    raise,
    /** A squad of `type`, paid and loaded, joins `team` (`pad`: landed on a flank it holds). Whether the room had the fighters. */
    enlist(team: number, type: number, pad: boolean): boolean {
      const sq = raise(team, type);
      if (sq) {
        o.send(sq, pad, FLIGHT_TIME);
      }
      return !!sq;
    },
  };
};
