import { swingOf } from '../../shared/blade';
import { CUTS } from '../../shared/constants/blade';
import { TICK_HZ } from '../../shared/constants/core';
import { CUT } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { stroke, strikeAt } from './keys';
import { GUARD } from './poses';
import { clamp } from '../../shared/maths/clamp';
import { trunk } from './trunk';
import { ease } from '../shape/ease';

/** The share of the trunk's twist the view turns with in the first person, and the runner's whole body. */
export const SWAY = 0.2;

/**
 * How far through its cut a player is, 0 to 1, or -1 when it is not cutting. `swing` counts down
 * in ticks, and the snapshots of the others come every second tick: the answer runs on with the
 * time, never more than two ticks ahead of the count, never behind it. `was` is the last answer.
 */
export const progress = (
  was: number,
  p: Pick<PlayerState, 'swing' | 'cut' | 'heavy' | 'charge'>,
  dt: number,
) => {
  const n = p.swing ?? 0;
  if (!n) {
    return -1;
  }
  const { ticks: t, hold } = CUTS[p.cut ?? 0];
  // A heavy release runs the rest of the cut from the top of its wind-up on its own, longer timer.
  const h = swingOf(p).ticks;
  const [at, rate] = p.heavy
    ? [(hold + (1 - n / h) * (t - hold)) / t, (t - hold) / (h * t)]
    : [1 - n / t, 1 / t];
  // Held at the top, charging: it waits there.
  if (!p.heavy && p.charge) {
    return at;
  }
  return was < 0 ? at : Math.min(Math.max(was + dt * TICK_HZ * rate, at), at + 2 * rate, 1);
};

/** How far through its cut `p` goes a second (progress()'s share of the cut a second). */
export const rateOf = (p: Pick<PlayerState, 'cut' | 'heavy' | 'swing'>) => {
  const { ticks: t, hold } = CUTS[p.cut ?? 0];
  return (TICK_HZ * (p.heavy ? (t - hold) / (swingOf(p).ticks * t) : 1)) / (p.heavy ? 1 : t);
};

/** How much wider a heavy release swings than its cut: the hands round the guard, and the trunk. */
export const [AMPLE, AMPLE_TRUNK] = [1.3, 1.5];
/**
 * How much wider the cuts across and down swing than their keys, the hands round the guard and the
 * trunk (the user, 2026-11-28: ampler moves); a heavy release is AMPLE times wider again. Not the
 * thrusts, the arcs and the leap: their arms are straight or wide already. The width comes on out
 * of the guard and goes back into it (BROAD_EASE of the swing each way), so neither jumps.
 */
export const [BROAD, BROAD_TRUNK] = [1.15, 1.3];
const BROAD_EASE = [0.15, 0.3];
/** How much wider cut `c` swings than its keys at `prog`: up to `k` for the wide cuts, else none. */
const broad = (c: number, prog: number, k: number) =>
  c == CUT.LEFT || c == CUT.RIGHT || c == CUT.SLASH
    ? 1 + (k - 1) * ease(prog / BROAD_EASE[0]) * ease((1 - prog) / BROAD_EASE[1])
    : 1;

/**
 * The grip and the blade (see stroke()) of the cut `p` swings at `prog`, as drawn: a heavy
 * release goes AMPLE times as far from the guard, across and up; held at the top, charging, the hands tremble
 * with the clock `t` (s).
 */
export const poised = (
  p: Pick<PlayerState, 'cut' | 'heavy' | 'charge'>,
  prog: number,
  t: number,
) => {
  const k = stroke(p.cut ?? 0, prog);
  // Across and up only, and from the strike on: nearer the eye, or wider in the wind-up over the
  // shoulder, the arms would fill the view.
  const big =
    broad(p.cut ?? 0, prog, BROAD) * (p.heavy ? 1 + (AMPLE - 1) * ample(p.cut ?? 0, prog) : 1);
  for (let j = 0; j < 2; j++) {
    k[j] = GUARD[j] + (k[j] - GUARD[j]) * big;
  }
  if (!p.heavy && p.charge) {
    k[0] += 0.004 * Math.sin(t * 47);
    k[1] += 0.004 * Math.sin(t * 53 + 1);
  }
  return k;
};

/** The trunk's twist, bend and lean (see trunk()) for the cut `p` swings at `prog`: AMPLE_TRUNK times a heavy release's, from its strike on. */
export const bent = (p: Pick<PlayerState, 'cut' | 'heavy'>, prog: number) =>
  trunk(p.cut ?? 0, prog).map(
    v =>
      v *
      broad(p.cut ?? 0, prog, BROAD_TRUNK) *
      (p.heavy ? 1 + (AMPLE_TRUNK - 1) * ample(p.cut ?? 0, prog) : 1),
  );

/** How much of a heavy release's width is on at `prog` of cut `cut`: none in the wind-up, all from just before the strike. */
const ample = (cut: number, prog: number) => clamp((prog - strikeAt(cut) + 0.08) / 0.08);

/** Whether the blade is cutting at `p` of its swing: the wind-up, over by 0.22 to 0.27, and the recovery leave no trail. */
export const cutting = (p: number) => p > 0.24 && p < 0.6;
