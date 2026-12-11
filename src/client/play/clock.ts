// The host's clock as the client sees it: the others are drawn on the host's timeline, not on the
// times the snapshots happened to arrive at, so that the network's jitter (Wi-Fi, a TCP resend, the
// proxy, a burst of host ticks) does not show as their stutter. No DOM.
//
// A snapshot's host time is its tick, unwrapped off the u16 circle, times a step. The offset of the
// local clock (performance.now()) over it is the packet's delay plus a constant; the least-delayed
// packet is the truest. The estimate is the lowest offset of the last one to two seconds (two
// buckets of BUCKET ms): a late packet never raises it. It follows a lower one at once (the draw
// skips that much ahead, once), and creeps up to a higher floor at CREEP (the drawn time runs that
// much slower, never back), unless the floor rose by more than RESET (a slower route, for good: a
// whole bucket came late), which it takes at once. A tick that does not fit the time it arrived
// after (the host restarted its count, a new map) carries the timeline on at the arrival gap.
import { TICK_HZ } from '../../shared/constants/core';

const STEP = 1000 / TICK_HZ;
/** The buckets the floor is the lowest of (ms of arrival time): it forgets a packet after 1 to 2 s. */
const BUCKET = 1000;
/** How fast the estimate rises to a higher floor: ms per ms, so the drawn time runs 1 % slow. */
const CREEP = 0.01;
/** A rise of the floor taken at once (ms), lest the drawn time run past the last snapshot. */
const RESET = 50;
/** A tick further than this (ms) from the time it arrived after is a new count, not the next. */
const JUMP = 1000;

export interface HostClock {
  /** A snapshot of host tick `tick` received at `now` (ms, local): its host time (ms, unwrapped). */
  sample(tick: number, now: number): number;
  /** The host time (ms) at the local time `now`, as the least-delayed snapshots tell it. */
  host(now: number): number;
}

export const createHostClock = (): HostClock => {
  let started = false;
  let tick = 0;
  let host = 0;
  let last = 0;
  /** The offset (local minus host, ms) the draw uses, and the floors of the two buckets. */
  let off = 0;
  let prev = 0;
  let cur = 0;
  let since = 0;
  return {
    sample(t, now) {
      if (!started) {
        [started, tick, host, last, since] = [true, t, t * STEP, now, now];
        off = prev = cur = now - host;
        return host;
      }
      const d = ((((t - tick) & 0xffff) + 0x8000) & 0xffff) - 0x8000;
      const gap = now - last;
      host += d > 0 && Math.abs(d * STEP - gap) < JUMP ? d * STEP : Math.max(gap, STEP);
      [tick, last] = [t, now];
      const o = now - host;
      if (now - since >= BUCKET) {
        [prev, cur, since] = [cur, o, now];
      }
      cur = Math.min(cur, o);
      const floor = Math.min(prev, cur);
      off = floor < off || floor - off > RESET ? floor : Math.min(floor, off + CREEP * gap);
      return host;
    },
    host: now => now - off,
  };
};
