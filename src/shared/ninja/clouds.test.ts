import { describe, expect, it } from 'vitest';
import { IDLE, duo } from '../../../test/teams';
import { Bot } from '../bot';
import { TICK_HZ } from '../constants/core';
import { NADE } from '../constants/guns';
import { ROLE } from '../kit';
import { spawn } from '../physics';
import type { Flying } from '../plasma';
import { Room } from '../room';
import { KEY, TEX } from '../types';
import type { Conn } from '../types';
import { build, hidden } from '../world';
import type { WorldDef } from '../world';
import { VEIL, fade, unseen } from './clouds';
import type { Cloud } from './clouds';
import { SMOKE_TICKS } from './constants';

const FLAT: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 0, 100], top: TEX.TILE, side: TEX.TILE }],
  teams: duo([[0, 0, 0, 0]], [[0, 0, -20, Math.PI]]),
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};
const world = build(FLAT);
/** A cloud at (0, 0, z), full grown unless `left` says otherwise. */
const cloud = (z = 0, left = SMOKE_TICKS / 2): Cloud => ({ x: 0, y: 0, z, left });

describe('the smoke clouds on the host', () => {
  it('hide what is past, inside and out of them, and no line that passes by', () => {
    const sees = (a: number, b: number, x = 0, c = cloud()) =>
      !unseen({ world, clouds: [c] }, [x, 1.6, a], [x, 1.2, b]);
    expect([sees(10, -10), sees(10, 0), sees(0, 10), sees(1, -1)]).toEqual(Array(4).fill(false));
    expect([sees(10, 5), sees(10, -10, VEIL.r + 0.1)]).toEqual([true, true]);
    // Not yet swollen, and thinned out at its end.
    expect(sees(10, -10, 2, cloud(0, SMOKE_TICKS - VEIL.swell / 4))).toBe(true);
    expect(sees(10, -10, 0, cloud(0, VEIL.clear))).toBe(true);
    // Shots and blasts go by hidden(), which knows no smoke.
    expect(hidden(world, [0, 1.6, 10], [0, 1.2, -10])).toBe(false);
  });

  it('last SMOKE_TICKS', () => {
    let clouds = [cloud(0, SMOKE_TICKS)];
    let n = 0;
    for (; clouds.length; n++) {
      clouds = fade(clouds);
    }
    expect(n).toBe(SMOKE_TICKS);
  });

  it('make a bot lose the foe it fires at, through or inside one, and see him again once it is gone', () => {
    for (const z of [-10, -20, 0]) {
      const bot = new Bot(0, 7);
      const state = { ...spawn(0, world, 0, 0), ammo: 60, mag: 30, ground: true };
      const me = { id: 0, team: 0, state };
      const foe = { id: 9, team: 1, state: { ...spawn(9, world, 0, 1), x: 0, z: -20 } };
      /** The ticks it fires in, of two seconds, and whom it fights at the end. */
      const run = (clouds: Cloud[]) => {
        let shots = 0;
        for (let k = 0; k < 2 * TICK_HZ; k++) {
          const i = bot.think({ me, others: [foe], flags: IDLE.flags, world, clouds });
          state.yaw = i.yaw;
          state.held = 0;
          shots += +!!(i.keys & KEY.FIRE);
        }
        return [shots > 0, bot.view().foe];
      };
      expect(run([]), `cloud at ${z}`).toEqual([true, 9]);
      expect(run([cloud(z)]), `cloud at ${z}`).toEqual([false, -1]);
      expect(run([]), `cloud at ${z}`).toEqual([true, 9]);
    }
  });

  it('come from a ninja’s smoke bomb alone, not his missile, and go with the match', () => {
    const room = new Room({}, FLAT);
    const c: Conn = { send: () => {} };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'ninja', role: ROLE.NINJA }));
    const p = room['peers'].get(c)!;
    const b = { id: 1, by: p.info.id, team: 0, x: 30, y: 1, z: 30, dx: 0, dy: -1, dz: 0 };
    const shot: Flying = { ...b, left: 50, burst: false, power: NADE, v: 60 };
    room.balls = [
      { ...shot, smoke: true },
      { ...shot, id: 2, missile: true },
      { ...shot, id: 3 },
    ];
    for (let k = 0; k < 5; k++) {
      room.tick();
    }
    expect(room.clouds).toHaveLength(1);
    expect(room.clouds[0].y).toBeLessThan(1);
    room.restart(room.players());
    expect(room.clouds).toEqual([]);
  });
});
