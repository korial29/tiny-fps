// The orders a squad may be given (moved out of tactics.ts, 2026-12-21): each sets its command
// (squads.ts Command), its stance or its formation, and the fighters' orders are made afresh. No DOM.
import { ashore, navOf } from '../nav';
import type { Vec3 } from '../nav';
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { RETREAT_MIN } from './data';
import { nextFormation } from './formation';
import type { Formation } from './formation';
import { landingAt } from './points';
import type { Point } from './points';
import { landingOf } from './reinforce';
import { centreOf } from './squads';
import type { Seat, SeatOrder } from './seats';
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
  /**
   * Formation `to` for the squad (the next one when unset, key F): its present order laid again, a
   * squad that holds taking it round where it stands, facing its leader's way.
   */
  const formation = (sq: Squad, to: Formation = nextFormation(sq.formation)) => {
    sq.formation = to;
    const middle = centreOf(sq, alive);
    if (sq.command.kind === 'hold' && middle) {
      const facing = sq.ids.map(alive).find(p => p)!.yaw;
      const at = ashore(navOf(o.room.world), o.room.world, middle) ?? middle;
      sq.command = { kind: 'move', at, facing, why: 'form' };
    }
    refresh();
  };
  /**
   * Retreat (key X): back to the nearest of its side's landing zone and the points it holds, those
   * within RETREAT_MIN left out (a squad on a point under attack leaves it).
   */
  const retreat = (sq: Squad) => {
    const middle = centreOf(sq, alive);
    if (!middle) {
      return;
    }
    const far = (at: Vec3) => Math.hypot(at[0] - middle[0], at[2] - middle[2]);
    const held = o.points().filter(p => p.owner === sq.team && far(p.at) > RETREAT_MIN);
    const at = [landingOf(o.room.world, sq.team), ...held.map(p => p.at)].reduce((a, b) =>
      far(b) < far(a) ? b : a,
    );
    give(sq, { kind: 'move', at, why: 'retreat' });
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
  /** Aggressive or not (`on`), or the other stance (key V). */
  const stance = (sq: Squad, on = !sq.aggressive) => {
    sq.aggressive = on;
    refresh();
  };

  return { landing, move, formation, hold, stop, cover, retreat, attack, stance };
};

/** The orders of the two seats over their squads, as the room receives them. */
export const createSeatOrders = (o: {
  orders: ReturnType<typeof createOrders>;
  seats: () => readonly Seat[];
  squads: () => readonly Squad[];
  byId: () => ReadonlyMap<number, { info: { team: number } }>;
  sees: (team: number, id: number) => boolean;
  alive: (id: number) => PlayerState | undefined;
  buy: (sq: Squad, pad?: boolean) => boolean;
}) => {
  const { move, formation, hold, stop, cover, retreat, attack, stance } = o.orders;
  /**
   * Seat `seat`'s order `c` to its squad `n` (Squad.n), as a room receives it: refused (false) for
   * a squad of another side, a seat the AI plays, or an attack on a fighter of its own side or in
   * its fog. Whether it was given (a buy: bought).
   */
  return (seat: number, n: number, c: SeatOrder): boolean => {
    const sq = o.squads().find(q => q.team === seat && q.n === n);
    if (!sq || o.seats()[seat]?.kind !== 'human') {
      return false;
    }
    switch (c.kind) {
      case 'move':
        move(sq, c.at, c.facing);
        return true;
      case 'attack':
        if (o.byId().get(c.foe)?.info.team === seat || !o.sees(seat, c.foe) || !o.alive(c.foe)) {
          return false;
        }
        attack(sq, c.foe);
        return true;
      case 'buy':
        return o.buy(sq, c.pad ?? false);
      case 'formation':
        formation(sq, c.to);
        return true;
      case 'stance':
        stance(sq, c.aggressive);
        return true;
      default:
        ({ hold, stop, cover, retreat })[c.kind](sq);
        return true;
    }
  };
};
