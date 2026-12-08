import { describe, expect, it } from 'vitest';
import { EV } from '../../shared/types';
import { EASE, blend, channel, cue, eased, fire, length, playing, sample, tick } from './clip';
import type { Clip } from './clip';

const C: Clip = {
  at: [0, 0.1, 0.3],
  keys: [
    [0, 10],
    [1, 20],
    [0.5, 20],
  ],
  ease: [0, EASE.LINEAR, EASE.SMOOTH],
};

describe('eased', () => {
  it('starts at 0 and ends at 1 for every easing, kept within [0, 1] outside', () => {
    for (const e of Object.values(EASE)) {
      expect(eased(e, 0)).toBeCloseTo(0, 9);
      expect(eased(e, 1)).toBeCloseTo(1, 9);
      expect(eased(e, -3)).toBeCloseTo(0, 9);
      expect(eased(e, 4)).toBeCloseTo(1, 9);
    }
  });

  it('overshoots by about a tenth with BACK, leaving and settling onto the key with no speed', () => {
    let top = 0;
    for (let u = 0; u <= 1; u += 0.01) {
      top = Math.max(top, eased(EASE.BACK, u));
    }
    expect(top).toBeGreaterThan(1.08);
    expect(top).toBeLessThan(1.12);
    // The slope at either end is nil: the limb sets off and comes to rest on the pose, no frame jumps.
    expect((eased(EASE.BACK, 1) - eased(EASE.BACK, 0.999)) / 0.001).toBeCloseTo(0, 1);
    expect(eased(EASE.BACK, 0.001) / 0.001).toBeCloseTo(0, 1);
  });

  it('is fast away with OUT and fast in with IN', () => {
    expect(eased(EASE.OUT, 0.25)).toBeGreaterThan(0.25);
    expect(eased(EASE.IN, 0.25)).toBeLessThan(0.25);
  });
});

describe('a clip', () => {
  it('holds its first key before 0 and its last after the end', () => {
    expect(channel(C, 0, -1)).toBe(0);
    expect(channel(C, 0, 5)).toBe(0.5);
    expect(channel(C, 1, 5)).toBe(20);
  });

  it('goes through each key at its time, eased between', () => {
    expect(channel(C, 0, 0.1)).toBeCloseTo(1, 9);
    expect(channel(C, 0, 0.05)).toBeCloseTo(0.5, 9);
    // Smoothstep half way: the middle of the way.
    expect(channel(C, 0, 0.2)).toBeCloseTo(0.75, 9);
  });

  it('runs a lagging channel late: it holds the first key that long', () => {
    const lagged: Clip = { ...C, lag: [0, 0.05] };
    expect(channel(lagged, 1, 0.05)).toBe(10);
    expect(channel(lagged, 1, 0.1)).toBeCloseTo(15, 9);
    expect(length(lagged)).toBeCloseTo(0.35, 9);
    expect(length(C)).toBeCloseTo(0.3, 9);
  });

  it('samples into the row it is given, every channel', () => {
    const out = [0, 0];
    expect(sample(C, 0.05, out)).toBe(out);
    expect(out).toEqual([channel(C, 0, 0.05), channel(C, 1, 0.05)]);
    expect(blend([0, 2], [1, 4], 0.5, out)).toEqual([0.5, 3]);
  });
});

describe('a cue', () => {
  it('starts on its events only and plays for the length of its clip', () => {
    const q = cue();
    expect(playing(q, C)).toBe(false);
    expect(fire(q, EV.LAND, EV.JUMP)).toBe(false);
    expect(fire(q, EV.JUMP | EV.LAND, EV.JUMP)).toBe(true);
    expect(q.t).toBe(0);
    // Any time step: what counts is the time.
    for (const dt of [0.007, 0.033, 0.016, 0.051, 0.02]) {
      tick(q, dt);
    }
    expect(q.t).toBeCloseTo(0.127, 9);
    expect(playing(q, C)).toBe(true);
    tick(q, 0.2);
    expect(playing(q, C)).toBe(false);
  });
});
