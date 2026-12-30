// The ship's landing as it is drawn (arrival.ts; the user, 2026-12-29: it lands in his sight, once he has beaten the clearing's guards).
import { describe, expect, it } from 'vitest';
import { LAND } from '../../../shared/caves/data';
import { CAVES } from '../../../shared/caves/level';
import { STAGE } from '../../../shared/caves/outside.data';
import type { CavesWire } from '../../../shared/caves/state';
import { TICK_HZ } from '../../../shared/constants/core';
import { ROLE } from '../../../shared/kit';
import { build, hidden } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { through } from '../cast/track';
import { arrivalOf, arriveAt, createSince, washOf } from './arrival';
import { LANDS } from './arrival.data';
import { mannerOf } from './flight';
import { SPIN } from './flight.data';

const { ship } = CAVES.caves!;
const w = build(CAVES);
/** Eyes at the clearing's entrance. */
const ENTRANCE: Vec3[] = [
  [68, 36.6, 52.6],
  [68, 36.6, 53.8],
  [69, 36.6, 55],
];
const H = 1 / 60;
const frames = Array.from({ length: 13 * 60 }, (_, i) => i * H);
const FACTIONS = [
  ['Terran', ROLE.MARINE],
  ['Krigare', ROLE.HUNTER],
  ['Hyoko', ROLE.NINJA],
] as const;

describe.each(FACTIONS)('the %s ship’s landing', (_, role) => {
  const at = (s: number) => arriveAt(ship, s, role);
  const high = (s: number) => at(s).berth.at[1] - ship.at[1];
  const { stands } = mannerOf(role);

  it('comes down all the way: high over the trees, then on its feet at the touch', () => {
    expect(high(0.5)).toBeGreaterThan(80);
    expect(high(LANDS.touch - 5)).toBeGreaterThan(25);
    expect(high(LANDS.touch - 3)).toBeGreaterThan(5);
    expect(high(LANDS.touch - 0.7)).toBeGreaterThan(1);
    expect(Math.abs(high(LANDS.touch))).toBeLessThan(0.13);
    for (let s = 0; s < LANDS.touch - 2.3; s += 0.1) {
      expect(high(s + 0.1)).toBeLessThan(high(s));
    }
  });

  // The user, 2026-12-30: "slow down the animation of the ship that lands".
  it('brakes over seconds, hangs before him, and sinks the last of it slowly', () => {
    const { way } = arrivalOf(role);
    const v = (s: number) => {
      const [a, b] = [through(way, s - H), through(way, s + H)];
      return a.map((k, i) => (b[i] - k) / (2 * H)) as Vec3;
    };
    const fast = (s: number) => Math.hypot(...v(s));
    // In sight for long: still at speed as it is called, half of it gone some seconds on.
    expect(fast(0.2)).toBeGreaterThan(75);
    expect(fast(2.5)).toBeGreaterThan(40);
    expect(fast(LANDS.touch - 2)).toBeLessThan(8);
    for (let s = LANDS.touch - 1.5; s < LANDS.touch; s += H) {
      expect(-v(s)[1], `sinks at ${s}`).toBeLessThan(5);
    }
    let was = v(0);
    for (let s = H; s < LANDS.touch - 0.1; s += H) {
      const now = v(s);
      // No jump in its speed, and never stopped dead in the air.
      expect(Math.hypot(...now.map((k, i) => k - was[i])) / H, `push at ${s}`).toBeLessThan(55);
      expect(Math.hypot(...now), `speed at ${s}`).toBeGreaterThan(0.7);
      was = now;
    }
  });

  it('gives on its legs and pushes back, then is still', () => {
    const after = frames.filter(s => s > LANDS.touch && s < LANDS.touch + 1.2).map(high);
    expect(Math.min(...after)).toBeLessThan(-0.03);
    expect(Math.min(...after)).toBeGreaterThan(-0.16);
    expect(Math.max(...after.slice(8))).toBeGreaterThan(0.015);
    expect(Math.abs(high(LANDS.touch + 2))).toBeLessThan(0.01);
  });

  it('is never through the ground before it touches, and moves without a jerk', () => {
    for (const s of frames) {
      const [a, b] = [at(s).berth, at(s + H).berth];
      if (s < LANDS.touch) {
        const low =
          stands.x * Math.sin(Math.abs(a.roll!)) + stands.z * Math.sin(Math.abs(a.pitch!));
        expect(high(s) - low).toBeGreaterThan(-0.06);
      }
      for (const [k, most] of [
        ['yaw', 3.2],
        ['pitch', 2.2],
        ['roll', 3],
      ] as const) {
        expect(Math.abs((b[k] ?? 0) - (a[k] ?? 0)) / H, `${k} at ${s}`).toBeLessThan(most);
      }
    }
  });

  it('brakes nose up, leans into its turn, and never holds still in the air', () => {
    expect(Math.max(...frames.map(s => at(s).berth.pitch ?? 0))).toBeGreaterThan(0.18);
    expect(Math.min(...frames.map(s => at(s).berth.roll ?? 0))).toBeLessThan(-0.2);
    const now = frames.filter(s => s > 1.6 && s < LANDS.touch - 0.35);
    for (const k of ['pitch', 'roll', 'yaw'] as const) {
      const still = now.filter(s => Math.abs(at(s + H).berth[k]! - at(s).berth[k]!) < 1e-5);
      expect(still.length).toBeLessThan(6);
    }
  });

  it('lets its ramp down once it stands, down as he may board', () => {
    expect(at(LANDS.ramp).motion.ramp).toBe(0);
    expect(at(LANDS.open).motion.ramp).toBeGreaterThan(0.97);
    frames.forEach(s => expect(at(s).motion.ramp).toBeLessThanOrEqual(1.001));
  });

  it('ends as the ship that waits: at its berth, its rotors at their idle pace and never back', () => {
    for (const s of frames) {
      expect(at(s + H).motion.turns).toBeGreaterThan(at(s).motion.turns);
    }
    const [a, b] = [at(LANDS.done), arriveAt(ship, Infinity, role, 20)];
    expect(a.berth).toEqual({ at: ship.at, yaw: ship.yaw });
    expect(b.berth).toEqual(a.berth);
    expect(b.motion.ramp).toBe(1);
    expect(at(LANDS.done).motion.turns - at(LANDS.done - 1).motion.turns).toBeCloseTo(SPIN.idle, 3);
    // No step where the one takes over from the other.
    const last = at(LANDS.done - 1e-6).berth;
    last.at.forEach((v, i) => expect(v).toBeCloseTo(ship.at[i], 3));
    expect(Math.abs(last.pitch!) + Math.abs(last.roll!)).toBeLessThan(1e-3);
  });

  it('is in sight all the way down from the clearing’s entrance and its open ground', () => {
    for (const eye of [...ENTRANCE, [STAGE.at[0], 36.6, STAGE.at[1]] as Vec3]) {
      for (let s = 0.4; s < LANDS.touch - 0.3; s += 0.1) {
        // Its rotors' height: the solid of the ship that will stand there is under it.
        const [x, y, z] = at(s).berth.at;
        expect(hidden(w, eye, [x, y + 4.6, z]), `at ${s} from ${eye}`).toBe(false);
      }
    }
  });

  it('blows dust and grass as it nears the ground, and none once it idles', () => {
    const wash = washOf(ship, role);
    const blown = (s: number) => {
      const v: number[] = [];
      wash(v, [78, 36.6, 53], s);
      return v;
    };
    expect(blown(3.5)).toEqual([]);
    expect(blown(LANDS.touch - 1.9).length).toBeLessThan(blown(LANDS.touch - 0.1).length);
    expect(blown(LANDS.touch - 0.1).length / 10).toBeGreaterThan(2000);
    for (let s = 3.8; s < LANDS.done; s += 0.1) {
      expect(blown(s).length / 10, `at ${s}`).toBeLessThan(10_000);
    }
    expect(blown(LANDS.touch - 0.1).every(Number.isFinite)).toBe(true);
    // It holds him off till its ramp is down.
    expect(blown(LANDS.open).length).toBeGreaterThan(0);
    expect(blown(LANDS.done)).toEqual([]);
  });
});

describe('the clock of the landing on the page', () => {
  const wire = (came: number, called = true) => ({ called, came }) as CavesWire;

  it('starts once the ship is on its way, runs evenly, and stays by the host’s count', () => {
    const since = createSince();
    expect(since(undefined, 1)).toBeUndefined();
    expect(since(wire(0, false), 2)).toBeUndefined();
    // Called, the guards still up.
    expect(since(wire(0), 3)).toBeUndefined();
    let was = since(wire(1), 3)!;
    expect(was).toBe(1 / TICK_HZ);
    for (let i = 1; i < 1000; i++) {
      // The snapshots three ticks apart.
      const s = since(wire(Math.min(LAND.LONG, Math.max(1, i - (i % 3)))), 3 + i / TICK_HZ)!;
      expect(s - was).toBeGreaterThan(0.01);
      expect(s - was).toBeLessThan(0.02);
      expect(Math.abs(s - i / TICK_HZ)).toBeLessThan(0.06);
      was = s;
    }
  });

  it('is where the host is for a page that comes late, or back from a pause', () => {
    const since = createSince();
    expect(since(wire(LAND.LONG), 50)).toBe(LANDS.done);
    const other = createSince();
    other(wire(30), 7);
    expect(other(wire(200), 7.016)).toBeCloseTo(200 / 60, 6);
    // A new match: called no more.
    expect(other(wire(0, false), 8)).toBeUndefined();
  });
});
