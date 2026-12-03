import { describe, expect, it } from 'vitest';
import { Bot, personaOf } from './index';
import { DUCK_GAP } from './constants';
import { FLAG, KEY, TEX } from '../types';
import type { FlagState } from '../types';
import { spawn } from '../physics';
import { build } from '../world';
import type { Brush } from '../world';

describe('Bot: after UT2004', () => {
  const slab: Brush = { min: [-50, -5, -50], max: [50, 0, 50], top: TEX.TILE, side: TEX.BRICK };
  const world = build({
    brushes: [slab],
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

  it('draws a character from the id, the same every time, sharper with the skill', () => {
    expect(personaOf(3, 4)).toEqual(personaOf(3, 4));
    expect(personaOf(3, 4)).not.toEqual(personaOf(4, 4));
    const [novice, godlike] = [personaOf(3, 0), personaOf(3, 7)];
    expect(godlike.miss).toBeLessThan(novice.miss);
    expect(godlike.react).toBeLessThan(novice.react);
    expect(godlike.turn).toBeGreaterThan(novice.turn);
    expect(godlike.duck).toBeGreaterThan(novice.duck);
    expect(godlike.shake).toBeLessThan(novice.shake);
    expect(godlike.lead).toBeGreaterThan(novice.lead);
    expect(godlike.track).toBeGreaterThan(novice.track);
    expect(godlike.warn).toBeLessThanOrEqual(novice.warn);
    expect(godlike.warn).toBeGreaterThanOrEqual(1);
  });

  // A red bot standing at its base with blue's flag: nowhere to go, so a dash can only be out of a ball's way.
  const there = () => ({
    id: 0,
    team: 0,
    state: { ...spawn(0, world, 0, 0), x: 0, z: 40, ammo: 10, mag: 5 },
  });
  const carried: FlagState = { ...home, state: FLAG.CARRIED, by: 0 };
  /** A blue ball 8 m north of the bot at chest height, flying south at it. */
  const ball = (id: number) => ({
    id,
    by: 1,
    team: 1,
    x: 0,
    y: 1.1,
    z: 32,
    dx: 0,
    dy: 0,
    dz: 1,
    burst: false,
    left: 99,
  });

  /**
   * How many of 60 balls shot straight at a red bot standing still it dashes away from, one each
   * DUCK_GAP ticks, and the dashes from a second ball at once after each (none: one draw a burst).
   */
  const ducks = (skill: number) => {
    const bot = new Bot(0, skill);
    const me = there();
    let [n, again] = [0, 0];
    const sight = (balls: ReturnType<typeof ball>[]) => ({
      me,
      others: [],
      flags: [home, carried],
      world,
      balls,
    });
    for (let k = 0; k < 60; k++) {
      const i = bot.think(sight([ball(2 * k)]));
      if (i.keys & KEY.DASH) {
        n++;
        // Across the ball's way (east or west), not along it.
        expect(i.keys & (KEY.LEFT | KEY.RIGHT)).not.toBe(0);
      }
      if (bot.think(sight([ball(2 * k + 1)])).keys & KEY.DASH) {
        again++;
      }
      for (let t = 1; t < DUCK_GAP; t++) {
        bot.think(sight([]));
      }
    }
    return [n, again];
  };

  it('dashes out of the way of a burst coming at it by its skill, once a burst (the user, 2026-12-01)', () => {
    const [[novice, n0], [godlike, n7]] = [ducks(0), ducks(7)];
    expect([n0, n7]).toEqual([0, 0]);
    // 10 % for a novice, half the time for a godlike one, give or take the draws.
    expect(novice).toBeLessThan(15);
    expect(godlike).toBeGreaterThan(20);
    expect(godlike).toBeLessThan(42);
    expect([personaOf(0, 0).duck, personaOf(0, 7).duck]).toEqual([0.1, 0.5]);
  });

  it('ignores its own team’s balls and those that will miss it', () => {
    const bot = new Bot(0, 7);
    const me = there();
    const mate = { ...ball(1), team: 0, by: 2 };
    const wide = { ...ball(2), x: 3 };
    for (let k = 0; k < 10; k++) {
      const i = bot.think({ me, others: [], flags: [home, carried], world, balls: [mate, wide] });
      expect(i.keys & KEY.DASH).toBe(0);
    }
  });

  it('strafes both ways in a fight, and jumps or dashes aside now and then', () => {
    const bot = new Bot(5);
    const me = { id: 5, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 60, mag: 10 } };
    const foe = { id: 1, team: 1, state: spawn(1, world, 0, 1) };
    let keys = 0;
    for (let k = 0; k < 600; k++) {
      keys |= bot.think({ me, others: [foe], flags: [home, home], world }).keys;
      me.state.held = 0;
    }
    expect(keys & KEY.LEFT && keys & KEY.RIGHT).toBeTruthy();
    expect(keys & (KEY.JUMP | KEY.DASH)).not.toBe(0);
  });
});
