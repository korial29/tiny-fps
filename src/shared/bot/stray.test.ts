// A ninja bot's katana goes wide now and then (the user, 2026-12-24); another class's never does.
import { describe, expect, it } from 'vitest';
import { CUTS } from '../constants/blade';
import { step } from '../gun';
import { KITS, ROLE } from '../kit';
import { spawn } from '../physics';
import { FLAG, KEY, TEX } from '../types';
import type { FlagState } from '../types';
import { build } from '../world';
import { NINJA_STRAY, STRAY_YAW } from './constants';
import { Bot } from './index';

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
const HANDS = KEY.FIRE | KEY.SPECIAL | KEY.BLADE;

/** How far off a foe 2 m ahead (radians) a bot of the class `role` looks as each of its cuts strikes. */
const cuts = (role: number): number[] => {
  const kit = KITS[role];
  const state = { ...spawn(0, world, 0, 0), blade: true, wield: true };
  const me = { id: 0, team: 0, state };
  const foe = { id: 9, team: 1, state: { ...spawn(9, world, 0, 1), x: 0, z: state.z - 2 } };
  const bot = new Bot(0, 4);
  const offs: number[] = [];
  for (let seq = 0; seq < 6000; seq++) {
    const i = bot.think({ me, others: [foe], flags: [home, home], world, kit });
    const was = state.swing ?? 0;
    step(state, { ...i, keys: i.keys & HANDS, seq }, world, 0, true, [], kit);
    const at = CUTS[state.cut ?? 0].ticks - CUTS[state.cut ?? 0].strike;
    if (was > at && (state.swing ?? 0) <= at) {
      offs.push(Math.abs(Math.atan2(Math.sin(i.yaw), Math.cos(i.yaw))));
    }
  }
  return offs;
};

describe('a bot’s katana', () => {
  it('goes wide NINJA_STRAY of the time in a ninja’s hands, past the arc of its cuts', () => {
    const offs = cuts(ROLE.NINJA);
    expect(offs.length).toBeGreaterThan(80);
    const wide = offs.filter(a => a > STRAY_YAW - 0.3);
    expect(wide.length / offs.length).toBeGreaterThan(NINJA_STRAY - 0.1);
    expect(wide.length / offs.length).toBeLessThan(NINJA_STRAY + 0.1);
  });

  it('never does in a marine’s', () => {
    const offs = cuts(ROLE.MARINE);
    expect(offs.length).toBeGreaterThan(40);
    expect(Math.max(...offs)).toBeLessThan(STRAY_YAW - 0.3);
  });
});
