// When the Dictator's fight's music changes variation (boss/data.ts): on the next bar line of the
// one playing, through the fill of the next. Seconds on the AudioContext's clock. No Web Audio.
import { BPM, FILL_OF, LEAD } from './data';
import type { PieceId, TuneId } from './data';

/** The seconds a bar lasts at `bpm`: four beats. */
export const barOf = (bpm: number) => 240 / bpm;

/**
 * The first bar line of a loop started at `t0` with bars of `bar` seconds that is at least `lead`
 * after `now`; `t0` itself while the loop has not started yet.
 */
export const nextBar = (now: number, t0: number, bar: number, lead = LEAD) =>
  t0 + Math.max(0, Math.ceil((now + lead - t0) / bar - 1e-9)) * bar;

/** A change of variation: the bar line it happens on, the fill played from there, and the next loop's start. */
export interface Switch {
  at: number;
  fill?: PieceId;
  start: number;
}

/** The change at `now` from the loop `from`, started at `t0`, to the variation `to`. */
export const plan = (now: number, from: TuneId, t0: number, to: TuneId): Switch => {
  const at = nextBar(now, t0, barOf(BPM[from]));
  const fill = FILL_OF[to];
  return { at, fill, start: at + (fill ? barOf(BPM[fill]) : 0) };
};
