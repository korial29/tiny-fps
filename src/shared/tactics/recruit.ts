// A new squad bought during the match (the user, 2026-12-21: a side deployed with one squad of
// Scouts stayed at 3 fighters against 14, its bank of no use): while a side has fewer than
// MAX_SQUADS, its bank pays for one more at the requisition's price. Its fighters are benched ones
// of the room; they come by the dropship as a reinforcement does. A commander's page alone buys
// them: the AI commander (ai.ts) spends on its squads as before. No DOM (recruit.test.ts).
import type { Room } from '../room';
import { MAX_SQUADS } from './data';
import type { Kinds } from './data';
import type { Shop } from './force';
import { FORMATIONS } from './formation';
import type { Squad } from './squads';

/**
 * What a squad of `type` more costs a side that has `count`: its kind's full price (the generator
 * cuts reinforcements alone), Infinity with no slot left or for an unknown kind.
 */
export const recruitCost = (count: number, type: number, kinds: Kinds): number =>
  count < MAX_SQUADS && kinds[type] ? kinds[type].cost : Infinity;

export const createRecruits = (o: {
  room: Room;
  squads: () => Squad[];
  shops: () => readonly Shop[];
  bank: number[];
  /** Sends the squad's fighters by the dropship (drops.ts). */
  send: (sq: Squad, pad: boolean) => void;
}) => {
  /** Buys `team` a squad of `type` when its bank pays (`pad`: landed on a flank it holds). Whether it was bought. */
  const recruit = (team: number, type: number, pad = false): boolean => {
    const squads = o.squads();
    const mine = squads.filter(s => s.team === team);
    const { kinds } = o.shops()[team];
    const cost = recruitCost(mine.length, type, kinds);
    if (!(cost <= o.bank[team])) {
      return false;
    }
    const { size, role } = kinds[type];
    const taken = new Set(squads.flatMap(s => s.ids));
    const bodies = o.room
      .players()
      .filter(p => p.info.team === team && !taken.has(p.info.id))
      .slice(0, size);
    if (bodies.length < size) {
      return false;
    }
    for (const p of bodies) {
      p.info = { ...p.info, role };
    }
    const sq: Squad = {
      team,
      n: mine.length,
      type,
      role,
      ids: bodies.map(p => p.info.id),
      command: { kind: 'hold', spots: new Map() },
      aggressive: true,
      formation: FORMATIONS[0],
    };
    o.bank[team] -= cost;
    squads.push(sq);
    o.room.roster();
    o.send(sq, pad);
    return true;
  };
  return { recruit };
};
