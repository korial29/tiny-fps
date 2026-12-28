// The infiltration of the jails (docs/ESCAPE.md): with every round walked and both lamps manned at once, nobody has
// him before his eyes where a death puts him back, each crossing has its moment of 4 s, and a patient
// player goes crouched from step to step unseen, by both ways of the yard. test/stealth.ts.
import { describe, expect, it } from 'vitest';
import {
  DT,
  NIGHT,
  beats,
  cover,
  lights,
  nearest,
  pools,
  sneak,
  spots,
  squares,
} from '../../../test/stealth';
import type { Square } from '../../../test/stealth';
import { STEP } from '../escape/types';
import { NIGHT_REACH } from '../infiltration/data';
import { setWeak } from '../weak';
import { BLOW_HEARD } from '../weak/data';
import { build, hidden } from '../world';
import type { Vec3 } from './data';
import { CELLS } from './level';
import { ESCAPE, PLACES } from './places';

const w = build(CELLS);
setWeak(w, 0, 0, true);
const { rounds, searchlights = [], weak = [] } = PLACES;
const { steps, gates } = ESCAPE;
const guards = [
  ...rounds.map(r => beats(w, r)),
  ...searchlights.map(({ post: [x, y, z, yaw] }) => beats(w, { points: [[x, y, z]], yaw })),
];
/** The first guard, the one of the corridor. */
const [FIRST, SECOND] = [0, 1];
const ways = searchlights.map(l => pools(l.sweep));
const lit = (t: number, at: Vec3) =>
  searchlights.some((l, k) => lights(w, l.at, ways[k][t % ways[k].length], l.r, at));
const back = (k: number) => steps[k].back.slice(0, 3) as Vec3;
/** Five minutes. */
const TICKS = Math.round(300 / DT);

describe('the jails: where a death puts him back', () => {
  it('is out of every guard’s sight, standing as far as he sees, and of the lamps', () => {
    const eyes = { ...NIGHT, reach: NIGHT_REACH };
    const seen = steps.flatMap((_, k) => {
      const [x, y, z] = back(k);
      const by = guards.flatMap((r, g) =>
        r.some(b => [0, 0.6, 1.1].some(h => spots(w, b, [x, y + h, z], eyes))) ? [g] : [],
      );
      const on = Array.from({ length: TICKS }, (__, t) => lit(t, [x, y, z])).some(Boolean);
      return by.length || on ? [`step ${k}: ${by} ${on}`] : [];
    });
    expect(seen).toEqual([]);
  });

  it('shows him no reinforcement as it comes in: nor does any other floor of the flight', () => {
    const all = squares(w, [-32, 32, -53, -17]);
    const seen = gates.flatMap(([x, y, z], g) =>
      all
        .filter(({ at: [a, b, c] }) => Math.hypot(a - x, b - y, c - z) > 7)
        .filter(({ at: [a, b, c] }) =>
          [0.5, 1.6].some(h => !hidden(w, [a, b + 1.6, c], [x, y + h, z])),
        )
        .map(({ at }) => `gate ${g} from ${at}`),
    );
    expect(seen).toEqual([]);
  });
});

/** The longest moments at `at` with nobody of `who` to see him, nor hear him within `far`, nor a pool on him. */
const moments = (at: Vec3, who = guards, far = 0): number[] =>
  Array.from({ length: TICKS }, (_, t) =>
    lit(t, at) ||
    who.some(r => {
      const g = r[t % r.length];
      return spots(w, g, at) || Math.hypot(...g.at.map((v, i) => v - at[i])) < far;
    })
      ? 'x'
      : '.',
  )
    .join('')
    .split('x')
    .map(s => s.length * DT)
    .filter(s => s >= 4);

describe('the jails: the moments', () => {
  it('lets him break the grate heard by nobody', () => {
    const { min, max } = weak[0];
    const at: Vec3 = [min[0] - 0.5, min[1], (min[2] + max[2]) / 2];
    expect(moments(at, guards, BLOW_HEARD.grate[0])).toHaveLength(1);
  });

  const CROSSINGS: Record<string, Vec3> = {
    'the drop into the hall': [-15.2, -4.2, 32.8],
    'behind the first guard': [-12.2, -4.2, 29.9],
    'the first open cell': [-0.6, -4.2, 28.2],
    'the second open cell': [9.4, -4.2, 28.2],
    'the end of the corridor': [16, -4.2, 23.5],
    'the first weapon': ESCAPE.finds[0].at,
    'the door of the stair’s house': [27.4, 0, 7],
    'the step up to the roofs': [23.8, 0, 11.6],
    'the first gap of the roofs': [10.8, 3.4, 9.5],
    'the second': [-2.2, 3.4, 9.5],
    'the step down from them': [-20, 0, 9.5],
    'the first cover': [21, 0, 3],
    'the middle of the yard': [1.8, 0, 0.6],
    'the last cover': [-15.4, 0, 0.2],
    'the armoury’s door': [-18.9, 0, -6.2],
  };
  it.each(Object.entries(CROSSINGS))('has 4 s and more at %s, twice a minute', (_, at) => {
    const who = at[1] < -1 && at[0] > -5 ? guards.filter((__, g) => g !== FIRST) : guards;
    const all = moments(at, who);
    expect(all.length === 1 ? all[0] > 200 : all.length >= 10, `${all}`).toBe(true);
  });

  it('are not all the time: the corridor and the yard are watched', () => {
    for (const at of [
      [5, -4.2, 23.5],
      [-2.4, 0, 4],
      [-18.9, 0, -6.2],
    ] as Vec3[]) {
      const sum = moments(at).reduce((a, b) => a + b, 0);
      expect(sum, `${at}`).toBeLessThan(0.95 * TICKS * DT);
    }
  });
});

describe('the jails: unseen from step to step', () => {
  const all = squares(w, [-32, 32, -17, 41]);
  /** Three minutes of patience a step. */
  const max = Math.round(180 / DT);
  const goes = (from: Vec3, to: Vec3, who = guards, on = all): number =>
    sneak(w, on, who, nearest(on, from), [(_: Square, i) => i === nearest(on, to)], max, lit)[0];

  it('gets behind the first guard', () => {
    expect(goes([-15.2, -4.2, 32.8], [-12.4, -4.2, 29.6])).toBeGreaterThan(0);
  });

  it('gets by the second, the first one down, and cannot by a plain run', () => {
    const who = guards.filter((_, g) => g !== FIRST);
    const t = goes([-9, -4.2, 24], back(STEP.POST), who);
    expect(t).toBeGreaterThan(0);
    // The way takes about 10 s on its own: he has to wait for him.
    expect(t * DT).toBeGreaterThan(12);
    expect(who).not.toContain(guards[FIRST]);
    // The first one's body, on the floor, is in nobody's sight on his round.
    const [x, y, z] = rounds[FIRST].points[0];
    const eyes = { ...NIGHT, reach: 16, cone: Math.PI };
    expect(guards[SECOND].some(b => spots(w, b, [x, y - 0.3, z], eyes))).toBe(false);
  });

  it('gets from the guardroom’s door to the yard', () => {
    expect(goes(back(STEP.POST), back(STEP.YARD))).toBeGreaterThan(0);
  });

  /** The squares that are left with those `out` of the way shut. */
  const without = (out: (at: Vec3) => boolean): Square[] =>
    all.map(s => ({ at: s.at, to: out(s.at) ? [] : s.to.filter(n => !out(all[n].at)) }));

  it('crosses the yard by the ground, within 8 m of cover', () => {
    const low = without(
      ([x, y, z]) => y > 0.6 || (y === 0 && cover(w, { at: [x, y, z], to: [] }) > 8),
    );
    expect(goes(back(STEP.YARD), back(STEP.ARMOURY), guards, low)).toBeGreaterThan(0);
  });

  it('crosses it by the roofs, the ground between them shut', () => {
    const high = without(([x, y]) => y < 0.6 && y > -0.1 && x > -15 && x < 21);
    // What is climbed and jumped: ways.test.ts.
    for (const [a, b] of [
      [
        [23.5, 0, 11.5],
        [21.5, 1.5, 12.5],
      ],
      [
        [21.5, 1.5, 12.5],
        [20.5, 3.4, 12.5],
      ],
      [
        [11.5, 3.4, 9.5],
        [7.5, 3.4, 9.5],
      ],
      [
        [-1.5, 3.4, 9.5],
        [-5.5, 3.4, 9.5],
      ],
    ] as [Vec3, Vec3][]) {
      high[nearest(high, a)].to.push(nearest(high, b));
    }
    expect(goes(back(STEP.YARD), back(STEP.ARMOURY), guards, high)).toBeGreaterThan(0);
  });
});
