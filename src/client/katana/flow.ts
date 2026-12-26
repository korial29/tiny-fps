// How a cut flows into the next (the user, 2026-12-26: cuts that flow into each other): `chain`, the
// press for the next cut (shared/blade.ts chained()), comes at any time of the recovery. The blade
// then goes from where the cut leaves it into the next one's wind-up, not through the guard.
import { chained } from '../../shared/blade';
import type { PlayerState } from '../../shared/types';
import { CUTS } from '../../shared/constants/blade';
import { clamp } from '../../shared/maths/clamp';
import { ease } from '../shape/ease';
import { sinHash } from '../shape/sinhash';
import { stopOn } from './stop';
import type { Stop } from './stop';

/** Each row [share of the swing, values...] of a cut: from the guard and back to it, then out of the last cut's link and into the next one's. */
export interface Track {
  plain: number[][];
  into?: number[][];
  out: number[][];
}

/** A link's three poses: LEAD ticks before the hand-over, at it, and what the next cut's keys go on with. */
export interface Link {
  before: number[];
  at: number[];
}

export interface Flow {
  /** The cut last drawn, and how far through it: -1 for none. */
  cut: number;
  heavy: boolean;
  prog: number;
  /** How far the cut starts from the link and not the guard, and how far it ends in the next one's; and its rate a share of the swing. */
  from: number;
  to: number;
  rate: number;
  /** The cuts seen, the seed of each one's small differences. */
  n: number;
  /** What the hand-over left between what was drawn and the new cut's start (a cut held at its impact, a snapshot missed), worn off through the wind-up. */
  off: number[];
  /**
   * In a glory kill's execution (EXEC), to the end of its last cut, past the lock: its thrust and its
   * cut down keep the keys its poses were set on (keys.ts DEED), alone and as one, with no lead.
   */
  exec: boolean;
  /** The cut it was chained on, -1 for none. */
  before: number;
  /** Whether it is drawn as his own eyes see a plain cut (own/): his own katana, out of a lock's break. */
  own: boolean;
  /** The cut blocked by a guard (stop.ts): none otherwise. */
  stop?: Stop;
}
export const createFlow = (seed = 0): Flow => ({
  ...{ cut: 0, heavy: false, prog: -1, from: 0, to: 0, rate: 0, n: 13 * seed },
  off: [],
  exec: false,
  before: -1,
  own: false,
});

/** The ticks a link starts before the hand-over: as many for every cut, so that the blade keeps its speed through it. */
export const LEAD = 7;
/** How fast `to` follows the press, a share of the swing: nearly all in a quarter of it. */
const QUICK = 18;
/** The share of the swing by which a cut has forgotten where it came from. */
export const WORN = 0.22;

/** The share of the swing by which the ways in of two tracks are the same again, and from which their ways out part. */
export const [JOINED, PARTED] = [0.33, 0.42];

/** How much of the hand-over's leftover is still on at `prog`. */
export const leftover = (f: Flow | undefined, prog: number) =>
  f?.off.length ? 1 - ease(prog / WORN) : 0;

/** A step of `to` toward 1 (`on`) or 0 over `d` of the swing: critically damped, the same whatever the frames. */
const follow = (x: number, v: number, on: number, d: number): [number, number] => {
  const e = Math.exp(-QUICK * d);
  const [a, b] = [x - on, v + QUICK * (x - on)];
  return [clamp(on + (a + b * d) * e), (v - QUICK * b * d) * e];
};

/**
 * The flow a frame on: the cut of `p` drawn at `prog` (-1: none), the next asked for (`chain`) or not.
 * `drawn` gives every number drawn at a share of a cut, for the leftover of a hand-over.
 */
export const flowOn = (
  f: Flow,
  p: Pick<PlayerState, 'cut' | 'heavy' | 'chain' | 'exec'>,
  prog: number,
  drawn: (cut: number, prog: number, f: Flow) => number[],
) => {
  const cut = p.cut ?? 0;
  const deed = !!p.exec || (f.exec && prog >= 0 && prog >= f.prog - 0.25 && cut === f.cut);
  if (prog < 0 || deed) {
    [f.cut, f.heavy, f.prog, f.exec] = [cut, !!p.heavy, prog < 0 ? -1 : prog, deed];
    [f.from, f.to, f.rate, f.off] = [0, 0, 0, []];
    f.stop = undefined;
    return;
  }
  if (f.prog < 0) {
    [f.cut, f.heavy, f.prog, f.n, f.before] = [cut, !!p.heavy, prog, f.n + 1, -1];
  } else if (prog < f.prog - 0.25 || cut !== f.cut) {
    // Where it would be by now: a frame goes up to AHEAD ticks.
    const was = drawn(f.cut, Math.min(f.prog + AHEAD / CUTS[f.cut].ticks, 1), f);
    const flows = f.prog > PARTED && chained(f.cut) === cut;
    f.before = flows ? f.cut : -1;
    [f.from, f.to, f.rate] = flows ? [f.to, 0, f.rate] : [0, 0, 0];
    [f.cut, f.heavy, f.prog, f.n] = [cut, !!p.heavy, prog, f.n + 1];
    [f.off, f.exec] = [[], false];
    // One told of before its own cut is drawn stays for it.
    f.stop = f.stop?.from === Infinity ? f.stop : undefined;
    const now = drawn(cut, prog, f);
    // The leftover is worn off by its share at `prog`, a little already.
    const k = 1 - ease(prog / WORN);
    f.off = k > 0.01 ? was.map((v, i) => (v - now[i]) / k) : [];
    return;
  }
  const d = Math.max(prog - f.prog, 0);
  stopOn(f, prog);
  [f.prog, f.heavy] = [prog, !!p.heavy];
  if (prog < JOINED) {
    // The rest of a late press's way out goes on into the new cut's way in.
    if (f.from > 0) {
      [f.from, f.rate] = follow(f.from, f.rate, 1, d);
    }
  } else {
    [f.from, f.rate] = f.from ? [0, 0] : [0, f.rate];
    [f.to, f.rate] = follow(f.to, f.rate, +!!p.chain, d);
  }
};

/** A small number of the cut `f` is in, -1 to 1, its own for each `i`. */
export const vary = (f: Flow | undefined, i: number) =>
  f ? 2 * sinHash(f.n * 7.13 + i * 3.7) - 1 : 0;

/** The ticks between two frames of a swing at most: the ninja's go by two (Kit.haste). */
const AHEAD = 2;
/** How far ahead of the hands the hips, the waist and the chest go through a cut, and how late the neck and the head, shares of the swing (shifted()). */
export const LEADS = [0.12, 0.03, 0, -0.03, -0.055];
/** Moves `prog` on by `by` of the swing, less near its ends, so that a hand-over stays one: a joint that leads, or lags. */
export const shifted = (prog: number, by: number) =>
  prog < 0 ? prog : clamp(prog + by * ease(prog / 0.12) * ease((1 - prog) / 0.12));
