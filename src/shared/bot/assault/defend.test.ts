// The landing's defenders shoot worse than the attackers (the user, 2026-12-31: the landing is too
// hard): on open ground, the same bot with the same foe, on one side then on the other.
import { describe, expect, it } from 'vitest';
import { coldGun } from '../../assault/gun';
import { spawn } from '../../physics';
import { FLAG, KEY, TEX } from '../../types';
import type { FlagState } from '../../types';
import { build } from '../../world';
import { LANDING } from '../../../../test/assault';
import { Bot } from '..';
import type { AssaultSight } from '.';

const world = build({
  brushes: [{ min: [-50, -5, -50], max: [50, 0, 50], top: TEX.TILE, side: TEX.TILE }],
  teams: [
    { base: [0, 0, 40], spawns: [[0, 0, 10, 0]] },
    { base: [0, 0, -40], spawns: [[0, 0, -10, Math.PI]] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

/**
 * The share of a red bot's shots that pass 0.8 m or more beside a blue player standing 10 m ahead,
 * while red attacks (`attack` 0) or defends (1).
 */
const wide = (attack: number): number => {
  const assault: AssaultSight = {
    def: LANDING,
    attack,
    fallen: [false, false],
    guns: [coldGun(), coldGun()],
    lanes: [],
    shells: [],
    t: 100,
  };
  let shots = 0;
  let past = 0;
  for (let id = 0; id < 8; id++) {
    const bot = new Bot(id, 7);
    const me = { id, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 60, mag: 30 } };
    const foe = { id: 9, team: 1, state: { ...spawn(1, world, 0, 1), x: 0, z: 0 } };
    for (let k = 0; k < 600; k++) {
      const i = bot.think({ me, others: [foe], flags: [home, home], world, assault });
      me.state.yaw = i.yaw;
      me.state.held = 0;
      if (i.keys & KEY.FIRE) {
        const want = Math.atan2(-(foe.state.x - me.state.x), -(foe.state.z - me.state.z));
        const off = Math.abs(Math.atan2(Math.sin(i.yaw - want), Math.cos(i.yaw - want)));
        me.state.shots = (me.state.shots + 1) & 255;
        shots++;
        past += off > 0.08 ? 1 : 0;
      }
    }
  }
  expect(shots).toBeGreaterThan(200);
  return past / shots;
};

describe('the landing’s defenders', () => {
  it('send more of their shots past than the same bots attacking', () => {
    // About 0.4 of the shots go past at the default skill, 0.66 for a defender.
    expect(wide(1)).toBeGreaterThan(wide(0) + 0.12);
  });
});
