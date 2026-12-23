// An ordered bot that stops getting closer to its goal (lot 1d, 2026-12-20, the tactics page,
// demo/rts/): a block on its way that the mesh's leg runs through held a squad 10 to 25 s on its
// spawn roof. Under an order only (Sight.order): a bot without one plays as before. Pure.
import { TICK_HZ } from '../constants/core';
import type { Vec3 } from '../nav';
import { flat } from './geometry';

/** Ticks without GAIN metres closer to the goal that count as stuck. */
export const STUCK = 2 * TICK_HZ;
/** Metres closer to the goal that count as progress. */
export const GAIN = 1;
/** Metres from the goal, as the crow flies, under which the bot is there, holding: never stuck. */
export const THERE = 3;
/** Metres the goal may move before the count starts afresh (a new order, a new spot). */
export const MOVED = 4;
/** Metres to the side of its way a detour point lies, the nearest first. */
export const DETOURS = [5, 4, 6] as const;
/** Metres from the detour point at which it is reached. */
export const REACHED = 1.5;

/**
 * What a stuck ordered bot does: the first time, it plans its way afresh ('replan', the shortest from
 * where it is, by another route once a detour did not help); the second time in a row, it walks to a point DETOURS to the side ('detour') and goes on
 * with its way from there. 'new': a new goal, the count starts afresh.
 */
export type Unstuck = 'go' | 'new' | 'replan' | 'detour';

export class Unstick {
  /** Stuck windows in a row, without progress between them. */
  fails = 0;
  /** Detours taken: each goes to the other side from the last. */
  detours = 0;
  /** The point to the side it walks to. */
  detour?: Vec3;
  /** The tick it gives the detour up. */
  private till = 0;
  private aim?: Vec3;
  private best = Infinity;
  private since = 0;
  private planned = 0;
  /** The way left where it was last stuck: only progress past it clears the fails. */
  private mark = Infinity;

  /**
   * One think of a bot at `at` going to `goal` at tick `t`, `left` metres along its way from it
   * (its way may first lead off from the goal: a run-up, a roof's way down); `busy` while it fights
   * or is off the floor; `planned` the tick its way was planned (a new way starts the count afresh).
   */
  step(at: Vec3, left: number, goal: Vec3, t: number, busy: boolean, planned = 0): Unstuck {
    if (planned !== this.planned) {
      this.planned = planned;
      this.restart(left, goal, t);
    }
    if (this.detour) {
      if (flat(at[0], at[2], this.detour[0], this.detour[2]) < REACHED || t > this.till) {
        this.detour = undefined;
        this.restart(left, goal, t);
        return 'go';
      }
      return 'go';
    }
    const d = left;
    if (!this.aim || flat(goal[0], goal[2], this.aim[0], this.aim[2]) > MOVED) {
      this.fails = 0;
      this.mark = Infinity;
      this.restart(d, goal, t);
      return 'new';
    }
    const gained = d < this.best - GAIN;
    if (busy || flat(at[0], at[2], goal[0], goal[2]) < THERE || gained) {
      if (gained && !busy && d < this.mark - GAIN) {
        this.fails = 0;
        this.mark = Infinity;
      }
      this.restart(d, goal, t);
      return 'go';
    }
    if (t - this.since < STUCK) {
      return 'go';
    }
    this.fails++;
    this.mark = d;
    this.restart(d, goal, t);
    return this.fails >= 2 ? 'detour' : 'replan';
  }

  /** Walks to `p` till it is reached or STUCK ticks pass: the count waits meanwhile. */
  aside(p: Vec3, t: number): void {
    this.detour = p;
    this.detours++;
    this.till = t + STUCK;
    this.fails = 0;
    this.mark = Infinity;
  }

  private restart(left: number, goal: Vec3, t: number): void {
    this.aim = goal;
    this.best = left;
    this.since = t;
  }
}

/**
 * The detour points beside a bot at `at` stuck on its way to `goal`, nearest first, each side in
 * turn (`side` 1 or -1 first): square to the line to the goal.
 */
export const asides = (at: Vec3, goal: Vec3, side: number): Vec3[] => {
  const dx = goal[0] - at[0];
  const dz = goal[2] - at[2];
  const n = Math.hypot(dx, dz) || 1;
  const [sx, sz] = [-dz / n, dx / n];
  return DETOURS.flatMap(r =>
    [side, -side].map((k): Vec3 => [at[0] + sx * r * k, at[1], at[2] + sz * r * k]),
  );
};
