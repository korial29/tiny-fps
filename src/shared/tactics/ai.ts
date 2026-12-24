// The AI commander at a seat (moved out of tactics.ts in multiplayer lot 2, 2026-12-21; the
// enemy commander's since lot 1): its look at the field every COMMAND_EVERY seconds and its buys
// every tick (commander.ts), for any seat of kind 'ai'. The squads, the bank and the drops are
// tactics.ts's, handed in. No DOM.
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { buying, command } from './commander';
import type { Shop } from './force';
import type { Loading } from './loading';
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
  /** The squads being loaded (training.ts). */
  training: Loading;
}) => {
  const { room, alive, goingTo } = o;
  /** Whether each side has had two squads on the field at once this match, by team. */
  const joined = [false, false];

  /** The commander of `team`'s look at the field: each of its squads toward its point. */
  const commandEnemy = (team: number) => {
    const points = o.points();
    const mine = o.squads().filter(s => s.team === team);
    const centres = mine.map(s => centreOf(s, alive));
    // The squad it starts with waits at the base for the first one bought (2026-12-24): sent out alone,
    // it met the other side's army by itself.
    joined[team] ||= centres.filter(c => c).length > 1;
    if (!joined[team]) {
      return;
    }
    const runners = room
      .players()
      .filter(p => !isCrew(p.info.id))
      .map(p => ({ team: p.info.team, ...p.state }));
    const to = command(team, points, runners, centres);
    mine.forEach((sq, k) => {
      const i = to[k];
      if (i !== undefined && goingTo.get(sq) !== i) {
        goingTo.set(sq, i);
        sq.command = { kind: 'move', at: points[i].at };
      }
    });
  };

  /**
   * The commander of `team`'s buys, every tick (the user, 2026-12-24): squads while it has a slot
   * and the points, at the same prices and loading as a person's (commander.ts buying()), landed on
   * a flank it holds, if any (reinforce.ts landsAt()).
   */
  const spendEnemy = (team: number) => {
    const { training } = o;
    const jobs = training.list(team);
    // A loading a person held before he left his seat to it goes on.
    for (const j of jobs.filter(j => j.paused)) {
      training.click(team, j.kind);
    }
    const { kinds } = o.shops()[team];
    const loading = jobs.map(j => j.kind);
    const has = [...o.squads().flatMap(s => (s.team === team ? [s.type] : [])), ...loading];
    const kind = buying(
      kinds.map((_, k) => has.filter(t => t === k).length),
      // One loading a kind: a second click would hold it.
      kinds.map((_, k) => (loading.includes(k) ? Infinity : training.price(team, k))),
      o.bank[team],
    );
    if (kind !== undefined) {
      training.click(team, kind, true);
    }
  };

  return {
    commandEnemy,
    spendEnemy,
    /** A new match. */
    fresh: () => joined.fill(false),
  };
};
