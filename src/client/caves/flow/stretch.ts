// Which stretch of the caves a place is in, and what glows in its walls.
import { DROWNED } from '../../../shared/caves/drowned.data';
import { FLOWS, NICHES } from '../../../shared/caves/flow.data';
import { HALLS, WAYS } from '../../../shared/caves/map.data';
import { waterAt } from '../../../shared/water/pools';
import type { Glow, Hue } from '../data';
import { BASIN, FAINT, GROVES, STRETCH } from './data';

type V = readonly number[];
/** Whether a place is under the water of the drowned tunnel. */
export const drowned = ([x, y, z]: V): boolean => y < (waterAt(CAVES_WATER, x, z) ?? -Infinity);
const CAVES_WATER = { pools: DROWNED };
/** The stretch a place is in: its hall, else the way that passes nearest, a floor over or under counted twice. */
const stretchOf = ([x, y, z]: V): string => {
  for (const [k, { at, r, y: foot }] of Object.entries(HALLS)) {
    const off = ((x - at[0]) / (r[0] + 1)) ** 2 + ((z - at[1]) / (r[1] + 1)) ** 2;
    if (k in STRETCH && off < 1 && y > foot - 1 && y < foot + (k === 'chasm' ? 8 : 14)) {
      return k;
    }
  }
  let [best, name] = [Infinity, 'last'];
  for (const [k, way] of Object.entries(WAYS)) {
    // The way out of the chasm ends in the first passage, whose colours it takes there.
    if (k === 'chasmUp' && y > -1) {
      continue;
    }
    for (const [a, b, c] of way) {
      const d = Math.hypot(a - x, b - z, 2 * (c - y));
      if (k in STRETCH && d < best) {
        [best, name] = [d, k];
      }
    }
  }
  return name;
};
/** The two hues of a place's stretch. */
export const huesAt = (p: V): readonly [Hue, Hue] => STRETCH[stretchOf(p)];

/** Where a flow's glowing pool lies, if it has one: at its foot, in the corner it makes with the wall. */
export const basinOf = (i: number): { p: [number, number, number]; r: number } | undefined => {
  const [x, z, y, r, , ox, oz] = FLOWS[i];
  const wide = BASIN.r[0] + BASIN.r[1] * Math.max(0, Math.min(1, r - 0.75));
  const side = i % 8 === 1 ? 1 : -1;
  const [a, b] = [side * (r + 0.55 * wide), 0.35 + wide * 0.8];
  return i % BASIN.every === 1
    ? { p: [x + oz * a + ox * b, y, z - ox * a + oz * b], r: wide }
    : undefined;
};

/** The lights of the niches, crystals in three of four and mushrooms in the last, of the pools and of the groves. */
export const wallGlows = (): Glow[] => [
  ...NICHES.map(([x, z, y0, , r, deep, ox, oz], i): Glow => {
    const at: Glow['at'] = [x - ox * deep * 0.4, y0, z - oz * deep * 0.4];
    const [a, b] = huesAt(at);
    const big = r > 1.2;
    const dim = FAINT.find(f => Math.hypot(...at.map((v, k) => v - f.at[k])) < f.r)?.left ?? 1;
    return {
      at,
      // No mushroom grows under the water.
      kind: i % 4 === 3 && !drowned(at) ? 'cap' : 'crystal',
      hue: i % 3 === 2 ? b : a,
      range: big ? 11 : 7,
      power: (big ? 1.4 : 1.05) * dim,
    };
  }),
  ...FLOWS.flatMap((_, i): Glow[] => {
    const o = basinOf(i);
    return o ? [{ at: o.p, kind: 'pool', hue: huesAt(o.p)[0], range: 5, power: 0.8 }] : [];
  }),
  ...GROVES.map((at, i): Glow => ({
    at,
    kind: 'cap',
    hue: i % 2 ? 'violet' : 'blue',
    range: 8,
    power: 1.25,
  })),
];
