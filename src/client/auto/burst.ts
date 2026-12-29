// Times the machine: bursts of frames drawn one after the other, with no wait for the display, each
// burst timed to its real end on the GPU by reading a pixel back. Under vsync the GPU clocks down and
// its timer misleads: the old Auto grain was wrong by it (2026-12). No setting is chosen here.
import type { Costs } from './types';
import {
  AGREE,
  COLD,
  DOUBT_MS,
  FEW,
  LIMIT_MS,
  LONG_MS,
  MAX_MS,
  SLOW_MS,
  TEST_DOUBT_MS,
  TEST_MAX_MS,
  ULTRA_LEFT_MS,
  ULTRA_MS,
  ULTRA_TRY_MS,
  VIEWS,
  WARM_MS,
} from './data';

/** What a run needs of the machine: tests hand it a clock and frames of their own. */
export interface Bench {
  /** Draws view `i` at the quality set; false when nothing can be drawn. */
  draw: (i: number) => boolean;
  /** Waits until the GPU has drawn all it was given; false when its context is lost. */
  finish: () => boolean;
  /** Draws at the quality `q` from now on. */
  quality: (q: 'low' | 'high' | 'ultra') => void;
  /** ms. */
  now: () => number;
  /** How much dearer than here a frame is on the heaviest map (HEAVIER). */
  heavier: number;
  px: Costs['px'];
  /** The player's own test, given longer: TEST_MAX_MS. */
  test?: boolean;
}

export interface Timed {
  /** None when it came to nothing: a lost context, or MAX_MS reached first. */
  costs?: Costs;
  /** Every burst: the quality, its frames and ms a frame, as read here. */
  runs: [q: string, frames: number, ms: number][];
  /** All it took, ms. */
  took: number;
  /** The context was lost. */
  lost: boolean;
  /** Out of time on frames that were all over SLOW_MS: the machine's doing, not one stall's. */
  slow: boolean;
}

export const timeIt = ({ draw, finish, quality, now, heavier, px, test }: Bench): Timed => {
  const [most, doubt] = test ? [TEST_MAX_MS, TEST_DOUBT_MS] : [MAX_MS, DOUBT_MS];
  const from = now();
  const spent = () => now() - from;
  const runs: Timed['runs'] = [];
  let lost = false;
  const singles: number[] = [];
  /** `n` frames spread over the turn, ms a frame; none when they could not be drawn. */
  const burst = (n: number) => {
    const t = now();
    for (let i = 0; i < n; i++) {
      if (!draw(Math.floor((i * VIEWS) / n))) {
        return undefined;
      }
    }
    if (!finish()) {
      lost = true;
      return undefined;
    }
    return (now() - t) / n;
  };
  /**
   * What a frame costs at `q`: bursts for `warm` ms at the least, until two in a row agree, and for
   * `doubt` ms while they read over `over`. The least of them: another program on the GPU only adds.
   */
  const cost = (q: 'low' | 'high' | 'ultra', warm: number, over = Infinity) => {
    quality(q);
    const since = now();
    let guess: number | undefined;
    for (let i = 0; i < COLD; i++) {
      guess = burst(1);
      if (guess === undefined) {
        return undefined;
      }
      singles.push(guess);
      if (spent() > most) {
        return undefined;
      }
    }
    // The same views in every burst, or two of them would not compare.
    const n = guess! * VIEWS > LONG_MS ? FEW : VIEWS;
    let was: number | undefined;
    let best: number | undefined;
    for (;;) {
      // One that would end past the limit is not begun.
      if (spent() + n * (was ?? guess!) > most) {
        // One good burst is better than none.
        return best;
      }
      const ms = burst(n);
      if (ms === undefined) {
        return undefined;
      }
      runs.push([q, n, ms]);
      best = Math.min(ms, best ?? ms);
      const agree = was !== undefined && Math.abs(ms - was) <= AGREE * was;
      if (agree && now() - since >= (best > over ? doubt : warm)) {
        return best;
      }
      was = ms;
    }
  };
  const all = (): Costs | undefined => {
    const high = cost('high', WARM_MS, LIMIT_MS / heavier);
    if (high === undefined) {
      return undefined;
    }
    const ms: Costs['ms'] = { high: high * heavier };
    // Low only where there is time left for it: else the pixels' share is taken as the M2's (FIXED).
    const time = spent() + (COLD + FEW) * high <= most;
    if (ms.high > LIMIT_MS && px.low < px.high && time) {
      const low = cost('low', 0);
      ms.low = low && low * heavier;
    } else if (
      px.ultra !== undefined &&
      ms.high <= ULTRA_TRY_MS &&
      spent() + ULTRA_LEFT_MS <= most
    ) {
      const ultra = cost('ultra', 0, test ? ULTRA_MS / heavier : Infinity);
      ms.ultra = ultra && ultra * heavier;
    }
    return lost ? undefined : { ms, px };
  };
  const costs = all();
  const slow = !costs && singles.length >= COLD && Math.min(...singles) * heavier > SLOW_MS;
  return { ...(costs ? { costs } : {}), runs, took: spent(), lost, slow };
};
