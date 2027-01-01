// The acts of a boss's move, one after another, each its ticks (jarl.ts, dread.ts).
import { ACT } from '../../../shared/boss/data';

/** An act of a move: what it is, its ticks; whether its end is told; how fast he walks (m/s) and turns (radians a second); the sweep's way back; his phase. */
export interface Beat {
  act: number;
  ticks: number;
  untold?: boolean;
  pace?: number;
  turn?: number;
  back?: boolean;
  phase?: number;
  /** Metres a leap goes. */
  far?: number;
  /** Cut short after so many of its ticks: the next act comes with its end still told further off. */
  cut?: number;
}
/** The ticks it is played for. */
export const lasts = (b: Beat): number => b.cut ?? b.ticks;
/** `act` for `ticks`. */
export const beat = (act: number, ticks: number, more: Partial<Beat> = {}): Beat => ({
  act,
  ticks,
  ...more,
});

/** The act of `beats` at the tick `k`, and the ticks into it. */
export const at = (beats: Beat[], k: number): [Beat, number] => {
  let from = 0;
  for (const b of beats) {
    if (k < from + lasts(b)) {
      return [b, k - from];
    }
    from += lasts(b);
  }
  const last = beats[beats.length - 1];
  return [last, last.ticks - 1];
};

/** `beats` at uneven intervals, `gaps` ticks of his fight's stance before, between and after: once alone is one slow swing, a sine to motion-report whatever the joints do (moves.ts, bosskneel). */
export const again = (beats: Beat[], ...gaps: number[]): Beat[] =>
  gaps.flatMap((g, i) => [beat(ACT.FIGHT, g), ...(i < gaps.length - 1 ? beats : [])]);
