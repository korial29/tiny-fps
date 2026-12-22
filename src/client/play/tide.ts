// The landing's clocks as the own player's client keeps them (assault/barge.ts): the round's tick
// his steps run at, and the smooth one the barge under him is drawn at. No DOM.
//
// The steps' clock is the snapshot's tick plus one a pending input, which the network's jitter
// moves by a tick or more either way, 22 cm of barge a tick: drawn from it, the deck and the eye
// jerked (the user, 2026-12-22). A rider's place on the deck does not hang on it, so both are drawn
// at a clock of their own, one tick a step, eased toward the steps' too slowly to be seen.
import { RUN_TICKS, bargeOff, bargeSpeed } from '../../shared/assault';
import { aboardAt, groundedAt } from '../../shared/assault/barge';
import type { Berth } from '../../shared/assault/barge';
import type { LaneState } from '../../shared/assault/lanes';
import type { AssaultDef } from '../../shared/assault/types';
import type { PlayerState } from '../../shared/types';

/** The share of the gap to the steps' clock made up a step, and the most of a tick: 9 mm of barge. */
const GAIN = 0.1;
const SLEW = 0.04;
/** Ticks of gap past which the drawn clock jumps: a new round, or a stall. */
const JUMP = 15;
/** Steps the body takes to ease from the drawn deck to where he is, over the side or off the ramp. */
const LET_GO = 12;
/**
 * Steps the barges take to ease from his clock to the snapshots' the others are drawn at, once he
 * is off; and how long after the grounding he keeps his (ticks), for theirs to have grounded too.
 */
const HAND_OVER = 60;
const AFTER = 45;

export interface Tide {
  /** The round's tick of the own player's next step; undefined off the landing. */
  readonly t: number | undefined;
  /** The lanes' times, the last snapshot's. */
  readonly lanes: readonly LaneState[];
  /** A snapshot at the round's tick `t`, the lanes' times with it, before the pending inputs are replayed; undefined off the landing. */
  reset(t: number | undefined, lanes?: readonly LaneState[]): void;
  /** One input stepped, live or replayed: the round goes on a tick. */
  next(): void;
  /** One live step's worth of drawn time, once `own` has taken it. */
  live(own: PlayerState | undefined): void;
  /**
   * How far to draw the own player from where his steps have him, on x and z, `alpha` of a step on,
   * and how much faster: the drawn barge may still run as his steps' has grounded, or not yet.
   */
  shift(alpha: number): [x: number, z: number, vx: number, vz: number];
  /** The tick to draw the barges at `alpha` of a step on, the snapshots' clock being at `seen`. */
  drawn(seen: number, alpha: number): number;
}

export const createTide = (def: AssaultDef | undefined): Tide => {
  let t: number | undefined;
  let lanes: readonly LaneState[] = [];
  /** The drawn clock, and the ticks it goes over the next step. */
  let clock: number | undefined;
  let rate = 1;
  /** The barge he is or was last on, how much of its drawn lag he takes, how much the barges keep his clock. */
  let on: Berth | undefined;
  let hold = 0;
  let keep = 0;
  let held = false;
  let kept = false;
  const left = (v: number, held: boolean, steps: number, alpha: number) =>
    held ? v : Math.max(0, v - alpha / steps);

  return {
    get t() {
      return t;
    },
    get lanes() {
      return lanes;
    },
    reset: (to, times = []) => {
      [t, lanes] = [def && to, times];
      if (t === undefined) {
        clock = undefined;
        [hold, keep] = [0, 0];
      }
    },
    next: () => {
      t = t === undefined ? undefined : t + 1;
    },
    live: own => {
      if (!def || t === undefined || !own) {
        return;
      }
      clock = clock === undefined ? t : clock + rate;
      if (Math.abs(t - clock) > JUMP) {
        clock = t;
      }
      rate = 1 + Math.max(-SLEW, Math.min(SLEW, (t - clock) * GAIN));
      const under = own.down
        ? undefined
        : (aboardAt(def, lanes, own, t) ?? groundedAt(def, lanes, own, t));
      // A barge off its sand since, he is long ashore.
      const since = on ? t - lanes[(under ?? on).k].start - RUN_TICKS : -1;
      const was = kept;
      kept = !!under && since < AFTER ? true : keep === 1 && since >= 0 && since < AFTER;
      keep = kept ? 1 : left(keep, was, HAND_OVER, 1);
      hold = under ? 1 : left(hold, held, LET_GO, 1);
      held = !!under;
      on = under ?? on;
    },
    shift: alpha => {
      const k = left(hold, held, LET_GO, alpha);
      if (!k || !on || t === undefined || clock === undefined) {
        return [0, 0, 0, 0];
      }
      const { lane } = on;
      const now = t - lanes[on.k].start;
      const ticks = now + alpha;
      const at = ticks + clock + rate * alpha - (t + alpha);
      const [ax, az] = bargeOff(lane, at);
      const [bx, bz] = bargeOff(lane, ticks);
      const [avx, avz] = bargeSpeed(lane, at);
      const [bvx, bvz] = bargeSpeed(lane, now);
      return [(ax - bx) * k, (az - bz) * k, held ? avx - bvx : 0, held ? avz - bvz : 0];
    },
    drawn: (seen, alpha) => {
      const k = left(keep, kept, HAND_OVER, alpha);
      if (!k || clock === undefined || Math.abs(clock - seen) > 4 * HAND_OVER) {
        return seen;
      }
      return seen + (Math.max(0, clock + rate * alpha) - seen) * k;
    },
  };
};
