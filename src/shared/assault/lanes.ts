// When each lane's barges set out and back off, in the round's ticks (docs/ASSAULT.md "The barges").
// A barge sets out with its wave, runs in, and lies aground with its ramp down until its last rider
// has got off (the user, 2026-12-22: "keep the barge's door open until everybody has got off"): the
// host alone decides that (room/barges.ts), so each lane's times go on the wire. Everything else, where a
// barge is, what it carries and how it is drawn and heard, follows from them and the clock.
import { TICK_HZ } from '../constants/core';
import { LEAD_TICKS, RUN_TICKS, WAVE_TICKS } from '.';
import { LINGER, SLOTS } from './data';
import { OFF } from './hull';

export const LINGER_TICKS = LINGER * TICK_HZ;
/** The least a barge lies aground, even an empty one: its ramp drops and rises again. */
export const OFF_TICKS = OFF * TICK_HZ;

/** Every time of a lane is a multiple of this many ticks: the wire counts in it (protocol/assault.ts). */
export const LANE_GRAIN = 6;

/** One lane's times: its last barge's setting out, its backing off, and the one before's. */
export interface LaneState {
  start: number;
  /** The tick it backs off, known LINGER seconds ahead; 0 while someone holds it aground, or it runs. */
  off: number;
  /** The tick the barge before it backed off, on its way out to sea still; 0 for none. */
  was: number;
  /** The client's own, not on the wire: the tick its next barge is due to set out, someone being down for it (play/due.ts). */
  next?: number;
}

/** The `start` of a lane no barge has sailed yet: later than any round's tick, as the wire holds it. */
export const IDLE = 0xffff;

/** A lane at a round's start: empty, until someone needs a barge (sentOn()). */
export const freshLane = (): LaneState => ({ start: IDLE, off: 0, was: 0 });

/** Whether the lane's last barge has backed off at `t`, or it had none: the next may set out. */
export const freeAt = (l: LaneState, t: number): boolean =>
  l.start === IDLE || (l.off > 0 && t >= l.off);

/** The barges `riders` attackers need. */
export const bargesFor = (riders: number): number => Math.ceil(riders / SLOTS.length);

/**
 * The lanes whose barge sets out at tick `t` for `riders` attackers to bring ashore: as many of the
 * free ones as they fill, none for nobody (the user, 2026-12-31: a barge comes and goes only when
 * someone respawns). The lane free the longest goes first: the client, which draws a barge coming before
 * it is sent, does not change its mind as another lane is freed, and the waves change lanes.
 */
export const sentOn = (lanes: readonly LaneState[], t: number, riders: number): number[] =>
  lanes
    .flatMap((l, k) => (freeAt(l, t) ? [k] : []))
    .sort((j, k) => lanes[j].off - lanes[k].off || j - k)
    .slice(0, bargesFor(riders));

/**
 * Ticks since the lane's barge set out at the round's tick `t` (RUN_TICKS and on: aground); undefined before,
 * and once it has backed off. The round's first barges, whose `start` is LEAD_TICKS, are at sea before it:
 * negative ticks, as no other barge is known before it sets out.
 */
export const runOf = (l: LaneState | undefined, t: number): number | undefined =>
  !l || (t < l.start && l.start !== LEAD_TICKS) || (l.off && t >= l.off) ? undefined : t - l.start;

/** When a barge set out at `start` and left by its last rider at `t` backs off. */
export const offAfter = (start: number, t: number): number =>
  Math.ceil(Math.max(t + LINGER_TICKS, start + RUN_TICKS + OFF_TICKS) / LANE_GRAIN) * LANE_GRAIN;

/** The `n` lanes at tick `t` with no one holding any: a wave each WAVE seconds. For views with no match (tools, tests). */
export const usualLanes = (n: number, t: number): LaneState[] => {
  const start = Math.max(0, Math.floor(t / WAVE_TICKS)) * WAVE_TICKS;
  const off = offAfter(start, 0);
  return Array.from({ length: n }, () => ({
    start,
    off: t >= start + RUN_TICKS ? off : 0,
    was: start ? off - WAVE_TICKS : 0,
  }));
};
