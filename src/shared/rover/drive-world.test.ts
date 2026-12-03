import { describe, expect, it } from 'vitest';
import { EAST, WEST, toward } from '../../../test/pilot';
import { land, box, flying, hill, ramp, rest, rise, rover, run, speeds } from '../../../test/slope';
import { BODY, BODY_H, RB, REST, WR, f32, flat, input, yard } from '../../../test/rover';
import { STEP_H } from '../constants/core';
import { onWire } from '../protocol/input';
import { ground } from '../relief';
import { ROVER } from './constants';
import { drive } from './drive';
import { footprint, wheels } from './geometry';
import { park } from './park';
import { KEY, NOBODY } from '../types';
import type { Input, Rover } from '../types';

const FLOATS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'pitch', 'roll', 'wy', 'wp', 'wr'] as const;

describe('drive', () => {
  it('falls at the gravity of the map', () => {
    for (const [share, g] of [
      [0.5, 10],
      [1, 20],
    ]) {
      const w = land(undefined, [], share);
      const r = rover(w, 0, 0, 0);
      Object.assign(r, { y: 30, vy: 0, pitch: 0.4, roll: -0.3 });
      rest(r, w, 60);
      expect(r.vy).toBeCloseTo(-g, 3);
      // Nothing to push on: it only levels out.
      expect([r.x, r.z, r.vx, r.vz, r.wy]).toEqual(Array(5).fill(0));
      expect(Math.abs(r.pitch)).toBeLessThan(0.15);
      expect(Math.abs(r.roll)).toBeLessThan(0.12);
    }
  });

  it('does not pass a wall, and slides along it', () => {
    // Its front circle stops RB short of the wall, whatever the wall's thickness.
    const stop = 30 - RB - BODY[0];
    for (const thick of [1, 0.1]) {
      const w = land(undefined, [box([30, -1, -60], [30 + thick, 6, 60])]);
      const r = rover(w, -80, 0, EAST);
      for (let n = 0; n < 720; n++) {
        run(r, w, 1, KEY.FORWARD);
        expect(r.x).toBeLessThan(stop + 5e-3);
      }
      expect(r.x).toBeCloseTo(stop, 2);
      expect(speeds(r).all).toBeLessThan(1e-3);
      expect(r.y).toBeCloseTo(REST, 2);
      // Backing off works.
      run(r, w, 120, KEY.BACK);
      expect(r.x).toBeLessThan(stop - 3);
    }
    // At a slant it keeps what goes along the wall.
    const w = land(undefined, [box([30, -1, -200], [31, 6, 60])]);
    const r = rover(w, 0, 0, toward(0, 0, 1, -1));
    for (let n = 0; n < 480; n++) {
      run(r, w, 1, KEY.FORWARD);
      expect(Math.max(...footprint(r).map(([x]) => x))).toBeLessThan(30 - RB + 5e-3);
    }
    expect(footprint(r)[0][0]).toBeCloseTo(30 - RB, 2);
    expect(r.z).toBeLessThan(-60);
    // Scraping, the nose still into the wall: slower than free, and none of it into the wall.
    expect(r.vz).toBeLessThan(-3);
    expect(Math.abs(r.vx)).toBeLessThan(0.3);
  });

  it('climbs a step a player walks up and not a higher one', () => {
    const over = (h: number, fast: boolean): Rover => {
      const w = land(undefined, [box([20, -1, -10], [280, h, 10])]);
      const r = rover(w, fast ? -60 : 10, 0, EAST);
      run(r, w, 360, KEY.FORWARD);
      rest(r, w, 240);
      return r;
    };
    for (const fast of [false, true]) {
      for (const h of [0.3, STEP_H]) {
        const r = over(h, fast);
        expect(r.x).toBeGreaterThan(25);
        expect(r.y).toBeCloseTo(h + REST, 2);
      }
      // 0.6 m and 1 m are walls: the body stops against them, on the ground.
      for (const h of [0.6, 1]) {
        const r = over(h, fast);
        expect(r.x).toBeCloseTo(20 - RB - BODY[0], 2);
        expect(r.y).toBeCloseTo(REST, 2);
      }
    }
  });

  it('drives off a step, the nose down, and on', () => {
    const w = land(undefined, [box([-40, -1, -10], [20, 1.5, 10])]);
    const r = rover(w, 0, 0, EAST, 0);
    Object.assign(r, { y: f32(1.5 + REST) });
    rest(r, w, 60);
    expect(r.y).toBeCloseTo(1.5 + REST, 2);
    let dip = 0;
    for (let n = 0; n < 300; n++) {
      run(r, w, 1, KEY.FORWARD);
      dip = Math.min(dip, r.pitch);
    }
    expect(dip).toBeLessThan(-0.1);
    expect(r.x).toBeGreaterThan(40);
    expect(r.y).toBeCloseTo(REST, 1);
    expect(Math.abs(r.z)).toBeLessThan(1e-3);
  });

  it('stays parked on a 25 degree slope', () => {
    const w = land(hill(25));
    for (const yaw of [EAST, WEST, 0, 1]) {
      const r = rover(w, 60, 0, yaw);
      const [x, z] = [r.x, r.z];
      rest(r, w, 600);
      expect(Math.abs(r.x - x)).toBeLessThan(0.01);
      expect(Math.abs(r.z - z)).toBeLessThan(0.01);
      expect(speeds(r).all).toBeLessThan(1e-3);
      // It leans with the slope, its wheels all on it.
      expect(Math.abs(r.pitch) + Math.abs(r.roll)).toBeGreaterThan(0.4);
      for (const [wx, wy, wz, c] of wheels(r, w)) {
        expect(c).toBeGreaterThan(0.02);
        expect(wy - WR).toBeCloseTo(ground(w, wx, wz), 5);
      }
    }
    // A driver off the pedals lets it roll down; with the throttle it climbs.
    const r = rover(w, 60, 0, EAST);
    run(r, w, 180, 0);
    expect(r.x).toBeLessThan(50);
    expect(speeds(r).along).toBeLessThan(-5);
    const up = rover(w, 0, 0, EAST);
    run(up, w, 600, KEY.FORWARD);
    expect(up.x).toBeGreaterThan(100);
    expect(up.y).toBeCloseTo((up.x - 20) * rise(25) + REST, 0);
    expect(speeds(up).along).toBeGreaterThan(10);
  });

  it('stops at the bound', () => {
    const r = rover(flat, 270, 0, EAST);
    for (let n = 0; n < 300; n++) {
      run(r, flat, 1, KEY.FORWARD);
      expect(r.x).toBeLessThanOrEqual(300);
    }
    expect(r.x).toBeCloseTo(300, 3);
    expect(speeds(r).all).toBeLessThan(1e-3);
    // Along the edge at a slant, inside all the way.
    const s = rover(flat, 190, 190, toward(0, 0, 0.97, -0.26));
    for (let n = 0; n < 600; n++) {
      run(s, flat, 1, KEY.FORWARD);
      expect((s.x * s.x + s.z * s.z) / 9e4).toBeLessThan(1 + 1e-6);
    }
    expect((s.x * s.x + s.z * s.z) / 9e4).toBeGreaterThan(0.999);
    expect(s.z).toBeLessThan(150);
    run(r, flat, 180, KEY.BACK);
    expect(r.x).toBeLessThan(290);
  });

  it('tells when it is under the kill floor', () => {
    const [r] = park(yard);
    expect(drive(r, undefined, yard)).toBe(false);
    Object.assign(r, { x: 90, z: 0, yaw: f32(EAST) });
    let ticks = 0;
    // Off the edge of the slab: the front wheels over nothing, then all of it.
    while (!run(r, yard, 1, KEY.FORWARD) && ticks < 900) {
      ticks++;
      expect(r.y).toBeGreaterThanOrEqual(-20);
    }
    expect(ticks).toBeLessThan(900);
    expect(r.x).toBeGreaterThan(100);
    expect(r.y).toBeLessThan(-20);
    for (const k of FLOATS) {
      expect(Number.isFinite(r[k])).toBe(true);
    }
    expect(drive(r, input(0), yard)).toBe(true);
  });

  it('keeps every field float32 and finite over random driving', () => {
    // Hills of up to 3 m a cell round a flat yard with walls, steps, a slab overhead and a ramp.
    const hash = (i: number, j: number): number => {
      const h = Math.imul(Math.imul(i, 374761393) ^ Math.imul(j, 668265263), 1274126177);
      return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
    };
    const brushes = [
      box([10, -1, -20], [11, 4, 20]),
      box([-20, -1, 10], [20, 3, 11]),
      box([-25, -1, -25], [-15, 0.5, -15]),
      box([-15, -1, -25], [-5, 1, -15]),
      box([-3, -1, -3], [-2.5, 2, 6]),
      box([14, -1, -6], [22, 2.5, 6]),
      box([-28, 2.2, -5], [-18, 2.6, 5]),
      box([60, -1, 30], [90, 6, 60]),
    ];
    const w = land((x, z) => {
      if (Math.abs(x) < 30 && Math.abs(z) < 30) {
        return 0;
      }
      return ramp(20)(x, z) || 3 * hash(Math.round(x / 4), Math.round(z / 4));
    }, brushes);
    let [fast, high, flown] = [0, 0, 0];
    const wrong: string[] = [];
    for (let seed = 1; seed <= 6; seed++) {
      let s = seed;
      const rnd = (): number => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
      const r = rover(w, (rnd() - 0.5) * 40, (rnd() - 0.5) * 16 - 10, rnd() * 6);
      let [keys, yaw, turn] = [0, r.yaw, 0];
      for (let k = 0; k < 6000; k++) {
        if (k % 20 === 0) {
          keys =
            (rnd() < 0.75 ? KEY.FORWARD : 0) |
            (rnd() < 0.15 ? KEY.BACK : 0) |
            (rnd() < 0.15 ? KEY.JUMP : 0);
          turn = rnd() < 0.2 ? (rnd() - 0.5) * 18 : (rnd() - 0.5) * 0.3;
          // Now and then back toward the yard, and its walls.
          yaw = rnd() < 0.05 ? toward(r.x, r.z, 0, 0) : yaw;
        }
        yaw += turn / 60;
        // A step in a hundred with nobody at the wheel.
        const i = rnd() < 0.01 ? undefined : onWire({ seq: k, keys, yaw, pitch: 0 });
        const fell = drive(r, i, w);
        // Wedged between two walls it is pressed into one, never through.
        const walled = footprint(r).every(([x, y, z]) =>
          brushes.every(({ min, max }) => {
            const dx = x - Math.min(Math.max(x, min[0]), max[0]);
            const dz = z - Math.min(Math.max(z, min[2]), max[2]);
            return min[1] > y || max[1] < y + BODY_H || dx * dx + dz * dz > (RB / 2) ** 2;
          }),
        );
        const checks: [string, boolean][] = [
          ['fell', !fell],
          [
            'float32',
            [...FLOATS, 'steer' as const].every(f => Number.isFinite(r[f]) && r[f] === f32(r[f])),
          ],
          ['seats', r.driver === NOBODY && r.rider === NOBODY],
          ['yaw', r.yaw >= 0 && r.yaw < 2 * Math.PI + 1e-6],
          ['tilt', Math.max(Math.abs(r.pitch), Math.abs(r.roll)) <= f32(ROVER.TILT)],
          ['lock', Math.abs(r.steer) <= f32(ROVER.SMAX)],
          ['bound', (r.x * r.x + r.z * r.z) / 9e4 < 1 + 1e-6],
          ['ground', r.y > ground(w, r.x, r.z)],
          ['wall', walled],
        ];
        for (const [what, ok] of checks) {
          if (!ok) {
            wrong.push(`${what}: seed ${seed}, step ${k}`);
          }
        }
        fast = Math.max(fast, speeds(r).all);
        high = Math.max(high, r.y - ground(w, r.x, r.z));
        flown += +flying(r, w);
      }
    }
    expect(wrong).toEqual([]);
    // It did drive: at speed, off the ground, and no faster than a fall makes it.
    expect(fast).toBeGreaterThan(12);
    expect(fast).toBeLessThan(40);
    expect(high).toBeGreaterThan(3);
    expect(flown).toBeGreaterThan(600);
  });

  it('ends bit for bit the same on two runs of the same inputs, and from a copy of its state', () => {
    const w = land(ramp(20), [box([70, -1, -30], [71, 5, 30]), box([-20, -1, 5], [-10, 0.5, 15])]);
    const inputs: Input[] = [];
    let s = 7;
    const rnd = (): number => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    let [keys, yaw] = [0, EAST];
    for (let k = 0; k < 1800; k++) {
      if (k % 15 === 0) {
        keys = (rnd() < 0.8 ? KEY.FORWARD : KEY.BACK) | (rnd() < 0.2 ? KEY.JUMP : 0);
        yaw += (rnd() - 0.5) * 1.5;
      }
      inputs.push(onWire({ seq: k, keys, yaw, pitch: 0 }));
    }
    const a = rover(w, 0, 0, EAST);
    const b = rover(w, 0, 0, EAST);
    let c: Rover | undefined;
    inputs.forEach((i, k) => {
      drive(a, i, w);
      drive(b, i, w);
      // The predictor's replay: nothing but the state goes on, as the snapshot carries it.
      if (k === 900) {
        c = JSON.parse(JSON.stringify(a)) as Rover;
      } else if (c) {
        drive(c, i, w);
      }
    });
    expect(Math.abs(a.x) + Math.abs(a.z)).toBeGreaterThan(20);
    for (const k of [...FLOATS, 'steer'] as const) {
      expect(Object.is(a[k], b[k])).toBe(true);
      expect(Object.is(a[k], c![k])).toBe(true);
    }
  });
});
