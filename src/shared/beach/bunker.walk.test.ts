import { describe, expect, it } from 'vitest';
import { Sim } from '../../../test/pilot';
import { BEACH, ZED, walked } from '../beach';
import { reaches } from '../station';
import { KEY } from '../types';
import { build } from '../world';
import { BUNKER } from './bunker';
import { FOREST } from './frame';

const world = build(BEACH);
const [E, S, N] = [-Math.PI / 2, 0, Math.PI];

/** Walks forward along `yaw` until (x or z) passes `to`, at most `n` steps. */
const leg = (s: Sim, yaw: number, axis: 'x' | 'z', to: number, n = 900) => {
  const sign = Math.sign(to - s.p[axis]);
  for (let k = 0; k < n && Math.sign(to - s.p[axis]) === sign; k++) {
    s.step(KEY.FORWARD, yaw);
  }
  return s.p[axis];
};

describe('the forest and the bunker, walked (the user, 2026-11-29)', () => {
  for (const red of [true, false]) {
    it(`goes from the middle of ${red ? 'red' : 'blue'}'s beach by its path to the console`, () => {
      const f = (z: number) => (red ? z : ZED - z);
      const mid = (a: number, b: number) => (a + b) / 2;
      const [p1, p2, p3, p4] = FOREST.path;
      const s = new Sim(Sim.at(world).p, world).put(
        80,
        walked(80, f(mid(p1[1], p1[3]))),
        f(mid(p1[1], p1[3])),
      );
      expect(leg(s, E, 'x', mid(p2[0], p2[2]))).toBeGreaterThan(mid(p2[0], p2[2]) - 0.5);
      expect(
        Math.abs(leg(s, red ? S : N, 'z', f(mid(p3[1], p3[3]))) - f(mid(p3[1], p3[3]))),
      ).toBeLessThan(0.5);
      expect(leg(s, E, 'x', mid(p4[0], p4[2]))).toBeGreaterThan(mid(p4[0], p4[2]) - 0.5);
      expect(Math.abs(leg(s, red ? S : N, 'z', ZED / 2) - ZED / 2)).toBeLessThan(0.5);
      // Round to the top of the stair, on the centre line between the hatch's leaves, and down it
      // toward red's side to the console.
      expect(Math.abs(leg(s, E, 'x', BUNKER.AXIS) - BUNKER.AXIS)).toBeLessThan(0.5);
      // Stops at the console's foot: run into, it is vaulted onto (2026-12-08).
      for (let k = 0; k < 900 && !reaches(BEACH.station!, s.p); k++) {
        s.step(KEY.FORWARD, N);
      }
      expect(s.p.y).toBeLessThan(BUNKER.FLOOR);
      expect(reaches(BEACH.station!, s.p)).toBe(true);
    });
  }
  it('keeps the forest solid off its paths and glade', () => {
    // Along the strand under the palms, east into the trees: stopped at the wall.
    const s = new Sim(Sim.at(world).p, world).put(88, walked(88, 150), 150);
    expect(leg(s, E, 'x', 120, 300)).toBeLessThan(97);
  });
});
