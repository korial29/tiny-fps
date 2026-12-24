// The last chance (the user, 2026-12-22): one free plane a side a match, the same for the AI
// commander and a person, won at the moment the enemy holds the majority of the points (all of
// them until 2026-12-23: it came too late, 2 or 3 fighters left) and the side has lost half its
// troops: its fighters up and those on their way in a drop, the crews apart, are LEFT at most of
// the most it has had so this match, RAISED at least (the user, 2026-12-24: of those it deployed
// until then, but a side now starts with one squad and builds). It comes by itself (fleet.ts grant()), and a squad comes with
// it for free (the user, 2026-12-23; tactics.ts rally()). No DOM (chance.test.ts).
import { majority } from '../points';
import type { Point } from '../points';
import type { Squad } from '../squads';
import { LEFT, RAISED } from './data';

/** Whether `team`, with `left` fighters where it has had `peak` at most, is due its last chance. */
export const cornered = (
  points: readonly Pick<Point, 'owner'>[],
  team: number,
  left: number,
  peak: number,
): boolean => peak >= RAISED && left <= peak * LEFT && majority(points) === 1 - team;

export const createChance = (o: {
  squads: () => readonly Squad[];
  points: () => readonly Point[];
  alive: (id: number) => unknown;
  /** The fighters on their way in a drop. */
  flying: () => readonly number[];
  /** Sends `team` its plane and its free squad, once a match. */
  grant: (team: number) => void;
}) => {
  /** The most fighters each side has had up or in flight at once this match. */
  const peak = [0, 0];
  const idsOf = (team: number) =>
    o
      .squads()
      .filter(s => s.team === team)
      .flatMap(s => s.ids);

  return {
    /** A new match. */
    reset() {
      peak.fill(0);
    },
    /** After the tick's points and drops. */
    tick() {
      const flying = new Set(o.flying());
      for (const team of [0, 1]) {
        const left = idsOf(team).filter(id => o.alive(id) || flying.has(id)).length;
        peak[team] = Math.max(peak[team], left);
        if (cornered(o.points(), team, left, peak[team])) {
          o.grant(team);
        }
      }
    },
  };
};
