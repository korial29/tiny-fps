import { describe, expect, it } from 'vitest';
import { Sim } from '../../test/pilot';
import { fly } from '../../test/routes';
import { KITS, ROLE } from './kit';
import { MAPS } from './maps';
import { navOf, path } from './nav';
import type { Edge, Step, Vec3 } from './nav';
import { build } from './world';
import type { World } from './world';

/** The links flown as a climb, but out of the water (nav/swim.ts, Landfall's: a man's too). */
const dry = (w: World, climbs: boolean): Edge[] => {
  const nav = navOf(w, climbs);
  return nav.out.flatMap((es, i) =>
    nav.polys[i].wet ? [] : es.filter(e => e.legs?.[0].k === 'climb'),
  );
};
/** The xenomorph's climbs of a world: its mesh's links flown as a climb. */
const climbsOf = (w: World): Edge[] => dry(w, true);

/** The metres of a way from `from`. */
const length = (from: Vec3, steps: Step[]): number => {
  let [d, a] = [0, from];
  for (const { to: b } of steps) {
    d += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    a = b;
  }
  return d;
};

describe("the xenomorph's climbs (nav.ts)", () => {
  for (const key of Object.keys(MAPS)) {
    it(`are each climbed with the real physics on ${key}`, () => {
      const w = build(MAPS[key]);
      const climbs = climbsOf(w);
      expect(climbs.length).toBeGreaterThan(20);
      const failed = climbs.filter(e => {
        const sim = Sim.at(w);
        sim.kit = KITS[ROLE.XENO];
        const [x, y, z] = e.from!;
        sim.put(x, y, z);
        return !fly(sim, e.legs!).ok;
      });
      expect(failed.map(e => [e.from, e.end])).toEqual([]);
    });
  }

  it("are the xenomorph's alone: the other classes' mesh has none", () => {
    for (const def of Object.values(MAPS)) {
      expect(dry(build(def), false)).toEqual([]);
    }
  });

  it('take it up the tallest wall of Highline, where a man goes round or cannot', () => {
    const w = build(MAPS.highline);
    const rise = (e: Edge) => e.end![1] - e.from![1];
    const c = climbsOf(w).reduce((a, e) => (rise(e) > rise(a) ? e : a));
    const [from, to] = [c.from!, c.end!];
    const xeno = path(navOf(w, true), w, from, to);
    expect(rise(c)).toBeGreaterThan(5);
    expect(xeno.some(st => st.leg?.k === 'climb')).toBe(true);
    expect(xeno.at(-1)!.to).toBe(to);
    // A man gets there the long way round, or not at all.
    const man = path(navOf(w), w, from, to);
    if (man.at(-1)!.to === to) {
      expect(length(from, xeno)).toBeLessThan(length(from, man));
    }
  });
});
