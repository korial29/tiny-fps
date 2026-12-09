import { describe, expect, it } from 'vitest';
import { SWAY_MAX } from './data';
import { createSway } from './sway';

/** Turns the look at `rate` rad/s across (and `up` rad/s up) for `seconds`, at `hz` frames a second. */
const turn = (s = createSway(), rate = 0, up = 0, seconds = 1, hz = 60, from = [0, 0]) => {
  const dt = 1 / hz;
  for (let t = 0; t < seconds - 1e-9; t += dt) {
    from[0] += rate * dt;
    from[1] += up * dt;
    s.update(dt, from[0], from[1]);
  }
  return s;
};

describe('weapon sway', () => {
  it('stays still while the look does', () => {
    expect(turn().hand).toEqual([0, 0, 0]);
  });

  it('trails a turn and cants into it', () => {
    // Positive yaw turns left: the hands lag right (negative) and roll left.
    const [y, p, r] = turn(createSway(), 1, 0.5).hand;
    expect(y).toBeCloseTo(-0.03, 3);
    expect(p).toBeCloseTo(-0.015, 3);
    expect(r).toBeLessThan(0);
  });

  it('keeps a fast flick within its bounds', () => {
    const [y, p] = turn(createSway(), 20, -20).hand;
    expect(Math.abs(y)).toBeLessThanOrEqual(SWAY_MAX[0] * 1.01);
    expect(p).toBeLessThanOrEqual(SWAY_MAX[1] * 1.01);
  });

  it('swings past the look on a stop, then settles', () => {
    const at = [0, 0];
    const s = turn(createSway(), 2, 0, 0.5, 60, at);
    let most = 0;
    for (let i = 0; i < 15; i++) {
      s.update(1 / 60, at[0], at[1]);
      most = Math.max(most, s.hand[0]);
    }
    expect(most).toBeGreaterThan(0.002);
    turn(s, 0, 0, 1, 60, at);
    expect(Math.abs(s.hand[0])).toBeLessThan(1e-4);
  });

  it('settles alike at 30 and 144 frames a second', () => {
    const a = turn(createSway(), 1.5, 0, 0.4, 30).hand[0];
    const b = turn(createSway(), 1.5, 0, 0.4, 144).hand[0];
    expect(a).toBeCloseTo(b, 2);
  });

  it('takes a jump of the look (a respawn) and a wrap of the yaw for no turn', () => {
    const s = createSway();
    s.update(1 / 60, 0, 0);
    s.update(1 / 60, 2, 0);
    expect(s.hand[0]).toBe(0);
    const w = createSway();
    w.update(1 / 60, Math.PI - 0.001, 0);
    w.update(1 / 60, -Math.PI + 0.001, 0);
    expect(Math.abs(w.hand[0])).toBeLessThan(0.01);
  });

  it('holds still in a frozen frame', () => {
    const s = turn(createSway(), 1);
    const was = [...s.hand];
    s.update(0, 5, 0);
    expect(s.hand).toEqual(was);
  });
});
