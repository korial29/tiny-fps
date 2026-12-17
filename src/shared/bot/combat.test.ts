// A bot's dodge in a fight: no jump aside where it would land over a drop.
import { describe, expect, it } from 'vitest';
import { Bot } from './index';
import { HEAD_GODLIKE, HEAD_NOVICE } from './constants';
import { fails, heads } from './combat';
import { personaOf } from './persona';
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

describe('a bot’s headshots (the user, 2026-12-09)', () => {
  /** The share of 16 bots' 256 shots each that heads() aims at the head, and of those fails() sends past. */
  const share = (head: number) => {
    let [n, past] = [0, 0];
    for (let id = 0; id < 16; id++) {
      for (let shot = 0; shot < 256; shot++) {
        if (heads(id, shot, head)) {
          n++;
          past += +fails(id, shot, 0.4);
        }
      }
    }
    return { head: n / 4096, past: past / Math.max(n, 1) };
  };

  it('aims Persona.head of its shots at the head, from HEAD_NOVICE to HEAD_GODLIKE by skill', () => {
    expect([personaOf(3, 0).head, personaOf(3, 7).head]).toEqual([HEAD_NOVICE, HEAD_GODLIKE]);
    expect(personaOf(3).head).toBeCloseTo(HEAD_NOVICE + ((HEAD_GODLIKE - HEAD_NOVICE) * 4) / 7, 9);
    for (const head of [HEAD_NOVICE, personaOf(3).head, HEAD_GODLIKE]) {
      const s = share(head);
      expect(s.head).toBeCloseTo(head, 1);
      // Drawn apart from the shots it sends past: as many of the head ones go past.
      expect(s.past).toBeCloseTo(0.4, 1);
    }
  });

  it('is a fixed hash of the bot and the shot: the same each time, no roll drawn', () => {
    const once = Array.from({ length: 64 }, (_, k) => heads(5, k, 0.35));
    expect(Array.from({ length: 64 }, (_, k) => heads(5, k, 0.35))).toEqual(once);
    expect(once).toContain(true);
    expect(once).toContain(false);
    expect([heads(5, 7, 0), heads(5, 7, 1)]).toEqual([false, true]);
  });
});
