// The watchtowers' searchlights (docs/INFILTRATION.md, the user, 2026-12-28): each lamp sees its whole way, no pool
// is ever on the start, the pools cross the ways from the entries, each of which is dark for a moment, and a
// player goes up to every sentry without a noise.
import { describe, expect, it } from 'vitest';
import { DT, lights, pools } from '../../../test/stealth';
import { Sim } from '../../../test/pilot';
import { LANDING_HARD } from '../infiltration/data';
import { navOf, path } from '../nav';
import { KEY } from '../types';
import { build, hidden } from '../world';
import { TOWERS } from './data';
import type { Vec3 } from './data';
import { FORT } from './level';
import { PLACES, RAIDERS } from './places';
import { towerTo } from './towers';

const w = build(FORT);
const { entries, searchlights = [], posts, shelter } = PLACES;
const ways = searchlights.map(l => pools(l.sweep));
/** Whether any pool lights `at` at the tick. */
const lit = (t: number, at: Vec3) =>
  searchlights.some((l, k) => lights(w, l.at, ways[k][t % ways[k].length], l.r, at));
/** Two minutes of the three lamps. */
const TICKS = Math.round(120 / DT);

describe('the fort: its searchlights', () => {
  it('are three, each in a clear line with its whole way, but for the lee of the gate’s blast wall', () => {
    expect(searchlights).toHaveLength(3);
    const dark: string[] = [];
    searchlights.forEach(({ at }, k) =>
      ways[k].forEach(([x, y, z]) => {
        if (hidden(w, at, [x, y + 0.05, z]) && !(x > -8 && x < -4.5 && z > 23.5 && z < 27)) {
          dark.push(`${k}: ${x.toFixed(1)}, ${z.toFixed(1)}`);
        }
      }),
    );
    expect([...new Set(dark)]).toEqual([]);
  });

  it('never light the start nor what is outside the walls', () => {
    searchlights.forEach(({ r }, k) =>
      ways[k].forEach(([x, , z]) => {
        expect(Math.max(Math.abs(x), Math.abs(z)) + r).toBeLessThan(34.6);
        RAIDERS.forEach(([a, , c]) => expect(Math.hypot(a - x, c - z)).toBeGreaterThan(20));
      }),
    );
  });

  it('cross each way in on the ground, and leave it dark for three seconds and more', () => {
    for (const { name, to } of entries.filter(e => e.name !== 'window')) {
      const on = Array.from({ length: TICKS }, (_, t) => lit(t, to));
      expect(on.some(Boolean), `${name} is lit`).toBe(true);
      const longest = on
        .map(v => (v ? 'x' : '.'))
        .join('')
        .split('x')
        .reduce((m, s) => Math.max(m, s.length * DT), 0);
      expect(longest, `${name} is dark`).toBeGreaterThan(3);
    }
  });

  it('light the open ground before the officer’s building and his shelter', () => {
    const near = (p: readonly number[], r: number) =>
      ways.some(v => v.some(([x, , z]) => Math.hypot(x - p[0], z - p[2]) < r));
    expect(near([13, 0, -9], 4)).toBe(true);
    expect(near([shelter[0], 0, -22], 4)).toBe(true);
    expect(posts.every(([x, y, z]) => !lit(0, [x, y, z]))).toBe(true);
  });

  it('are reached up their stairs crouched, with nothing a guard hears, and down again', () => {
    TOWERS.at.forEach((t, k) => {
      const to = towerTo(t);
      const foot = to([TOWERS.r + TOWERS.n * TOWERS.tread + 0.6, 0, -1.2]);
      const [x, y, z] = searchlights[k].post;
      const way = path(navOf(w), w, foot, [x, y, z]);
      expect(way?.every(s => !s.leg)).toBe(true);
      const s = Sim.at(w);
      const up = Math.atan2(t.a[0], t.a[1]);
      s.put(...foot, up);
      let fall = 0;
      const climb = (yaw: number, there: () => boolean) => {
        for (let i = 0; i < 600 && !there(); i++) {
          s.step(KEY.FORWARD | KEY.CROUCH, yaw);
          fall = Math.max(fall, -s.p.vy);
        }
      };
      climb(up, () => Math.hypot(s.p.x - x, s.p.z - z) < 1.3);
      expect(s.p.y, `tower ${k}`).toBeCloseTo(TOWERS.top, 2);
      climb(up + Math.PI, () => Math.hypot(s.p.x - foot[0], s.p.z - foot[2]) < 0.4);
      expect(s.p.y).toBeCloseTo(0, 2);
      expect(fall).toBeLessThan(LANDING_HARD);
    });
  });
});
