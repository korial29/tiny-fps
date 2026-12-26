// A cut that a guard has blocked (the user, 2026-12-26; combat/fend.ts), as drawn: the blade stops
// where it meets the other one, springs back up its own way a little, and comes home over what is
// left of the swing, into the guard or into the link of the next cut. The swing's timer goes on.
import { CUTS } from '../../shared/constants/blade';
import { clamp } from '../../shared/maths/clamp';
import { ease } from '../shape/ease';

export interface Stop {
  /** The share of the swing it took effect at, Infinity while the cut drawn has yet to meet the guard. */
  from: number;
}
/** What of a flow (flow.ts) a stop needs. */
interface Stopped {
  cut: number;
  prog: number;
  stop?: Stop;
}

/** The blades meet this share of the swing before the strike's tick, the blade halfway down. */
const BEFORE = 0.018;
/** The blade springs back to this share of the swing before the meeting, or, told of late, back by LATE at most. */
const [SPRING, LATE] = [0.022, 0.13];
/** The shares of the swing it stops and springs back over, and after which it starts home. */
const [SNAP, REST] = [0.075, 0.08];
/** The steel's shudder in his hands: shares of the swing, how fast it goes and how fast it dies. */
const SHUDDER = [0.007, 95, 13];
/** The share of the unblocked cut's own way home that it joins. */
const HOME = 0.86;
/** The seen cut this far past its meeting is not the one told of, but the one before it. */
const PAST = 0.25;

/** Struck, it stops at once and settles after. */
const hard = (u: number) => 1 - (1 - clamp(u)) ** 3;
const meets = (cut: number) => CUTS[cut].strike / CUTS[cut].ticks - BEFORE;

/** The cut `f` is in is blocked; `late`: he is drawn behind the word of it, which may come first. */
export const block = (f: Stopped, late = false): void => {
  if (f.prog < 0) {
    return;
  }
  const past = f.prog - meets(f.cut);
  f.stop = { from: past < 0 || (late && past > PAST) ? Infinity : f.prog };
};

/** The stop as the cut `f` is in goes on to `prog`. */
export const stopOn = (f: Stopped, prog: number): void => {
  const at = meets(f.cut);
  if (f.stop?.from === Infinity && f.prog < at && prog >= at) {
    f.stop.from = at;
  }
};

/** What the cut draws at `prog` (`track`), through the stop: a joint ahead of the hands or behind them stays so. */
export const through = (
  f: Stopped | undefined,
  prog: number,
  track: (prog: number) => number[],
): number[] => {
  const from = f?.stop?.from ?? Infinity;
  if (!f || prog < 0 || f.prog < from) {
    return track(prog);
  }
  const x = f.prog - from;
  const ring = SHUDDER[0] * Math.sin(SHUDDER[1] * x) * Math.exp(-SHUDDER[2] * x);
  const held = Math.max(meets(f.cut) - SPRING, from - LATE) + ring + prog - f.prog;
  const back = ease((x - REST) / (1 - from - REST));
  const a = track(clamp(prog + (held - prog) * hard(x / SNAP)));
  if (back <= 0) {
    return a;
  }
  // A track may write its answer in one array of its own.
  const was = a.slice();
  const b = track(clamp(HOME + ((1 - HOME) * (prog - from)) / (1 - from)));
  return was.map((v, i) => v + (b[i] - v) * back);
};
