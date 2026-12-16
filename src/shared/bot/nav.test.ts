import { describe, expect, it } from 'vitest';
import { HIGHLINE } from '../map';
import { MOON } from '../moon';
import { ROUTES, navOf, path } from '../nav';
import { build } from '../world';

describe('nav', () => {
  const w = build(HIGHLINE);
  const nav = navOf(w);
  const [red, blue] = HIGHLINE.teams;

  it('finds a way from every red spawn to the blue flag and back by each route', () => {
    for (const [k] of ROUTES.entries()) {
      for (const [x, y, z] of red.spawns) {
        const there = path(nav, w, [x, y, z], blue.base, k);
        expect(there.at(-1)!.to).toEqual(blue.base);
        expect(there.filter(st => st.leg).length).toBeGreaterThan(2);
        // The route it prefers is the one it takes.
        const routes = there.flatMap(st => (st.edge && st.edge.route! >= 0 ? [st.edge.route] : []));
        expect(routes.every(r => r === k)).toBe(true);
      }
      const back = path(nav, w, blue.base, red.base, k);
      expect(back.at(-1)!.to).toEqual(red.base);
    }
  });

  it('runs up to a jump that wants it along the run of its route', () => {
    const [x, y, z] = red.spawns[0];
    const way = path(nav, w, [x, y, z], blue.base, 0);
    const runs = way.filter(
      (st, k) => st.leg?.k === 'leap' && st.leg.sprint && way[k - 1]?.leg?.k === 'go',
    );
    expect(runs.length).toBeGreaterThan(0);
  });

  it('finds a way on the moon from each spawn to the other flag', () => {
    const m = build(MOON);
    const [r, b] = MOON.teams;
    for (const [x, y, z] of r.spawns) {
      expect(path(navOf(m), m, [x, y, z], b.base).at(-1)!.to).toEqual(b.base);
    }
  });
});

describe('nav: off the ways', () => {
  it('finds a way across the map to a point off the marked routes', () => {
    const w = build(HIGHLINE);
    const [x, y, z] = HIGHLINE.teams[1].spawns[0];
    // Where red's gun rack stood, by its base.
    const to: [number, number, number] = [30.75, 26, 217];
    const way = path(navOf(w), w, [x, y, z], to);
    expect(way.length).toBeGreaterThan(5);
    const [gx, , gz] = way.at(-1)!.to;
    const [rx, , rz] = to;
    expect(Math.hypot(gx - rx, gz - rz)).toBeLessThan(1.5);
  });

  it('finds a way from the middle of a tower’s stair', () => {
    const w = build(HIGHLINE);
    const way = path(navOf(w), w, [56.8, 24.2, 227], [98, 14.5, 131]);
    expect(way.at(-1)!.to).toEqual([98, 14.5, 131]);
  });
});
