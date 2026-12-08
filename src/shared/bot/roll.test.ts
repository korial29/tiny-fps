// A bot's big drop: it presses crouch just before the floor, to roll rather than land hard, where
// the floor holds the roll (the user, 2026-12-08).
import { describe, expect, it } from 'vitest';
import { Bot } from './index';
import type { Seen } from './index';
import { move, spawn } from '../physics';
import { FLAG, KEY, MODE, TEX } from '../types';
import type { FlagState } from '../types';
import { build } from '../world';
import type { Brush } from '../world';

const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
const box = (min: Brush['min'], max: Brush['max']): Brush => ({
  min,
  max,
  top: TEX.TILE,
  side: TEX.TILE,
});

/**
 * A bot let fall from `y` over the top at the origin (a floor 100 m across, or a pillar `w` metres
 * wide on a floor 10 m under it), moving at `speed` toward -z: the mode it lands in, and whether it
 * pressed crouch on the way.
 */
const fall = (y: number, speed: number, w = 100) => {
  const world = build({
    brushes: [box([-50, -15, -50], [50, -10, 50]), box([-w / 2, -10, -w / 2], [w / 2, 0, w / 2])],
    teams: [
      { base: [40, 0, 40], spawns: [[0, 0, 0, 0]] },
      { base: [-40, 0, -40], spawns: [[0, 0, 0, Math.PI]] },
    ],
    floor: -30,
    sun: { dir: [0, 1, 0], color: [1, 1, 1] },
    sky: [
      [0, 0, 1],
      [1, 1, 1],
    ],
  });
  const bot = new Bot(0, 7);
  const p = { ...spawn(0, world, 0, 0), y, vz: -speed, mode: MODE.AIR, ground: false, coyote: 0 };
  const me: Seen = { id: 0, team: 0, state: p };
  let crouched = false;
  for (let k = 0; k < 240 && !p.ground; k++) {
    const i = bot.think({ me, others: [], flags: [home, home], world });
    crouched ||= (i.keys & KEY.CROUCH) !== 0;
    move(p, { keys: i.keys & KEY.CROUCH, yaw: p.yaw, pitch: 0, seq: k }, world);
  }
  return { mode: p.mode, crouched };
};

describe('Bot: the roll out of a big drop', () => {
  it('rolls out of a 5 m drop onto open floor', () => {
    expect(fall(5, 4)).toEqual({ mode: MODE.ROLL, crouched: true });
  });

  it('lands a 2 m drop on its feet, without a crouch', () => {
    expect(fall(2, 4)).toEqual({ mode: MODE.GROUND, crouched: false });
  });

  it('lands hard on a pillar too small for the roll, rather than roll off it', () => {
    expect(fall(5, 0.5, 2)).toEqual({ mode: MODE.HARD, crouched: false });
  });
});
