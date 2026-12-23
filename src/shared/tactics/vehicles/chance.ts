// The last chance (the user, 2026-12-22): one free plane a side a match, the same for the AI
// commander and a person, won at the moment the enemy holds the majority of the points (all of
// them until 2026-12-23: it came too late, 2 or 3 fighters left) and the side has lost half its
// troops: its fighters up and those on their way in a drop, the crews apart, are LEFT at most of
// those it deployed. It comes by itself (fleet.ts grant()), and one of the side's squads is brought
// back with it for free (the user, 2026-12-23; drops.ts rally()). No DOM (chance.test.ts).
import { majority } from '../points';
import type { Point } from '../points';
import type { Squad } from '../squads';
import { LEFT } from './data';

/** Whether `team`, with `left()` fighters of the `start` it deployed, is due its last chance. */
export const cornered = (
  points: readonly Pick<Point, 'owner'>[],
  team: number,
  left: () => number,
  start: number,
): boolean => majority(points) === 1 - team && left() <= start * LEFT;

export const createChance = (o: {
  squads: () => readonly Squad[];
  points: () => readonly Point[];
  alive: (id: number) => unknown;
  /** The fighters on their way in a drop. */
  flying: () => readonly number[];
  /** Sends `team` its plane and its free squad, once a match. */
  grant: (team: number) => void;
}) => {
  /** The fighters each side deployed. */
  let start = [0, 0];
  const idsOf = (team: number) =>
    o
      .squads()
      .filter(s => s.team === team)
      .flatMap(s => s.ids);

  return {
    /** A new match, its squads made. */
    reset() {
      start = [0, 1].map(team => idsOf(team).length);
    },
    /** After the tick's points and drops. */
    tick() {
      for (const team of [0, 1]) {
        const left = () => {
          const flying = new Set(o.flying());
          return idsOf(team).filter(id => o.alive(id) || flying.has(id)).length;
        };
        if (cornered(o.points(), team, left, start[team])) {
          o.grant(team);
        }
      }
    },
  };
};
