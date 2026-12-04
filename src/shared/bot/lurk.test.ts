import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { Bot } from './index';
import { EYE } from '../constants/core';
import { KITS, ROLE } from '../kit';
import { move, spawn } from '../physics';
import { pouncing, reaches } from '../tackle';
import { FLAG, KEY, MODE, TEX } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build, hidden } from '../world';
import type { Brush } from '../world';
import { perchesOf } from './lurk';

const [MARINE, XENO] = [KITS[ROLE.MARINE], KITS[ROLE.XENO]];
type Vec3 = [number, number, number];
const box = (min: Vec3, max: Vec3): Brush => ({ min, max, top: TEX.TILE, side: TEX.BRICK });
/** A ground at y = 0 and a block 6 m high from x = 2 to 8, z = -20 to 20: a wall along x = 2. */
const yard = build({
  brushes: [box([-100, -5, -100], [100, 0, 100]), box([2, 0, -20], [8, 6, 20])],
  teams: duo([[-40, 0, 40, 0]]),
  floor: -50,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
const put = (id: number, x: number, z: number, yaw: number): PlayerState => ({
  ...spawn(id, yard, 0, 0),
  x,
  y: 0,
  z,
  yaw,
});

/**
 * A survival xenomorph bot of this id by the wall, and a marine who runs `off` metres off the wall
 * along `yaw` (toward the bot by default), for `secs`: the ticks the bot waited still on the wall,
 * and whether its dash's burst reached him.
 */
const ambush = (id: number, off: number, secs = 8, yaw = Math.PI) => {
  const me = { id, team: 0, state: put(id, 0, 0, Math.PI) };
  const him = { id: 99, team: 1, state: put(2, 2 - off, -26, yaw) };
  const bot = new Bot(id);
  let [waited, struck] = [0, false];
  for (let k = 0; k < secs * 60 && !struck; k++) {
    const s = { me, others: [him], flags: [home, home], world: yard, kit: XENO, swarm: true };
    const i = bot.think(s);
    const lurking = bot.view().why === 'lurk';
    move(me.state, { ...i, seq: k & 0xffff }, yard, 0, [], XENO);
    move(him.state, { keys: KEY.FORWARD, yaw, pitch: 0, seq: k & 0xffff }, yard, 1, [], MARINE);
    waited += +(lurking && me.state.mode === MODE.CLING && !i.keys);
    struck ||= pouncing(me.state) && reaches(me.state, him.state);
  }
  return { waited, struck };
};

describe('Bot: a xenomorph lies in wait on a wall (lurk.ts)', () => {
  it('waits on walls its mesh climbs, high enough', () => {
    const perches = perchesOf(yard);
    expect(perches.length).toBeGreaterThan(0);
    expect(perches.every(p => p.top - p.foot[1] >= 4)).toBe(true);
  });

  it('goes up the wall, waits there still, then leaps and dashes into the enemy who comes by', () => {
    // A bot lies in wait on its draw (CHANCE): some of eight do, and each that does strikes.
    const runs = [1, 2, 3, 4, 5, 6, 7, 8].map(id => ambush(id, 4));
    const lurkers = runs.filter(r => r.waited > 0);
    expect(lurkers.length).toBeGreaterThanOrEqual(3);
    // A second at least on the wall, still: an ambush, not a climb on the way.
    expect(lurkers.every(r => r.waited > 60 && r.struck)).toBe(true);
  });

  it('drops straight down off the wall when it lets go, and steers for nothing on the way', () => {
    let dropped = 0;
    for (const id of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const me = { id, team: 0, state: put(id, 0, 0, Math.PI) };
      const him = { id: 99, team: 1, state: put(2, -2, -26, Math.PI) };
      const bot = new Bot(id);
      let waited = 0;
      for (let k = 0; k < 8 * 60; k++) {
        const s = { me, others: [him], flags: [home, home], world: yard, kit: XENO, swarm: true };
        const i = bot.think(s);
        const air = me.state.mode === MODE.AIR && waited > 30;
        // Its prey goes down: it lets go.
        him.state.down = waited > 30 ? 99 : 0;
        dropped += +air;
        expect(air ? i.keys & (KEY.FORWARD | KEY.BACK | KEY.JUMP | KEY.DASH) : 0).toBe(0);
        move(me.state, { ...i, seq: k & 0xffff }, yard, 0, [], XENO);
        move(him.state, { keys: KEY.FORWARD, yaw: Math.PI, pitch: 0, seq: k & 0xffff }, yard, 1);
        waited += +(me.state.mode === MODE.CLING && !i.keys);
        if (waited > 30 && me.state.ground) {
          break;
        }
      }
    }
    expect(dropped).toBeGreaterThan(5);
  });

  /** A xenomorph bot with `hp` by the wall, and an armed marine standing 14 m off it: where it is after `secs`. */
  const shot = (hp: number, secs = 4) => {
    const me = { id: 1, team: 0, state: { ...put(1, 0, 0, Math.PI), hp } };
    const him = { id: 99, team: 1, state: { ...put(2, -14, 0, -Math.PI / 2), ammo: 10, mag: 5 } };
    const bot = new Bot(1);
    for (let k = 0; k < secs * 60; k++) {
      const s = { me, others: [him], flags: [home, home], world: yard, kit: XENO, swarm: true };
      move(me.state, { ...bot.think(s), seq: k & 0xffff }, yard, 0, [], XENO);
    }
    return me.state;
  };

  it('flees up the wall and over its top, out of the gun’s sight, weak; not when it is well', () => {
    const weak = shot(3);
    expect(weak.ground && weak.y).toBe(6);
    // Back from the edge: the roof's edge hides it from his eyes.
    expect(hidden(yard, [-14, EYE, 0], [weak.x, weak.y + 1.1, weak.z])).toBe(true);
    // Well, it runs at him (jumping as it fights), never onto the block.
    expect(shot(XENO.hp).y).toBeLessThan(2);
  });

  it('lies in wait for no enemy that does not come its way', () => {
    const runs = [1, 2, 3, 4, 5, 6, 7, 8].map(id => ambush(id, 4, 8, Math.PI / 2));
    expect(runs.every(r => r.waited === 0)).toBe(true);
  });
});
