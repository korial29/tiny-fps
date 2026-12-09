import { describe, expect, it } from 'vitest';
import { PLAYER_R } from '../constants/core';
import { HEAD_FROM, HEAD_R, PLASMA_R } from '../constants/guns';
import { STILL, heightOf } from '../physics';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import { headOn } from './line';

/** A body standing at the origin, his feet at y 0. */
const f = { ...STILL, x: 0, y: 0, z: 0, yaw: 0, mode: MODE.GROUND } as PlayerState;
const H = heightOf(f);
const REACH = PLAYER_R + PLASMA_R;
/** A level line from 10 m west, at the height `y`, `z` beside his axis. */
const level = (y: number, z = 0) => headOn(f, [-10, y, z], [1, 0, 0], REACH);

describe('headOn(): the line through the head', () => {
  it('takes a level eye shot at a foe of his height, dead centre, as one', () => {
    expect(H).toBeCloseTo(1.8, 9);
    expect(level(1.6)).toBe(true);
  });

  it('starts at HEAD_FROM of the height, to the top', () => {
    expect(level(H * HEAD_FROM + 1e-6)).toBe(true);
    expect(level(H * HEAD_FROM - 0.01)).toBe(false);
    expect(level(H - 1e-6)).toBe(true);
    // The shoulders and the chest are the body's.
    expect(level(1.45)).toBe(false);
  });

  it('is HEAD_R round his axis: 0.25 m beside it is not', () => {
    expect(level(1.6, HEAD_R - 0.01)).toBe(true);
    expect(level(1.6, -(HEAD_R - 0.01))).toBe(true);
    expect(level(1.6, HEAD_R + 0.01)).toBe(false);
    expect(level(1.6, 0.25)).toBe(false);
  });

  it('moves down with a crouch, by heightOf()', () => {
    const low = { ...f, mode: MODE.CROUCH } as PlayerState;
    const h = heightOf(low);
    expect(h).toBeLessThan(H);
    const at = (y: number) => headOn(low, [-10, y, 0], [1, 0, 0], REACH);
    expect(at(h * HEAD_FROM + 0.02)).toBe(true);
    expect(at(h * HEAD_FROM - 0.02)).toBe(false);
    // Under the standing head's band, yet his.
    expect(h * HEAD_FROM + 0.02).toBeLessThan(H * HEAD_FROM);
  });

  it('judges a slanted line where it passes the axis inside the body, not where it enters', () => {
    // Down at 45° through his axis at the chest: it enters by the side of the top, but meets the
    // axis at 1.2 m.
    const s = Math.SQRT1_2;
    expect(headOn(f, [-1, 2.2, 0], [s, -s, 0], REACH)).toBe(false);
    // The same line through his axis at 1.65 m: the head.
    expect(headOn(f, [-1, 2.65, 0], [s, -s, 0], REACH)).toBe(true);
    // Straight down onto his crown: on the axis, the top of the body.
    expect(headOn(f, [0, 5, 0], [0, -1, 0], REACH)).toBe(true);
    expect(headOn(f, [0.3, 5, 0], [0, -1, 0], REACH)).toBe(false);
  });
});
