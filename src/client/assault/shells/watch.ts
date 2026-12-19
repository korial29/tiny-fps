// The shells as the snapshots tell them (Snapshot.assault.shell, issue #964): a shell newly
// announced, the one before it bursting once the round's clock passes its hit or the wire shows
// another, the craters of the round, all dropped at a new round. No DOM, no GL.
import { WARN_TICKS } from '../../../shared/assault/shells';
import { TICK_HZ } from '../../../shared/constants/core';
import type { AssaultState } from '../../../shared/types';
import { CRATERS } from './data';

export type Spot = NonNullable<AssaultState['shell']>;

/** What a snapshot brought: the shell newly announced, the one that burst. */
export interface Seen {
  come?: Spot;
  burst?: Spot;
}

export interface ShellWatch {
  /** The landing of the last snapshot at `now` (ms): what it brought. */
  see(a: AssaultState | undefined, now: number): Seen;
  /** The shell coming, and how far into its warning at `now` (ms), 0 to 1. */
  coming(now: number): [Spot, number] | undefined;
  /** The craters of this round, oldest first. */
  craters(): readonly Spot[];
}

export const createShellWatch = (): ShellWatch => {
  let round = 0;
  let come: Spot | undefined;
  /** When `come` was first seen (ms), and the share of its warning gone then. */
  let since = 0;
  let gone = 0;
  let pits: Spot[] = [];
  return {
    see(a, now) {
      if (!a || a.round !== round) {
        [round, come, pits] = [a?.round ?? 0, undefined, []];
      }
      if (!a) {
        return {};
      }
      const out: Seen = {};
      if (come && (a.t >= come.hit || a.shell?.hit !== come.hit)) {
        out.burst = come;
        pits = [...pits, come].slice(-CRATERS);
        come = undefined;
      }
      if (a.shell && !come && a.t < a.shell.hit) {
        come = out.come = a.shell;
        since = now;
        gone = Math.max(0, 1 - (a.shell.hit - a.t) / WARN_TICKS);
      }
      return out;
    },
    coming(now) {
      if (!come) {
        return undefined;
      }
      const k = gone + (now - since) / ((WARN_TICKS / TICK_HZ) * 1000);
      return [come, Math.max(0, Math.min(1, k))];
    },
    craters: () => pits,
  };
};
