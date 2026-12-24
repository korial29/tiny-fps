// What a side buys during the match is loaded first (the user, 2026-12-23, after Dune 2000's build
// icons): a click on a kind pays for it and loads it for TRAIN_TIME, a second click holds the
// loading and a third goes on, a cancel gives back what was paid. Loaded, it is on its way for
// FLIGHT_TIME, so that it arrives DROP_DELAY after the click. One loading a kind and side at most.
// The squads' (training.ts) and the vehicles' (vehicles/garage.ts). No DOM (recruit.test.ts,
// vehicles/loading.test.ts).
import { TICK_HZ } from '../constants/core';
import { TRAIN_TIME } from './data';

/** A squad or a vehicle being loaded, as its commander's page shows it. */
export interface Training {
  /** Its kind's index in its side's kinds. */
  kind: number;
  /** How far it is loaded, 0 to 1. */
  share: number;
  paused: boolean;
}

export interface Job {
  team: number;
  kind: number;
  /** Landed on a flank its side holds (Shift with the click). */
  pad: boolean;
  /** What was paid, given back on a cancel. */
  cost: number;
  ticks: number;
  paused: boolean;
}

export const createLoading = (o: {
  bank: number[];
  /** What one more of `kind` costs `team` beside its loadings `jobs`: Infinity when it can have none. */
  price: (team: number, kind: number, jobs: readonly Job[]) => number;
  /** A loading starts (its place kept). */
  begin?: (job: Job) => void;
  /** Loaded: sent on its way. Whether it could be. */
  enlist: (job: Job) => boolean;
  /** Given up (its place freed). */
  end?: (job: Job) => void;
}) => {
  let jobs: Job[] = [];
  const find = (team: number, kind: number) => jobs.find(j => j.team === team && j.kind === kind);
  const drop = (job: Job) => {
    jobs = jobs.filter(j => j !== job);
    o.bank[job.team] += job.cost;
    o.end?.(job);
  };
  return {
    /**
     * A click on `kind`: its loading starts when `team`'s bank pays for it and it has the place, is
     * held when it runs, goes on when it is held. Whether anything changed.
     */
    click(team: number, kind: number, pad = false): boolean {
      const held = find(team, kind);
      if (held) {
        held.paused = !held.paused;
        return true;
      }
      const cost = o.price(team, kind, jobs);
      if (!(cost <= o.bank[team])) {
        return false;
      }
      o.bank[team] -= cost;
      const job: Job = { team, kind, pad, cost, ticks: 0, paused: false };
      jobs.push(job);
      o.begin?.(job);
      return true;
    },
    /** What a loading of `kind` started now costs `team`: Infinity when it can have none. */
    price: (team: number, kind: number): number => o.price(team, kind, jobs),
    /** The loading of `kind` given up, its points back. Whether there was one. */
    cancel(team: number, kind: number): boolean {
      const job = find(team, kind);
      if (job) {
        drop(job);
      }
      return !!job;
    },
    /** A tick of the match on: what is loaded leaves (its points back if it cannot). */
    step() {
      for (const job of jobs) {
        if (job.paused || ++job.ticks < TRAIN_TIME * TICK_HZ) {
          continue;
        }
        if (o.enlist(job)) {
          jobs = jobs.filter(j => j !== job);
        } else {
          drop(job);
        }
      }
    },
    /** The loadings that run: a jeep's keeps a side with nobody up in the match (vehicles/garage.ts living()). */
    running: (): readonly { team: number }[] => jobs.filter(j => !j.paused),
    list: (team: number): Training[] =>
      jobs
        .filter(j => j.team === team)
        .map(j => ({ kind: j.kind, share: j.ticks / (TRAIN_TIME * TICK_HZ), paused: j.paused })),
    reset() {
      jobs = [];
    },
  };
};

export type Loading = ReturnType<typeof createLoading>;
