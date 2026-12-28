// The infiltration of the fort (docs/INFILTRATION.md): from each way in to each of the officer's posts, a
// way that keeps within 8 m of cover, and one a patient player walks crouched with every round of the
// map manned at once, never before a guard's eyes (test/stealth.ts).
import { describe, expect, it } from 'vitest';
import { DT, beats, cover, nearest, sneak, squares } from '../../../test/stealth';
import type { Square } from '../../../test/stealth';
import { build, hidden } from '../world';
import { FORT } from './level';
import { PLACES } from './places';

const w = build(FORT);
const all = squares(w, [-50, 50, -35, 50]);
const { start, entries, posts, rounds } = PLACES;
/** What is climbed and jumped, flown in fort.test.ts: the pump house, the wall, the alley between the roofs. */
const HOPS: [readonly number[], readonly number[]][] = [
  [
    [-42.5, 0, 9.5],
    [-39.5, 2.5, 9.5],
  ],
  [
    [-35.5, 2.5, 10.5],
    [-34.5, 4.6, 10.5],
  ],
  [
    [-24.5, 4, 1],
    [-24.5, 4, -6],
  ],
];
HOPS.forEach(([a, b]) => all[nearest(all, a)].to.push(nearest(all, b)));

/** The metres a player on his way is from cover at most. */
const COVER = 8;
/** Minutes a player has the patience for, on each part of his way. */
const PATIENCE = 2;

describe('the fort: the ways to the officer', () => {
  it('has cover within 8 m all along: the start to each entry, each entry to each post', () => {
    const ok = all.map(s => cover(w, s) <= COVER);
    const from = (v: readonly number[]) => {
      const seen = new Set([nearest(all, v)]);
      for (const i of seen) {
        all[i].to.filter(n => ok[n]).forEach(n => seen.add(n));
      }
      return seen;
    };
    const outside = from(start);
    for (const e of entries) {
      expect(outside.has(nearest(all, e.from)), e.name).toBe(true);
      const inside = from(e.to);
      posts.forEach((p, k) =>
        expect(inside.has(nearest(all, p)), `${e.name} to post ${k}`).toBe(true),
      );
    }
  });

  it('leaves a gap in the rounds, all walked at once, on every way', () => {
    const guards = rounds.map(r => beats(w, r));
    const max = (PATIENCE * 60) / DT;
    const on = (v: readonly number[]) => {
      const n = nearest(all, v);
      return (_: Square, i: number) => i === n;
    };
    // In sight of the officer's chest, 12 m off or less: a shot, or the last steps.
    const near = posts.map(
      ([x, y, z]) =>
        ({ at: [a, b, c] }: Square) =>
          Math.hypot(a - x, b - y, c - z) < 12 && !hidden(w, [a, b + 0.7, c], [x, y + 1.4, z]),
    );
    const go = (from: readonly number[], goals: Parameters<typeof sneak>[4]) =>
      sneak(w, all, guards, nearest(all, from), goals, max);
    const never = (what: string, ts: number[]) =>
      ts.flatMap((t, i) => (t < 0 ? [`${what} ${i}`] : []));
    expect([
      ...never(
        'start to entry',
        go(
          start,
          entries.map(e => on(e.from)),
        ),
      ),
      ...entries.flatMap(e => [
        ...never(`through the ${e.name}`, go(e.from, [on(e.to)])),
        ...never(`${e.name} to post`, go(e.to, near)),
      ]),
    ]).toEqual([]);
  }, 60_000);
});
