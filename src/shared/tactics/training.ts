// The squads being loaded (the user, 2026-12-23, after Dune 2000's build icons): a click on a kind
// pays for a squad and loads it for TRAIN_TIME, a second click holds the loading and a third goes
// on, a cancel gives the points back. Loaded, it takes the dropship (FLIGHT_TIME), so that the squad
// lands DROP_DELAY after the click, as when it was bought at once. One loading a kind and side at
// most; each keeps a squad slot. A commander's page alone loads them. No DOM (training.test.ts).
import { TICK_HZ } from '../constants/core';
import { TRAIN_TIME } from './data';
import type { Shop } from './force';
import { recruitCost } from './recruit';
import type { Squad } from './squads';

/** A squad being loaded, as its commander's page shows it. */
export interface Training {
  /** Its kind's index in its side's kinds. */
  kind: number;
  /** How far it is loaded, 0 to 1. */
  share: number;
  paused: boolean;
}

interface Job {
  team: number;
  kind: number;
  /** Landed on a flank its side holds (Shift with the click). */
  pad: boolean;
  /** What was paid, given back on a cancel. */
  cost: number;
  ticks: number;
  paused: boolean;
}

export const createTraining = (o: {
  squads: () => readonly Squad[];
  shops: () => readonly Shop[];
  bank: number[];
  /** A squad of `kind` loaded: on the field by the dropship (recruit.ts). Whether it could be. */
  enlist: (team: number, kind: number, pad: boolean) => boolean;
}) => {
  let jobs: Job[] = [];
  const find = (team: number, kind: number) => jobs.find(j => j.team === team && j.kind === kind);
  const drop = (job: Job) => {
    jobs = jobs.filter(j => j !== job);
    o.bank[job.team] += job.cost;
  };
  return {
    /**
     * A click on `kind`: its loading starts when `team`'s bank pays for it and a slot is free, is
     * held when it runs, goes on when it is held. Whether anything changed.
     */
    click(team: number, kind: number, pad = false): boolean {
      const job = find(team, kind);
      if (job) {
        job.paused = !job.paused;
        return true;
      }
      const taken = [...o.squads(), ...jobs].filter(s => s.team === team).length;
      const cost = recruitCost(taken, kind, o.shops()[team].kinds);
      if (!(cost <= o.bank[team])) {
        return false;
      }
      o.bank[team] -= cost;
      jobs.push({ team, kind, pad, cost, ticks: 0, paused: false });
      return true;
    },
    /** The loading of `kind` given up, its points back. Whether there was one. */
    cancel(team: number, kind: number): boolean {
      const job = find(team, kind);
      if (job) {
        drop(job);
      }
      return !!job;
    },
    /** A tick of the match on: what is loaded leaves by the dropship (its points back if it cannot). */
    step() {
      for (const job of jobs) {
        if (job.paused || ++job.ticks < TRAIN_TIME * TICK_HZ) {
          continue;
        }
        if (o.enlist(job.team, job.kind, job.pad)) {
          jobs = jobs.filter(j => j !== job);
        } else {
          drop(job);
        }
      }
    },
    /** The loadings that run: like a drop under way, they keep a side with nobody up in the match. */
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
