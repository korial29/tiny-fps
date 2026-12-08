// A bot's dodge in a fight: no jump aside where it would land over a drop.
import { describe, expect, it } from 'vitest';
import { Bot } from './index';
import type { Seen } from './index';
import { spawn } from '../physics';
import { FLAG, KEY, MODE, TEX } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build } from '../world';

const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

/** The keys a bot at the origin presses over `n` ticks, fighting an enemy 15 m ahead, on a floor `w` metres wide under `g` gravity. */
const fight = (
  w: number,
  g: number,
  n = 6000,
  o: Partial<PlayerState> | ((k: number) => Partial<PlayerState>) = {},
): number[] => {
  const world = build({
    brushes: [{ min: [-w / 2, -5, -50], max: [w / 2, 0, 50], top: TEX.TILE, side: TEX.TILE }],
    teams: [
      { base: [0, 0, 40], spawns: [[0, 0, 0, 0]] },
      { base: [0, 0, -40], spawns: [[0, 0, -15, Math.PI]] },
    ],
    floor: -20,
    gravity: g,
    sun: { dir: [0, 1, 0], color: [1, 1, 1] },
    sky: [
      [0, 0, 1],
      [1, 1, 1],
    ],
  });
  const bot = new Bot(0, 7);
  const me: Seen = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 60, mag: 30 } };
  const foe: Seen = { id: 9, team: 1, state: { ...spawn(1, world, 0, 1), x: 0, z: -15 } };
  const keys: number[] = [];
  for (let k = 0; k < n; k++) {
    // Held where it stands: only its keys are looked at.
    Object.assign(me.state, { x: 0, z: 0, held: 0, ...(typeof o === 'function' ? o(k) : o) });
    keys.push(bot.think({ me, others: [foe], flags: [home, home], world }).keys);
  }
  return keys;
};

describe('Bot: the dodge', () => {
  it('jumps aside now and then on a wide floor, never on a strip a jump would carry it off', () => {
    expect(fight(60, 1).some(k => k & KEY.JUMP)).toBe(true);
    // 4 m wide: room to strafe, none for a jump's 8 m aside under the moon's half gravity.
    const strip = fight(4, 0.5);
    expect(strip.some(k => k & (KEY.LEFT | KEY.RIGHT))).toBe(true);
    expect(strip.some(k => k & KEY.JUMP)).toBe(false);
  });
});

describe('Bot: the gun put away', () => {
  it('pulls no trigger while its gun is away for a parkour move or drawn back, and fires after', () => {
    const fires = (o: Partial<PlayerState>) =>
      fight(60, 1, 600, o).filter(k => k & (KEY.FIRE | KEY.SPECIAL)).length;
    expect(fires({})).toBeGreaterThan(20);
    expect(fires({ mode: MODE.HARD, ground: true })).toBe(0);
    expect(fires({ mode: MODE.ROLL, ground: true })).toBe(0);
    expect(fires({ draw: 5 })).toBe(0);
    // Not stuck: drawn back after 300 ticks, the same bot shoots again.
    const keys = fight(60, 1, 600, k => ({ draw: k < 300 ? 5 : 0 }));
    expect(keys.slice(0, 300).some(k => k & KEY.FIRE)).toBe(false);
    expect(keys.slice(300).some(k => k & KEY.FIRE)).toBe(true);
  });
});
