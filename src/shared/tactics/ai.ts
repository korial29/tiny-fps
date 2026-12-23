// The AI commander at a seat (moved out of tactics.ts in multiplayer lot 2, 2026-12-21; the
// enemy commander's since lot 1): its look at the field every COMMAND_EVERY seconds and its buys
// every tick (commander.ts), for any seat of kind 'ai'. The squads, the bank and the drops are
// tactics.ts's, handed in. No DOM.
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { command, reinforcing } from './commander';
import { reserveOf } from './force';
import type { Shop } from './force';
import type { Point } from './points';
import { centreOf } from './squads';
import type { Squad } from './squads';
import { isCrew } from './vehicles/fleet';

export const createAi = (o: {
  room: Room;
  squads: () => readonly Squad[];
  points: () => readonly Point[];
  shops: () => readonly Shop[];
  alive: (id: number) => PlayerState | undefined;
  bank: readonly number[];
  /** Each AI squad's point, so that the commander's orders do not start a march afresh. */
  goingTo: Map<Squad, number | undefined>;
  missing: (sq: Squad) => number[];
  priceOf: (sq: Squad) => number;
  buy: (sq: Squad, pad?: boolean) => boolean;
}) => {
  const { room, alive, bank, goingTo, missing, priceOf, buy } = o;

  /** The commander of `team`'s look at the field: each of its squads toward its point. */
  const commandEnemy = (team: number) => {
    const points = o.points();
    const mine = o.squads().filter(s => s.team === team);
    const runners = room
      .players()
      .filter(p => !isCrew(p.info.id))
      .map(p => ({ team: p.info.team, ...p.state }));
    const to = command(
      team,
      points,
      runners,
      mine.map(s => centreOf(s, alive)),
    );
    mine.forEach((sq, k) => {
      const i = to[k];
      if (i !== undefined && goingTo.get(sq) !== i) {
        goingTo.set(sq, i);
        sq.command = { kind: 'move', at: points[i].at };
      }
    });
  };

  const pick = (mine: readonly Squad[], team: number) =>
    reinforcing(
      mine.map(sq => ({ up: sq.ids.length - missing(sq).length, cost: priceOf(sq) })),
      bank[team],
      reserveOf(o.shops()[team].kinds),
    );

  /**
   * The commander of `team`'s buys, every tick (lot 4, 2026-12-20): a wiped squad, then its
   * weakest, reinforced as soon as it can pay (commander.ts reinforcing()), on a flank (A or C)
   * when it holds one, the one nearer the squad's goal (reinforce.ts landsAt()); as many as the
   * bank covers.
   */
  const spendEnemy = (team: number) => {
    const mine = o.squads().filter(s => s.team === team);
    for (let k = pick(mine, team); k !== undefined && buy(mine[k], true); k = pick(mine, team)) {
      // Bought: the next one, if the bank still covers it.
    }
  };

  return { commandEnemy, spendEnemy };
};
