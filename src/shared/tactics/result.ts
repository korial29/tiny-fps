// How a tactics match ends (moved out of tactics.ts, 2026-12-20): the end screen's account of it
// (board.ts), and what a page that mounts the tactics (mount.ts) is told of it, for its side. Pure,
// no DOM (result.test.ts).
import type { Kinds } from './data';
import type { Loss } from './roll';
import type { Squad } from './squads';

/** How a match ended (the end screen, board.ts). */
export interface Result {
  /** The winning team, or -1 for a draw. */
  winner: number;
  /**
   * The majority held WIN_HOLD seconds, a side wiped out (points.ts wipedOf()), or the clock ran out.
   */
  reason: 'points' | 'wipe' | 'time';
  /** Seconds the match lasted. */
  seconds: number;
  squads: {
    team: number;
    n: number;
    type: number;
    /** Its kind's name (data.ts SquadKind). */
    name: string;
    up: number;
    of: number;
    kills: number;
  }[];
  /** The squads each side bought during the match. */
  bought: number[];
  /** Each side's vehicles, where the map has any: jeeps bought, vehicles lost (its last chance's plane too), and their crews' kills. */
  vehicles?: { bought: number; lost: number; kills: number }[];
}

/**
 * The match's end as it stands at its last tick: `winner` the side that held the points or, with
 * `wiped`, the one left standing (-1: a draw on a wipe, else the clock ran out and `byTime`
 * decides), each squad's survivors (`up`) and kills, those `lost` on the way too.
 */
export const resultOf = (o: {
  winner: number;
  wiped: boolean;
  byTime: number;
  seconds: number;
  squads: readonly Squad[];
  kinds: readonly Kinds[];
  up: (id: number) => boolean;
  kills: (sq: Squad) => number;
  lost: readonly Loss[];
  bought: readonly number[];
  vehicles?: Result['vehicles'];
}): Result => ({
  winner: o.winner >= 0 ? o.winner : o.byTime,
  reason: o.wiped ? 'wipe' : o.winner < 0 ? 'time' : 'points',
  seconds: o.seconds,
  // A lost squad's bodies may be another's since: nobody of it is up.
  squads: [
    ...o.lost.map(l => ({ ...l, up: 0 })),
    ...o.squads.map(squad => ({
      squad,
      kills: o.kills(squad),
      up: squad.ids.filter(o.up).length,
    })),
  ]
    .sort((a, b) => a.squad.n - b.squad.n || a.squad.wave - b.squad.wave)
    .map(({ squad: sq, kills, up }) => ({
      team: sq.team,
      n: sq.n,
      type: sq.type,
      name: o.kinds[sq.team][sq.type].name,
      up,
      of: sq.ids.length,
      kills,
    })),
  bought: [...o.bought],
  ...(o.vehicles ? { vehicles: o.vehicles } : {}),
});

/** What a page that mounts the tactics is told at the match's end (mount.ts on('end')). */
export interface TacticsResult {
  /** Whether the player's side won (false on a draw). */
  won: boolean;
  /** The winning team, or -1 for a draw. */
  winner: number;
  reason: Result['reason'];
  /** The player's squads lost on the way, or with nobody up at the end. */
  squadsLost: number;
  /** The times the hero went down. */
  heroDowns: number;
  /** Seconds the match lasted. */
  time: number;
  /** The end screen's whole account. */
  result: Result;
}

/** The end of `r` for the player on `side`, whose hero went down `heroDowns` times. */
export const endOf = (r: Result, side: number, heroDowns: number): TacticsResult => ({
  won: r.winner === side,
  winner: r.winner,
  reason: r.reason,
  squadsLost: r.squads.filter(q => q.team === side && q.up === 0).length,
  heroDowns,
  time: r.seconds,
  result: r,
});

/** A once-only end: on() listens, fire() tells them the first time alone. */
export const createEnd = () => {
  const cbs: ((r: TacticsResult) => void)[] = [];
  let done: TacticsResult | undefined;
  return {
    on(cb: (r: TacticsResult) => void) {
      cbs.push(cb);
    },
    fire(r: TacticsResult) {
      if (done) {
        return;
      }
      done = r;
      for (const cb of cbs) {
        cb(r);
      }
    },
    done: () => done,
  };
};
