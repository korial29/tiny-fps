// From what a frame costs to the settings: pure.
import { NATIVE } from '../options/pixel';
import { FIXED, LIMIT_MS, SAVES, ULTRA_MS } from './data';
import type { Costs, Picks } from './types';

/** PIXEL_SIZES' values by name (options/pixel.ts). */
export const Q = { low: 2, medium: 1.5, high: 1, ultra: NATIVE } as const;

/** Ultra's rung, then all of High's down to the lowest: Details go first, then Shadows, then Quality (the user, 2026-12-29). */
const RUNGS: readonly Picks[] = [
  { quality: Q.ultra, shadows: 'fine', details: 'high' },
  { quality: Q.high, shadows: 'fine', details: 'high' },
  { quality: Q.high, shadows: 'fine', details: 'medium' },
  { quality: Q.high, shadows: 'fine', details: 'low' },
  { quality: Q.high, shadows: 'standard', details: 'low' },
  { quality: Q.medium, shadows: 'standard', details: 'low' },
  { quality: Q.low, shadows: 'standard', details: 'low' },
];
/** The safe choice: a machine that could not be measured, or draws on its processor. */
export const LOWEST = RUNGS[RUNGS.length - 1];

/** What a new player draws before any measure: High with all it has. */
export const BEST = RUNGS[1];

const same = (a: Picks, b: Picks) =>
  a.quality === b.quality && a.shadows === b.shadows && a.details === b.details;

/** Whether `p` gives up more than `now`. */
export const below = (p: Picks, now: Picks) =>
  RUNGS.findIndex(r => same(r, p)) > RUNGS.findIndex(r => same(r, now));

/** The rungs this screen has: a quality that shades no fewer pixels than the one above gains nothing. */
export const rungs = ({ px }: Costs): readonly Picks[] =>
  RUNGS.filter(
    ({ quality: q }) =>
      (q !== Q.ultra || px.ultra !== undefined) &&
      (q !== Q.medium || px.medium < px.high) &&
      (q !== Q.low || px.low < Math.min(px.medium, px.high)),
  );

/** What a frame of `p` costs, ms: a fixed part and one by the pixels, through what was measured. */
export const costOf = ({ ms, px }: Costs, p: Picks): number => {
  const saved = SAVES.details[p.details] + SAVES.shadows[p.shadows];
  if (p.quality === Q.ultra && ms.ultra !== undefined) {
    return ms.ultra * (1 - saved);
  }
  const by: Record<number, number | undefined> = {
    [Q.low]: px.low,
    [Q.medium]: px.medium,
    [Q.ultra]: px.ultra,
  };
  const at = by[p.quality] ?? px.high;
  // A Low read dearer than High is noise: no slope the wrong way.
  const slope =
    ms.low !== undefined && px.low < px.high
      ? Math.max(0, ms.high - ms.low) / (px.high - px.low)
      : ((1 - FIXED) * ms.high) / px.high;
  return (ms.high + slope * (at - px.high)) * (1 - saved);
};

/** The best rung that holds 60 fps; Ultra only when it was measured itself, and with its own margin. */
export const choose = (c: Costs): Picks => {
  const list = rungs(c);
  return (
    list.find(p =>
      p.quality === Q.ultra
        ? c.ms.ultra !== undefined && c.ms.ultra <= ULTRA_MS
        : costOf(c, p) <= LIMIT_MS,
    ) ?? list[list.length - 1]
  );
};

/** The lesser cost of each quality, of two measures of one machine. */
export const least = (a: Costs, b: Costs): Costs => {
  const min = (x?: number, y?: number) =>
    x === undefined || y === undefined ? (x ?? y) : Math.min(x, y);
  return {
    px: a.px,
    ms: {
      high: Math.min(a.ms.high, b.ms.high),
      low: min(a.ms.low, b.ms.low),
      ultra: min(a.ms.ultra, b.ms.ultra),
    },
  };
};

/**
 * The next match's settings after one that lagged at `now`, its frames `seen` ms long: as far down as
 * brings such frames back under the limit, a rung at the least.
 */
export const lower = (c: Costs, now: Picks, seen: number): Picks => {
  const list = rungs(c);
  const at = list.findIndex(p => same(p, now));
  const most = costOf(c, now) * Math.min(1, LIMIT_MS / seen);
  return list.slice(at + 1).find(p => costOf(c, p) <= most) ?? list[list.length - 1];
};
