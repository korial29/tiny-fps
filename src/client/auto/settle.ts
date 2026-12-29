// What is kept after a measure, or after a match that lagged: pure. A setting is never lowered on one
// bad reading (the user, 2026-12-29): another program on the GPU makes a fast machine read slow for a
// moment. The first is pending, and only the next in a row, a measure or a lag, applies it.
import { BEST, below, choose, least, lower, LOWEST } from './choose';
import { SLOW_MS } from './data';
import type { Costs, Saved } from './types';

type Machine = Pick<Saved, 'version' | 'screen' | 'gpu'>;

/** `was` with nothing pending. */
const settled = ({ pending: _, ...rest }: Saved): Saved => rest;

/** What to keep once `costs` are measured on `machine`; `direct`: the player asked for the test, its result applies at once. */
export const settle = (
  was: Saved | undefined,
  machine: Machine,
  costs: Costs,
  direct = false,
): Saved => {
  const picks = choose(costs);
  const next: Saved = { ...machine, costs, picks, why: 'measured' };
  if (direct) {
    return next;
  }
  const here = was?.gpu === machine.gpu && was.screen === machine.screen ? was : undefined;
  const now = was?.picks ?? BEST;
  const held = here?.pending;
  if (!below(picks, now)) {
    if (here && held?.by === 'late') {
      // The bursts are fine and yet a match lagged: another that lags confirms it, else it is dropped.
      return held.checked ? settled(here) : { ...here, pending: { ...held, checked: true } };
    }
    return next;
  }
  if (costs.ms.high > SLOW_MS) {
    return next;
  }
  if (!held) {
    const { costs: before, why = 'measured' } = here ?? {};
    return {
      ...machine,
      ...(before ? { costs: before } : {}),
      ...{ picks: now, why, pending: { costs, by: 'measured' } },
    };
  }
  // Confirmed. Of two measures the lesser stands: another program only adds.
  const both = held.by === 'measured' ? least(costs, held.costs) : costs;
  return { ...next, costs: both, picks: choose(both) };
};

/** What to keep for the next match after one that lagged, its frames `seen` ms long; none when nothing changes. */
export const lag = (was: Saved | undefined, seen: number): Saved | undefined => {
  const held = was?.pending;
  const costs = held?.costs ?? was?.costs;
  if (!was?.picks || !costs || !below(LOWEST, was.picks)) {
    return undefined;
  }
  if (!held) {
    return { ...was, pending: { costs, by: 'late' } };
  }
  const picks = held.by === 'measured' ? choose(costs) : lower(costs, was.picks, seen);
  return { ...settled(was), costs, picks, why: 'late' };
};
