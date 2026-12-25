// The Jarl's body for the hits (survival/crawler/body.ts, headshot/line.ts): his own size and head, and
// every other body as it was.
import { describe, expect, it } from 'vitest';
import { player } from '../../../../test/snapshot';
import { HEAD_FROM, HEAD_R } from '../../constants/guns';
import { PLAYER_H, PLAYER_R } from '../../constants/core';
import { headOn } from '../../headshot/line';
import { aimedAt, girthOf, headOf, tallOf } from '../../survival/crawler/body';
import type { PlayerState } from '../../types';
import { GIANT_BOX, GIANT_HEAD } from './data';

const man = player(0) as PlayerState;
const giant: PlayerState = { ...man, giant: true };

describe('the Jarl’s body', () => {
  it('is 0.58 m round and 2.6 m tall, a man’s left as it was', () => {
    expect([girthOf(giant), tallOf(giant)]).toEqual([...GIANT_BOX]);
    expect([girthOf(man), tallOf(man)]).toEqual([PLAYER_R, PLAYER_H]);
    expect(aimedAt(man, 1.2)).toBe(1.2);
    expect(aimedAt(giant, 1.2)).toBeCloseTo((1.2 * 2.6) / PLAYER_H, 10);
    expect(headOf(man)).toEqual([HEAD_R, PLAYER_H]);
  });

  it('has his head at its height, wider than a man’s', () => {
    // A level line from 5 m off, at height `y` and `side` off his axis.
    const at = (f: PlayerState, y: number, side = 0) =>
      headOn(f, [f.x + side, f.y + y, f.z + 5], [0, 0, -1], girthOf(f));
    expect(at(giant, 2.4)).toBe(true);
    expect(at(giant, GIANT_BOX[1] * HEAD_FROM - 0.05)).toBe(false);
    // A man's head height meets his chest.
    expect(at(giant, 1.6)).toBe(false);
    expect(at(giant, 2.4, GIANT_HEAD - 0.01)).toBe(true);
    expect(at(giant, 2.4, GIANT_HEAD + 0.01)).toBe(false);
    expect(at(man, 1.6)).toBe(true);
    expect(at(man, 1.6, HEAD_R + 0.01)).toBe(false);
  });
});
