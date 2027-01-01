// Red's bots against the Jarl (bot/boss/jarl.ts): the way out of each act he tells, heeded or not, and
// in the room, that they come at him, free a mate he holds and last a while.
import { describe, expect, it } from 'vitest';
import { ticks, join } from '../../../../test/room';
import { player } from '../../../../test/snapshot';
import { ACT, ATTACKERS, BARS, PHASE } from '../../boss/data';
import { JARL_LAIRS, ROAR } from '../../boss/jarl/data';
import { raid } from '../../boss/jarl/state';
import type { Raid } from '../../boss/jarl/state';
import { TICK_HZ } from '../../constants/core';
import { relieve } from '../../../../test/relieve';
import { mapOf } from '../../maps';
import { forward } from '../../physics';
import { Room } from '../../room';
import type { PlayerState } from '../../types';
import { jarlDodge, opening, within, wits } from './jarl';

const him = { ...player(1), x: 0, y: 0, z: 0 } as PlayerState;
const red = (x: number, z: number) => ({ ...player(0), x, y: 0, z }) as PlayerState;
const PERSONA = { react: 10, duck: 0.2 };

/** Where the bot at (x, z) goes, seconds after the act is told; `roll` its draw. */
const after = (
  act: number,
  [x, z]: [number, number],
  {
    roll = 0,
    now = 30,
    aim = 0,
    r = raid(),
  }: { roll?: number; now?: number; aim?: number; r?: Raid } = {},
): [number, number] | undefined => {
  const w = wits();
  const go = (t: number) =>
    jarlDodge(
      w,
      red(x, z),
      him,
      { act, aim, raid: r },
      t,
      PERSONA,
      () => roll,
      () => true,
    );
  go(0);
  const way = go(now);
  return way === undefined ? undefined : (forward(way) as [number, number]);
};

describe('the bots against the Jarl', () => {
  it('step back from the sweep, the hand, the claws and the howl, within their reach alone', () => {
    // He looks at -z, the red stands there: back is -z.
    for (const act of [ACT.SWEEP_WIND, ACT.GRAB_WIND, ACT.FLURRY, ACT.HOWL_WIND]) {
      expect(after(act, [0, -2])![1]).toBeLessThan(-0.9);
      expect(after(act, [0, -12])).toBeUndefined();
    }
  });

  it('see it only after their reaction, and heed it by one roll', () => {
    expect(after(ACT.SWEEP_WIND, [0, -2], { now: 5 })).toBeUndefined();
    expect(after(ACT.SWEEP_WIND, [0, -2], { roll: 0.99 })).toBeUndefined();
  });

  it('leave the leap’s mark and the axe’s line, on its way home too', () => {
    const r = raid();
    r.mark = { x: 0, y: 0, z: -10, t: 60 };
    const [mx, mz] = after(ACT.LEAP_WIND, [1, -10], { r })!;
    expect(mx).toBeGreaterThan(0.5);
    expect(Math.abs(mz)).toBeLessThan(0.8);
    expect(after(ACT.LEAP_WIND, [4, -10], { r })).toBeUndefined();
    // Off the line on the side it stands, square to it.
    expect(after(ACT.THROW_WIND, [0.5, -10])![0]).toBeGreaterThan(0.9);
    expect(after(ACT.THROW_WIND, [4, -10])).toBeUndefined();
    const home = raid();
    home.axe = {
      ...{ x: 10, y: 1, z: -10, yaw: 0, back: true },
      ...{ pitch: 0, run: 0, met: new Set<number>() },
    };
    // Between the axe and his hand, though off the way it was thrown.
    expect(after(ACT.BARE, [5, -5.5], { r: home })).toBeDefined();
    expect(after(ACT.BARE, [-6, -10], { r: home })).toBeUndefined();
  });

  it('know his openings, and keep inside his arena', () => {
    expect([ACT.REST, ACT.BARE, ACT.KNEEL, ACT.HOLD].every(opening)).toBe(true);
    expect([ACT.FIGHT, ACT.SWEEP_WIND, ACT.FLURRY, ACT.HOWL].some(opening)).toBe(false);
    const lair = JARL_LAIRS.landfall;
    const [x0, , x1] = lair.bounds!;
    expect(within(lair, [x0 - 9, 1, 200])[0]).toBeGreaterThan(x0);
    expect(within(lair, [x1 + 9, 1, 200])[0]).toBeLessThan(x1);
  });

  it('three of them come with one person, fight him, and all strike when he holds a mate', () => {
    const room = new Room(
      { mode: 'boss', boss: 'jarl', bots: 11, botSkill: 4 },
      mapOf('landfall', 'boss', undefined, 'jarl'),
    );
    join(room, 'h');
    room.tick();
    const throne = room.ctf.boss!;
    relieve(room);
    const reds = room.players().filter(p => p.bot && p.info.team === ATTACKERS);
    expect(reds).toHaveLength(3);
    expect(room.players()).toHaveLength(5);
    ticks(room, ROAR + 12 * TICK_HZ);
    expect(throne.phase).toBe(PHASE.HUNT);
    expect(throne.hp).toBeLessThan(BARS[PHASE.HUNT]);
    const mate = reds.find(r => !r.state.down)!;
    throne.go(ACT.HOLD, 100);
    const { x, y, z } = mate.state;
    throne.jarl.held = { id: mate.info.id, x, y: y + 0.8, z };
    ticks(room, 2);
    const others = reds.filter(r => r !== mate && !r.state.down);
    expect(others.length).toBeGreaterThan(0);
    others.forEach(r => expect(r.bot!.view().why).toBe('free'));
  });
});
