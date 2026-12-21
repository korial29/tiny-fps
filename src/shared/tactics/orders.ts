// The orders a squad may be given (moved out of tactics.ts, 2026-12-21): each sets its command
// (squads.ts Command), its stance or its formation, and the fighters' orders are made afresh. No DOM.
import type { Vec3 } from '../nav';
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { nextFormation } from './formation';
import { landingAt } from './points';
import type { Point } from './points';
import type { Command, Squad } from './squads';

export const createOrders = (o: {
  room: Room;
  points: () => readonly Point[];
  alive: (id: number) => PlayerState | undefined;
  takeCover: (sq: Squad) => void;
  refresh: () => void;
}) => {
  const { alive, refresh } = o;
  /** Where an order lands: a control point clicked near is the point itself, else the nav's floor. */
  const landing = (hit: Vec3): Vec3 => landingAt(o.points(), o.room.world, hit);

  const give = (sq: Squad, c: Command) => {
    sq.command = c;
    refresh();
  };
  const move = (sq: Squad, at: Vec3, facing?: number) =>
    give(sq, facing === undefined ? { kind: 'move', at } : { kind: 'move', at, facing });
  /** The next formation for the squad (key F): its present order laid again. */
  const formation = (sq: Squad) => {
    sq.formation = nextFormation(sq.formation);
    refresh();
  };
  const hold = (sq: Squad, why: 'hold' | 'stop' = 'hold') => {
    const spots = new Map<number, Vec3>();
    for (const id of sq.ids) {
      const p = alive(id);
      if (p) {
        spots.set(id, [p.x, p.y, p.z]);
      }
    }
    give(sq, { kind: 'hold', spots, why });
  };
  /** Stop (key S): no more order, each holds where he stands and still fires at what he sees. */
  const stop = (sq: Squad) => hold(sq, 'stop');
  /** Cover (key C): each behind the obstacle nearest him from the threat (cover.ts). */
  const cover = (sq: Squad) => {
    o.takeCover(sq);
    refresh();
  };
  const attack = (sq: Squad, foe: number) => {
    const p = alive(foe);
    if (p) {
      give(sq, { kind: 'attack', at: [p.x, p.y, p.z], foe });
    }
  };
  const stance = (sq: Squad) => {
    sq.aggressive = !sq.aggressive;
    refresh();
  };

  return { landing, move, formation, hold, stop, cover, attack, stance };
};
