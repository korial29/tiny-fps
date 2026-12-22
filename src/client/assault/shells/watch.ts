// The shells as the snapshots tell them (Snapshot.assault.shells, issue #964): each newly announced,
// several at once, each bursting once the round's clock passes its hit or the wire shows it no
// more, the craters of the round, all dropped at a new round. No DOM, no GL, and nothing made in a
// frame that brings no news.
import { WARN_TICKS } from '../../../shared/assault/shells';
import { TICK_HZ } from '../../../shared/constants/core';
import type { AssaultState } from '../../../shared/types';
import { CRATERS, CRATER_GO } from './data';

export type Spot = AssaultState['shells'][number];

/** What a snapshot brought: the shells newly announced, those that burst. */
export interface Seen {
  come: readonly Spot[];
  burst: readonly Spot[];
}

/** A shell coming: when it was first seen (ms) and the share of its warning gone then; `at` as drawn. */
interface Coming<T> {
  spot: Spot;
  since: number;
  gone: number;
  at: T;
}

/** A crater, and when a newer one put it out (ms; Infinity: it stays), which shrinks it away. */
interface Pit<T> {
  spot: Spot;
  at: T;
  out: number;
}

export interface ShellWatch<T> {
  /** The landing of the last snapshot at `now` (ms): what it brought. */
  see(a: AssaultState | undefined, now: number): Seen;
  /** Calls `each` for every shell coming, with how far into its warning it is at `now` (ms), 0 to 1. */
  coming(now: number, each: (spot: Spot, at: T, k: number) => void): void;
  /** Calls `each` for every crater of this round, oldest first, with its size at `now` (ms), 1 but for one going. */
  craters(now: number, each: (spot: Spot, at: T, size: number) => void): void;
}

const NEWS: Seen = { come: [], burst: [] };

/** `placed` works out once how a shell's spot is drawn: its mark's and its crater's place on the sand. */
export const createShellWatch = <T>(placed: (spot: Spot) => T): ShellWatch<T> => {
  let round = 0;
  let last: AssaultState | undefined;
  let coming: Coming<T>[] = [];
  let pits: Pit<T>[] = [];
  return {
    see(a, now) {
      if (a === last) {
        return NEWS;
      }
      last = a;
      if (!a || a.round !== round) {
        [round, coming, pits] = [a?.round ?? 0, [], []];
      }
      if (!a) {
        return NEWS;
      }
      const over = (c: Coming<T>) => a.t >= c.spot.hit || !a.shells.some(s => s.hit === c.spot.hit);
      const burst = coming.filter(over);
      const come = a.shells.filter(s => a.t < s.hit && !coming.some(c => c.spot.hit === s.hit));
      if (!burst.length && !come.length) {
        return NEWS;
      }
      coming = coming.filter(c => !over(c));
      for (const spot of come) {
        const gone = Math.max(0, 1 - (spot.hit - a.t) / WARN_TICKS);
        coming.push({ spot, since: now, gone, at: placed(spot) });
      }
      if (burst.length) {
        pits = pits.filter(p => now < p.out + CRATER_GO * 1000);
        pits.push(...burst.map(({ spot, at }) => ({ spot, at, out: Infinity })));
        // Past CRATERS, the oldest shrink away.
        const stay = pits.filter(p => p.out === Infinity);
        stay.slice(0, Math.max(0, stay.length - CRATERS)).forEach(p => (p.out = now));
      }
      return { come, burst: burst.map(c => c.spot) };
    },
    coming(now, each) {
      for (const { spot, since, gone, at } of coming) {
        const k = gone + (now - since) / ((WARN_TICKS / TICK_HZ) * 1000);
        each(spot, at, Math.max(0, Math.min(1, k)));
      }
    },
    craters(now, each) {
      for (const { spot, at, out } of pits) {
        const size = 1 - Math.max(0, now - out) / (CRATER_GO * 1000);
        if (size > 0) {
          each(spot, at, size);
        }
      }
    },
  };
};
