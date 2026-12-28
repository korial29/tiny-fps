import { describe, expect, it } from 'vitest';
import { ceiling as world } from '../../../test/ceiling';
import { PLAYER_H } from '../constants/core';
import { CEILING } from '../constants/health';
import { step } from '../gun';
import { KITS, ROLE } from '../kit';
import type { Kit } from '../kit';
import { move, spawn, stumble } from '../physics';
import { EV, KEY, MODE, SIDE } from '../types';
import type { PlayerState } from '../types';
import { HANG } from './ceiling';
import { hold } from './mount';
import { overhead } from './state';

const XENO = KITS[ROLE.XENO];
const BROOD: Kit = { ...XENO, ceiling: HANG };
const { FORWARD, SPRINT, JUMP, CROUCH, RIGHT } = KEY;
/** Yaws: east to the wall, west along the ceiling, south to the hanging block. */
const [EAST, WEST, SOUTH] = [-Math.PI / 2, Math.PI / 2, Math.PI];

const put = (x: number, z = 0): PlayerState => ({ ...spawn(1, world, 0, 0, BROOD), x, y: 0, z });
/** Held at x under a ceiling whose underside is at `over`. */
const under = (x: number, over: number, z = 0): PlayerState => {
  const p = put(x, z);
  hold(p, over);
  return p;
};
const go = (
  p: PlayerState,
  keys: number,
  yaw: number,
  ticks: number,
  kit = BROOD,
  see?: (p: PlayerState) => void,
  pitch = 0,
) => {
  for (let k = 0; k < ticks; k++) {
    move(p, { seq: 0, keys, yaw, pitch }, world, 0, [], kit);
    see?.(p);
  }
  return p;
};

describe('under a ceiling', () => {
  it('goes up the wall and on under it', () => {
    const p = go(put(0), FORWARD | SPRINT, EAST, 90);
    expect([p.mode, p.wall]).toEqual([MODE.CLING, SIDE.CEILING]);
    expect(p.y).toBe(Math.fround(5 - CEILING.H));
  });

  it('is not for a human xenomorph: he stays on the wall', () => {
    const p = go(put(0), FORWARD | SPRINT, EAST, 90, XENO);
    expect([p.mode, p.wall]).toEqual([MODE.CLING, SIDE.EAST]);
    expect(p.y + PLAYER_H).toBeCloseTo(5, 5);
  });

  it('crosses it over steps down and up, never in the rock nor off it', () => {
    const p = under(1.5, 5);
    const seen = new Set<number>();
    go(p, FORWARD, WEST, 100, BROOD, q => {
      expect(overhead(q)).toBe(true);
      seen.add(Math.round((q.y + CEILING.H) * 10) / 10);
    });
    expect([...seen]).toEqual([5, 4.6, 5.1]);
    expect(p.x).toBeLessThan(-3.4);
  });

  it('is a floor to its keys: aside and still too', () => {
    const p = under(-1.5, 4.6);
    go(p, RIGHT, WEST, 30);
    expect(p.z).toBeLessThan(-0.5);
    const { x, y, z } = p;
    go(p, 0, WEST, 600);
    expect([p.x, p.y, p.z, p.vx, p.vy, p.vz, overhead(p)]).toEqual([x, y, z, 0, 0, 0, true]);
  });

  it('is stopped by what hangs lower than a step', () => {
    const p = go(under(-1.5, 4.6, 4), FORWARD | SPRINT, SOUTH, 60);
    expect(overhead(p)).toBe(true);
    expect(p.z).toBeCloseTo(5.6, 2);
  });

  it('falls clean off an edge, feet first to the floor', () => {
    const p = under(-5, 5.1);
    let off: PlayerState | undefined;
    go(p, FORWARD | SPRINT, WEST, 20, BROOD, q => {
      off ??= q.mode === MODE.AIR ? { ...q } : undefined;
    });
    expect(off!.x).toBeLessThan(-6.39);
    expect(off!.x).toBeGreaterThan(-6.8);
    expect(off!.vy).toBeLessThanOrEqual(0);
    go(p, 0, WEST, 90);
    expect([p.y, p.ground, p.wall]).toEqual([0, true, SIDE.NONE]);
  });

  it('leaps where it looks, down at least, and lets go with crouch', () => {
    const p = under(-1.5, 4.6);
    go(p, JUMP, WEST, 1, BROOD, undefined, -1);
    expect(p.mode).toBe(MODE.AIR);
    expect(p.vy).toBeLessThan(-8);
    expect(p.vx).toBeLessThan(-5);
    expect(p.y + PLAYER_H).toBeLessThanOrEqual(4.6);
    const level = go(under(-1.5, 4.6), JUMP, WEST, 1);
    expect(level.vy).toBeLessThan(-3);
    const q = go(under(-1.5, 4.6), CROUCH, WEST, 1);
    expect([q.mode, q.vx]).toEqual([MODE.AIR, 0]);
  });

  it('is thrown off by a stumble, its head under the rock', () => {
    const p = under(-1.5, 4.6);
    stumble(p, 1, 0);
    expect(p.mode).toBe(MODE.AIR);
    expect(p.y + PLAYER_H).toBeCloseTo(4.6, 5);
  });

  it('falls killed, off the ceiling and off the wall', () => {
    for (const p of [under(-1.5, 4.6), go(put(1), FORWARD | SPRINT, EAST, 25)]) {
      expect(p.mode).toBe(MODE.CLING);
      p.down = 200;
      let landed = false;
      for (let k = 0; k < 90; k++) {
        step(p, { seq: 0, keys: 0, yaw: 0, pitch: 0 }, world, 1, true, [], BROOD);
        landed ||= !!(p.ev & EV.LAND);
      }
      expect([landed, p.y]).toEqual([true, 0]);
    }
  });
});
