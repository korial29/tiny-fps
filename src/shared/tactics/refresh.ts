// The fighters' orders from their squads' commands (moved out of tactics.ts, 2026-12-22), afresh
// every REFRESH ticks and at each command, and which squads hold the high ground. No DOM.
import type { Bot } from '../bot/index';
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { holdsHigh } from './height';
import type { Point } from './points';
import { ordersOf, staged } from './squads';
import type { Command, Squad } from './squads';
import type { Garage } from './vehicles/garage';

export const createRefresh = (o: {
  room: Room;
  squads: () => readonly Squad[];
  points: () => readonly Point[];
  alive: (id: number) => PlayerState | undefined;
  /** The hero `sq` follows while he is played by hand (heroes.ts). */
  leadOf: (sq: Squad) => number | undefined;
  botOf: (id: number) => Bot | undefined;
  garage: Garage;
}) => {
  const { room, alive, garage } = o;
  /** The commands whose squad has regrouped short of its point (squads.ts staged()). */
  const grouped = new WeakSet<Command>();
  /** The squads most of whose fighters up hold the high ground over their enemy, at the last refresh. */
  let high = new Set<Squad>();

  const lookHigh = () => {
    const foeOf = (id: number) => o.botOf(id)?.view().foe ?? -1;
    high = new Set(
      o.squads().filter(sq =>
        holdsHigh(
          sq.ids.flatMap(id => {
            const p = alive(id);
            const q = p && alive(foeOf(id));
            return p ? [{ y: p.y, ...(q ? { foeY: q.y } : {}) }] : [];
          }),
        ),
      ),
    );
  };

  return {
    /** The fighters' orders afresh from their squads' commands. */
    refresh() {
      room.orders.clear();
      garage.fleet?.orders(room.orders);
      for (const sq of o.squads()) {
        garage.chase(sq);
        const lead = o.leadOf(sq);
        const s: Squad =
          lead !== undefined
            ? { ...sq, command: { kind: 'follow', lead } }
            : { ...sq, command: staged(sq, alive, o.points(), grouped) };
        // Every order lends the high-ground bonus (src/shared/bot/height/, lot 4).
        for (const [id, order] of ordersOf(room.world, s, alive, lead)) {
          room.orders.set(id, { ...order, high: true });
        }
      }
      lookHigh();
    },
    /** Whether most of `sq`'s fighters up hold the high ground over their enemy (height.ts). */
    high: (sq: Squad) => high.has(sq),
  };
};
