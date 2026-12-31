import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { STRIKE, step } from '../gun';
import { KITS, ROLE } from '../kit';
import { spawn } from '../physics';
import { launch } from '../plasma';
import { hpOf } from '../ninja/constants';
import { KEY, TEX } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';
import {
  CROSSBOW_COOL,
  CROSSBOW_HP,
  CROSSBOW_MAG,
  CROSSBOW_MAX,
  CROSSBOW_RANGE,
  CROSSBOW_RELOAD,
  QUARREL,
} from './constants';

const NINJA = KITS[ROLE.NINJA];
const HELD = KEY.BLADE | KEY.RAIL;
const world = build({
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: duo([
    [0, 1, 0, 0],
    [40, 1, 0, 0],
  ]),
} as Parameters<typeof build>[0]);

const armed = (): PlayerState => {
  const p = spawn(0, world, 0, 0, NINJA);
  [p.rockets, p.tubes] = [CROSSBOW_MAX, CROSSBOW_MAG];
  return p;
};
const run = (p: PlayerState, keys: number) =>
  step(
    p,
    { seq: 0, keys, yaw: 0, pitch: 0 } as Parameters<typeof step>[1],
    world,
    0,
    true,
    [],
    NINJA,
  );

describe("the ninja's crossbow", () => {
  it('shoots a bolt each CROSSBOW_COOL ticks while FIRE is held, then swaps its magazine', () => {
    const p = armed();
    const shots: number[] = [];
    for (let t = 0; t < CROSSBOW_COOL * CROSSBOW_MAG; t++) {
      if (run(p, HELD | KEY.FIRE) === STRIKE.SHOT) {
        shots.push(t);
      }
    }
    expect(shots).toEqual(Array.from({ length: CROSSBOW_MAG }, (_, k) => k * CROSSBOW_COOL));
    expect(p.rockets).toBe(CROSSBOW_MAX - CROSSBOW_MAG);
    for (let t = 0; t < CROSSBOW_RELOAD; t++) {
      run(p, HELD);
    }
    expect([p.tubes, p.reload]).toEqual([CROSSBOW_MAG, 0]);
  });

  it('sends a bolt of its own kind down the look', () => {
    const p = armed();
    run(p, HELD | KEY.FIRE);
    expect(launch(p, 0)).toMatchObject({ power: QUARREL, left: CROSSBOW_RANGE });
    expect(hpOf(QUARREL)).toBe(CROSSBOW_HP);
  });

  it('fires nothing once its last bolt is gone', () => {
    const p = armed();
    [p.rockets, p.tubes] = [1, 1];
    expect(run(p, HELD | KEY.FIRE)).toBe(STRIKE.SHOT);
    for (let t = 0; t < CROSSBOW_RELOAD * 2; t++) {
      expect(run(p, HELD | KEY.FIRE)).toBe(STRIKE.NONE);
    }
    expect(p.rockets).toBe(0);
  });
});
