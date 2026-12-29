import { describe, expect, it } from 'vitest';
import { SCENE_TICKS } from '../../../shared/caves/data';
import { CAVES_PLACES } from '../../../shared/caves/places';
import { insideOf } from '../../../shared/caves/ship';
import { TICK_HZ } from '../../../shared/constants/core';
import { ROLE } from '../../../shared/kit';
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { SKY } from '../day/data';
import { UP } from '../cast/host';
import { boards } from './boarding';
import { flightAt, mannerOf, seenFrom, watchAt } from './flight';
import { CUES, FAR } from './flight.data';
import { createWash } from './wash';

const { ship } = CAVES_PLACES;
const END = SCENE_TICKS.leave / TICK_HZ;
const H = 1 / 60;
const FACTIONS = [
  ['Terran', ROLE.MARINE],
  ['Krigare', ROLE.HUNTER],
  ['Hyoko', ROLE.NINJA],
] as const;
const frames = Array.from({ length: Math.round(END / H) }, (_, i) => i * H);

/** Degrees from the middle of the camera's view to `p`. */
const off = (role: number, t: number, p: readonly number[]) => {
  const { at, yaw, pitch } = watchAt(ship, t, role);
  const [, , f] = basis(yaw, pitch);
  const to = p.map((v, i) => v - at[i]);
  return (Math.acos(to.reduce((s, v, i) => s + v * f[i], 0) / Math.hypot(...to)) * 180) / Math.PI;
};

describe.each(FACTIONS)('the %s ship’s leaving', (_, role) => {
  const at = (t: number) => flightAt(ship, t, role);
  const high = (t: number) => at(t).berth.at[1] - ship.at[1];
  const { stands } = mannerOf(role);

  it('starts as the ship stood, its ramp down, and lifts once it is shut', () => {
    const { berth, motion } = at(0);
    berth.at.forEach((v, i) => expect(v).toBeCloseTo(ship.at[i], 3));
    expect([motion.ramp, motion.turns]).toEqual([1, 0]);
    for (const v of [berth.yaw - ship.yaw, berth.pitch, berth.roll, ...motion.tilt]) {
      expect(Math.abs(v!)).toBeLessThan(0.002);
    }
    for (const t of frames) {
      if (high(t) > 0.3) {
        expect(at(t).motion.ramp).toBe(0);
      }
    }
  });

  it('goes by the cues the three share', () => {
    expect(high(CUES.light)).toBeLessThan(0.25);
    expect(high(CUES.off + 0.2)).toBeGreaterThan(0.4);
    const turned = (t: number) => Math.abs(at(t).berth.yaw - ship.yaw);
    expect(turned(CUES.turn - 0.2)).toBeLessThan(0.08);
    expect(turned(CUES.away)).toBeGreaterThan(0.9);
    // Over the jungle, 53 m up at most (day/glade.data.ts).
    expect(ship.at[1] + high(CUES.over)).toBeGreaterThan(51);
    expect(ship.at[1] + high(4.4)).toBeGreaterThan(55);
  });

  it('is never through the ground, and moves without a jerk', () => {
    for (const t of frames) {
      const [a, b] = [at(t).berth, at(t + H).berth];
      const low = stands.x * Math.sin(Math.abs(a.roll!)) + stands.z * Math.sin(Math.abs(a.pitch!));
      expect(high(t) - low).toBeGreaterThan(-0.04);
      expect(Math.hypot(...b.at.map((v, i) => v - a.at[i])) / H).toBeLessThan(60);
      for (const k of ['yaw', 'pitch', 'roll'] as const) {
        expect(Math.abs(b[k]! - a[k]!) / H).toBeLessThan(4);
      }
    }
  });

  it('tilts its engines before its hull goes with them, and leans into its turn', () => {
    // When each is first at half its most as it gathers speed.
    const half = (f: (t: number) => number) => {
      const from = frames.filter(t => t > 2.7 && t < 4.2);
      const most = Math.max(...from.map(f));
      return from.find(t => f(t) > most / 2)!;
    };
    const nose = (t: number) => -at(t).berth.pitch!;
    const push = (t: number) => (at(t).motion.tilt[0] + at(t).motion.tilt[1]) / 2;
    expect(half(push)).toBeLessThan(half(nose) - 0.08);
    // To its right: its right side down.
    expect(Math.max(...frames.map(t => at(t).berth.roll!))).toBeGreaterThan(0.2);
  });

  it('never holds still in the air', () => {
    const now = frames.filter(t => t > CUES.off && t < CUES.away);
    for (const k of ['pitch', 'roll', 'yaw'] as const) {
      const still = now.filter(t => Math.abs(at(t + H).berth[k]! - at(t).berth[k]!) < 1e-5);
      expect(still.length).toBeLessThan(6);
    }
  });

  it('is in the camera’s sight to the end, going into the sun', () => {
    for (const t of frames) {
      expect(off(role, t, at(t).berth.at)).toBeLessThan(18);
    }
    const eye = watchAt(ship, END, role).at;
    const sun = eye.map((_v, i) => SKY.at[i] + (SKY.sun[i] / Math.hypot(...SKY.sun)) * SKY.r);
    expect(off(role, END, sun)).toBeLessThan(16);
  });

  it('is drawn short of the sky however far it is, as large as it would be seen', () => {
    const eye = watchAt(ship, 12, role).at;
    const { berth } = at(12);
    const d = Math.hypot(...berth.at.map((v, i) => v - eye[i]));
    const near = seenFrom(eye, berth);
    const e = Math.hypot(...near.at.map((v, i) => v - eye[i]));
    expect(d).toBeGreaterThan(200);
    expect(e).toBeLessThan(FAR.most + 0.01);
    expect(near.k! / e).toBeCloseTo(1 / d, 6);
    expect(seenFrom(eye, at(2).berth)).toEqual(at(2).berth);
  });

  it('blows the clearing’s dust and grass off it while it is low, the same each time', () => {
    const blown = (t: number) => {
      const v: number[] = [];
      createWash(ship)(v, watchAt(ship, t, role).at, t, role);
      return v;
    };
    expect(blown(0.2)).toEqual([]);
    const v = blown(1.9);
    expect(v.length / 10).toBeGreaterThan(3000);
    for (let t = 0.4; t < 6.5; t += 0.1) {
      expect(blown(t).length / 10, `at ${t}`).toBeLessThan(10_000);
    }
    expect(v.every(Number.isFinite)).toBe(true);
    expect(blown(1.9)).toEqual(v);
    expect(blown(6.5)).toEqual([]);
  });
});

it('the heavier the ship, the later it is away and the slower it turns', () => {
  const [terran, krigare, hyoko] = FACTIONS.map(
    ([, role]) =>
      (t: number) =>
        flightAt(ship, t, role).berth,
  );
  for (const t of [2.05, 2.8, 3.5, 4.4]) {
    const up = [krigare, terran, hyoko].map(f => f(t).at[1]);
    expect(up).toEqual([...up].sort((a, b) => a - b));
  }
  const turned = [krigare, terran, hyoko].map(f => ship.yaw - f(3).yaw);
  expect(turned).toEqual([...turned].sort((a, b) => a - b));
});

describe('his boarding', () => {
  it('takes him up the ramp into the bay, and out of sight as it shuts', () => {
    const { min, max } = insideOf(ship);
    const him = (t: number) => boards(ship, t, UP)!;
    const p = him(CUES.ramp);
    // In before it moves.
    const at: Vec3 = [p.x, p.y, p.z];
    at.forEach((v, i) => {
      expect(v).toBeGreaterThanOrEqual(min[i] - 0.6);
      expect(v).toBeLessThanOrEqual(max[i] + 0.6);
    });
    for (let t = 0; t < CUES.shut; t += H) {
      expect(Math.hypot(him(t).vx, him(t).vz)).toBeLessThan(5);
      expect(him(t).y).toBeGreaterThanOrEqual(ship.at[1]);
    }
    expect(boards(ship, CUES.shut + 0.1, UP)).toBeUndefined();
  });
});
