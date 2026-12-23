// A new squad bought during the match (the user, 2026-12-21: a side deployed with one squad of
// Scouts stayed at 3 fighters against 14, its bank of no use): while a side has fewer than
// MAX_SQUADS, its bank pays for one more at the requisition's price. Its fighters are benched ones
// of the room, loaded first (training.ts), then flown in by the dropship as a reinforcement is. A commander's page alone buys
// them: the AI commander (ai.ts) spends on its squads as before. No DOM (recruit.test.ts).
import type { Room } from '../room';
import { FLIGHT_TIME, MAX_SQUADS } from './data';
import type { Kinds } from './data';
import type { Shop } from './force';
import { FORMATIONS } from './formation';
import type { Squad } from './squads';
import { isCrew } from './vehicles/fleet';

/**
 * What a squad of `type` more costs a side that has `count`, those being loaded with them: its kind's full price (the generator
 * cuts reinforcements alone), Infinity with no slot left or for an unknown kind.
 */
export const recruitCost = (count: number, type: number, kinds: Kinds): number =>
  count < MAX_SQUADS && kinds[type] ? kinds[type].cost : Infinity;

export const createRecruits = (o: {
  room: Room;
  squads: () => Squad[];
  shops: () => readonly Shop[];
  /** Sends the squad's fighters by the dropship, `delay` seconds away (drops.ts). */
  send: (sq: Squad, pad: boolean, delay: number) => void;
}) => {
  /** A squad of `type`, paid and loaded, joins `team` (`pad`: landed on a flank it holds). Whether the room had the fighters. */
  const enlist = (team: number, type: number, pad: boolean): boolean => {
    const squads = o.squads();
    const { size, role } = o.shops()[team].kinds[type];
    const taken = new Set(squads.flatMap(s => s.ids));
    const bodies = o.room
      .players()
      .filter(p => p.info.team === team && !isCrew(p.info.id) && !taken.has(p.info.id))
      .slice(0, size);
    if (bodies.length < size) {
      return false;
    }
    for (const p of bodies) {
      p.info = { ...p.info, role };
    }
    const sq: Squad = {
      team,
      n: squads.filter(s => s.team === team).length,
      type,
      role,
      ids: bodies.map(p => p.info.id),
      command: { kind: 'hold', spots: new Map() },
      aggressive: true,
      formation: FORMATIONS[0],
    };
    squads.push(sq);
    o.room.roster();
    o.send(sq, pad, FLIGHT_TIME);
    return true;
  };
  return { enlist };
};
