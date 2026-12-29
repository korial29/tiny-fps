// The ship's landing as it is drawn (arrival.ts; the user, 2026-12-29: he sees it land just as he arrives).
import { describe, expect, it } from 'vitest';
import { LAND } from '../../../shared/caves/data';
import { spanAt } from '../../../shared/caves/layout';
import { CAVES } from '../../../shared/caves/level';
import type { CavesWire } from '../../../shared/caves/state';
import { TICK_HZ } from '../../../shared/constants/core';
import { ROLE } from '../../../shared/kit';
import { clear } from '../../../shared/physics/collision';
import { build, hidden } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { arriveAt, createSince, washOf } from './arrival';
import { LANDS } from './arrival.data';
import { SPIN, STANDS } from './flight.data';

const { ship, call } = CAVES.caves!;
const w = build(CAVES);
const H = 1 / 60;
const frames = Array.from({ length: 8 * 60 }, (_, i) => i * H);
const FACTIONS = [
  ['Terran', ROLE.MARINE],
  ['Krigare', ROLE.HUNTER],
  ['Hyoko', ROLE.NINJA],
] as const;

describe.each(FACTIONS)('the %s ship’s landing', (_, role) => {
  const at = (s: number) => arriveAt(ship, s, role);
  const high = (s: number) => at(s).berth.at[1] - ship.at[1];

  it('comes down all the way: high over the trees, then on its skids at the touch', () => {
    expect(high(0.5)).toBeGreaterThan(45);
    expect(high(1.5)).toBeGreaterThan(20);
    expect(high(3)).toBeGreaterThan(5);
    expect(high(4)).toBeGreaterThan(1);
    expect(Math.abs(high(LANDS.touch))).toBeLessThan(0.13);
    for (let s = 0; s < 3.4; s += 0.1) {
      expect(high(s + 0.1)).toBeLessThan(high(s));
    }
  });

  it('gives on its legs and pushes back, then is still', () => {
    const after = frames.filter(s => s > LANDS.touch && s < 5.7).map(high);
    expect(Math.min(...after)).toBeLessThan(-0.03);
    expect(Math.min(...after)).toBeGreaterThan(-0.16);
    expect(Math.max(...after.slice(8))).toBeGreaterThan(0.015);
    expect(Math.abs(high(6.5))).toBeLessThan(0.01);
  });

  it('is never through the ground before it touches, and moves without a jerk', () => {
    for (const s of frames) {
      const [a, b] = [at(s).berth, at(s + H).berth];
      if (s < LANDS.touch) {
        const low =
          STANDS.x * Math.sin(Math.abs(a.roll!)) + STANDS.z * Math.sin(Math.abs(a.pitch!));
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
    expect(Math.min(...frames.map(s => at(s).berth.roll ?? 0))).toBeLessThan(-0.25);
    const now = frames.filter(s => s > 1.6 && s < 4.2);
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

  it('is in his sight all the way down, no rock before it, as he runs to it', () => {
    // Its rotors' height: the solid of the ship that will stand there is under it.
    for (const z of [51, 52, 53]) {
      for (let s = 0.4; s < 4.2; s += 0.1) {
        const eye: Vec3 = [Math.min(38.4, call.min[0] + 9 * s), 36.6, z];
        const [x, y, zz] = at(s).berth.at;
        expect(hidden(w, eye, [x, y + 4.6, zz]), `at ${s} from ${eye}`).toBe(false);
        // And over the trees at the clearing's far end till it is over the clearing itself.
        if (x > 62) {
          const up = (y - eye[1]) / Math.hypot(x - eye[0], zz - eye[2]);
          expect(up).toBeGreaterThan((54 - eye[1]) / (68 - eye[0]));
        }
      }
    }
  });

  it('blows dust and grass as it nears the ground, and none once it idles', () => {
    const wash = washOf(ship, role);
    const blown = (s: number) => {
      const v: number[] = [];
      wash(v, [30, 36.6, 51], s);
      return v;
    };
    expect(blown(1.5)).toEqual([]);
    expect(blown(2.6).length).toBeLessThan(blown(4.4).length);
    expect(blown(4.4).length / 10).toBeGreaterThan(2000);
    for (let s = 1.9; s < LANDS.done; s += 0.1) {
      expect(blown(s).length / 10, `at ${s}`).toBeLessThan(10_000);
    }
    expect(blown(4.4).every(Number.isFinite)).toBe(true);
    expect(blown(LANDS.done)).toEqual([]);
  });
});

describe('the clock of the landing on the page', () => {
  const wire = (came: number, called = true) => ({ called, came }) as CavesWire;

  it('starts with the call, runs evenly, and stays by the host’s count', () => {
    const since = createSince();
    expect(since(undefined, 1)).toBeUndefined();
    expect(since(wire(0, false), 2)).toBeUndefined();
    let was = since(wire(0), 3)!;
    expect(was).toBe(0);
    for (let i = 1; i < 700; i++) {
      // The snapshots three ticks apart.
      const s = since(wire(Math.min(LAND.LONG, i - (i % 3))), 3 + i / TICK_HZ)!;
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

it('calls him nowhere in the canyon without the sky it comes from soon before him', () => {
  // Along the canyon's middle, where the last passage lets him in: its north side is behind a pillar, till he is round it.
  for (let z = 51; z <= 54; z++) {
    if (spanAt(call.min[0], 35.5, z) && clear(w, call.min[0], z, 35.6, 36.8)) {
      expect(hidden(w, [call.min[0], 36.6, z], arriveAt(ship, 0.8, 0).berth.at)).toBe(false);
    }
  }
});
