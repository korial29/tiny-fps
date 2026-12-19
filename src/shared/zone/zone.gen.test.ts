// The zone of the conquest's generated maps (zone/): over seeds of each region, it stands on a floor
// above the void and the water that both teams get to from their spawns.
import { describe, expect, it } from 'vitest';
import { generated } from '../gen';
import { locate, navOf } from '../nav';
import { build } from '../world';
import type { World } from '../world';
import { zoneOf } from './place';

const REGIONS = ['highline', 'landfall', 'tranquility', 'seraphfall'];
const SEEDS = 24;

/** The rectangles of the nav that a body walking, jumping and dropping gets to from `from`. */
const reached = (w: World, from: number): Set<number> => {
  const nav = navOf(w);
  const seen = new Set([from]);
  const todo = [from];
  while (todo.length) {
    for (const e of nav.out[todo.pop()!]) {
      if (!seen.has(e.to)) {
        seen.add(e.to);
        todo.push(e.to);
      }
    }
  }
  return seen;
};

describe('the zone of generated maps', () => {
  for (const region of REGIONS) {
    it(`${region}: stands on a floor both teams reach, over ${SEEDS} seeds`, () => {
      const bad: string[] = [];
      for (let seed = 1; seed <= SEEDS; seed++) {
        const def = generated(region, seed * 7919);
        if (!def) {
          continue;
        }
        const w = build(def);
        const at = zoneOf(w);
        const nav = navOf(w);
        const [poly, onto] = locate(nav, w, at);
        let ok =
          at[1] > def.floor &&
          (def.water === undefined || at[1] > def.water) &&
          poly >= 0 &&
          Math.hypot(onto[0] - at[0], onto[1] - at[1], onto[2] - at[2]) < 0.5;
        for (const team of def.teams) {
          const [start] = locate(nav, w, [team.spawns[0][0], team.spawns[0][1], team.spawns[0][2]]);
          ok = ok && poly >= 0 && reached(w, start).has(poly);
        }
        if (!ok) {
          bad.push(`${seed * 7919}`);
        }
      }
      expect(bad).toEqual([]);
    });
  }
});
