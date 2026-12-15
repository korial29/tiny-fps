import { describe, expect, it } from 'vitest';
import {
  climb,
  climbed,
  cooled,
  hitPitch,
  shotPitch,
  joltOf,
  bodyAt,
  plasma,
  series,
  settle,
} from './pistol';
import { player } from './testing';
import { thrownBack } from '../soldier/data/animate';
import { NADE } from '../../shared/constants/guns';

describe('the pistol’s punch (the user, 2026-12-12)', () => {
  it('climbs with a series, then gives the look back, all of it', () => {
    const [c, ctl] = [climb(), { pitch: 0.2 }];
    settle(c, ctl, false);
    for (let k = 0; k < 24; k++) {
      const shot = k % 8 === 0;
      if (shot) {
        ctl.pitch += 0.012;
        climbed(c, 0.012);
      }
      settle(c, ctl, shot);
    }
    // Eight steps between two shots: no drop inside the series.
    expect(ctl.pitch).toBeCloseTo(0.236, 9);
    for (let k = 0; k < 90; k++) {
      settle(c, ctl, false);
    }
    expect(ctl.pitch).toBeCloseTo(0.2, 6);
  });

  it('never takes the look under an aim the player has pulled down himself', () => {
    const [c, ctl] = [climb(), { pitch: 0 }];
    ctl.pitch += 0.05;
    climbed(c, 0.05);
    settle(c, ctl, true);
    ctl.pitch -= 0.05;
    for (let k = 0; k < 90; k++) {
      settle(c, ctl, false);
    }
    expect(ctl.pitch).toBeCloseTo(0, 9);
  });

  it('raises the hits in pitch as they follow each other, back to 1 after a pause', () => {
    const s = series();
    const run = [0, 200, 400].map(t => hitPitch(s, t));
    expect(run[0]).toBe(1);
    expect(run[1]).toBeGreaterThan(run[0]);
    expect(run[2]).toBeGreaterThan(run[1]);
    expect(hitPitch(s, 3000)).toBe(1);
  });

  it('finds the body a ball burst on, and none on a wall', () => {
    const [a, b] = [player({ id: 2, x: 5 }), player({ id: 3, x: 6 })];
    expect(bodyAt([4.5, a.y + 1, 0 + a.z], [a, b])?.id).toBe(2);
    expect(bodyAt([4.5, a.y + 4, a.z], [a, b])).toBeUndefined();
    expect(bodyAt([2, a.y + 1, a.z], [a, b])).toBeUndefined();
    expect([1, 5, 0, NADE].map(k => plasma([[0, 0, 0], k]))).toEqual([true, true, false, false]);
  });

  it('throws a body the way the ball flew, with the shoulder it struck', () => {
    // Yaw 0 faces -z, his right is +x. A ball flying +z comes at his face.
    const p = player({ yaw: 0, x: 0, z: 0 });
    const front = joltOf(p, [0.3, 1.4, -0.4], [0, 0, 1]);
    expect(front[0]).toBeCloseTo(1);
    expect(front[1]).toBeGreaterThan(0.5);
    expect(joltOf(p, [-0.3, 1.4, 0.4], [0, 0, -1])[0]).toBeCloseTo(-1);
    expect(joltOf(p, [-0.3, 1.4, 0.4], [0, 0, -1])[1]).toBeLessThan(-0.5);
  });

  it('starts from rest, peaks and springs back to rest', () => {
    expect([1, 0.8, 0].map(thrownBack)).toEqual([0, expect.closeTo(1, 9), 0]);
  });
});

describe('the pistol cooling after a series (the user, 2026-12-15)', () => {
  it('plays its tail once, 140 ms after a series of three shots or more, and never after one or two', () => {
    const s = series();
    const done = { at: -Infinity };
    shotPitch(s, 0);
    shotPitch(s, 116);
    expect(cooled(s, 400, done)).toBe(false);
    shotPitch(s, 1000);
    shotPitch(s, 1116);
    shotPitch(s, 1232);
    expect(cooled(s, 1300, done)).toBe(false);
    expect(cooled(s, 1372, done)).toBe(true);
    expect(cooled(s, 1500, done)).toBe(false);
  });
});
