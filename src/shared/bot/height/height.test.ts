// The high-ground bonus of an ordered bot (bot/height/): above HIGH_GROUND over its enemy, under an
// order with `high`, and never otherwise; a bot with no order fights exactly as before.
import { describe, expect, it } from 'vitest';
import { Bot } from '../index';
import type { Seen } from '../index';
import { sightOf } from '../arsenal';
import type { Order } from '../order';
import { spawn } from '../../physics';
import { FLAG, TEX } from '../../types';
import type { FlagState, PlayerState } from '../../types';
import { build } from '../../world';
import { HIGH_GROUND, HIGH_RANGE, HIGH_SPREAD } from './data';
import { edgeOf } from './index';

const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
const world = build({
  brushes: [{ min: [-30, -5, -60], max: [30, 0, 60], top: TEX.TILE, side: TEX.TILE }],
  teams: [
    { base: [0, 0, 40], spawns: [[0, 0, 0, 0]] },
    { base: [0, 0, -40], spawns: [[0, 0, -15, Math.PI]] },
  ],
  floor: -20,
  gravity: 1,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});

/**
 * A bot held at the origin `y` metres up, an enemy `d` metres ahead on the floor, for `n` ticks:
 * its intents and the enemy it fights at the end.
 */
const duel = (y: number, d: number, order?: (me: PlayerState) => Order, n = 120) => {
  const bot = new Bot(0, 7);
  const me: Seen = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 60, mag: 30 } };
  const foe: Seen = { id: 9, team: 1, state: { ...spawn(1, world, 0, 1), x: 0, z: -d } };
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    Object.assign(me.state, { x: 0, y, z: 0, yaw: 0, held: 0, ground: true });
    const o = order?.(me.state);
    const i = bot.think({
      me,
      others: [foe],
      flags: [home, home],
      world,
      ...(o ? { order: o } : {}),
    });
    out.push(i.keys, i.yaw, i.pitch);
  }
  return { out, foe: bot.view().foe, range: sightOf(undefined, me.state) };
};

describe('the high-ground bonus', () => {
  it('lends its factors from HIGH_GROUND over the enemy, under an order with `high` only', () => {
    const high: Order = { to: [0, 0, 0], high: true };
    expect(edgeOf(high, HIGH_GROUND, 0)).toEqual({ spread: HIGH_SPREAD, range: HIGH_RANGE });
    expect(edgeOf(high, 10, 2)).toEqual({ spread: HIGH_SPREAD, range: HIGH_RANGE });
    // Just short of it, level, and below him: nothing, no malus either.
    for (const y of [HIGH_GROUND - 0.01, 0, -HIGH_GROUND, -10]) {
      expect(edgeOf(high, y, 0)).toEqual({ spread: 1, range: 1 });
    }
    expect(edgeOf({ to: [0, 0, 0] }, 10, 0)).toEqual({ spread: 1, range: 1 });
    expect(edgeOf(undefined, 10, 0)).toEqual({ spread: 1, range: 1 });
  });

  it('engages an enemy past its sight from 3 m up, not from lower nor without the order’s `high`', () => {
    const range = duel(0, 10, undefined, 1).range;
    // Past its sight, within HIGH_RANGE of it.
    const d = range * (1 + (HIGH_RANGE - 1) / 2);
    const high = (me: PlayerState): Order => ({ to: [me.x, me.y, me.z], high: true });
    const plain = (me: PlayerState): Order => ({ to: [me.x, me.y, me.z] });
    expect(duel(HIGH_GROUND + 1, d, high).foe).toBe(9);
    expect(duel(HIGH_GROUND - 1, d, high).foe).toBe(-1);
    expect(duel(HIGH_GROUND + 1, d, plain).foe).toBe(-1);
    expect(duel(HIGH_GROUND + 1, d).foe).toBe(-1);
    // Within its sight it fights in every case.
    expect(duel(HIGH_GROUND - 1, range * 0.8, high).foe).toBe(9);
  });

  it('leaves a bot with no order fighting exactly as before the bonus', () => {
    // Its keys, yaw and pitch over 600 ticks from 5 m over an enemy 20 m off, hashed (FNV-1a over
    // the numbers' text): taken before bot/height/ existed.
    const { out, foe } = duel(5, 20, undefined, 600);
    expect(foe).toBe(9);
    let h = 0x811c9dc5;
    for (const c of out.join(',')) {
      h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
    }
    expect((h >>> 0).toString(16)).toBe('9b09d8df');
  });
});
