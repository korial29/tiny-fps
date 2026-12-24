import { describe, expect, it } from 'vitest';
import { Bot, personaOf } from './index';
import { fails } from './combat';
import { FAIL_GODLIKE, FAIL_NOVICE } from './constants';
import { step, STRIKE } from '../gun';
import { spawn } from '../physics';
import { FLAG, KEY, TEX } from '../types';
import type { FlagState } from '../types';
import { build } from '../world';

describe('Bot: a fair fight', () => {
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
   * How far off a blue player each shot of a red bot at z 10, looking `yaw`, goes, radians, over
   * `ticks`: the player stands still at (x, z), 10 m ahead by default.
   */
  /** For each shot of the last shots() call, whether it was one of the FAIL meant to go past (fails()). */
  let failed: boolean[] = [];
  /** The shots of `offs` from `from` on that were meant to hit, and those of the FAIL. */
  const split = (offs: number[], from: number) => [
    offs.filter((_, k) => k >= from && !failed[k]),
    offs.filter((_, k) => k >= from && failed[k]),
  ];
  const mean = (a: number[]) => a.reduce((b, c) => b + c, 0) / a.length;
  const shots = (
    o: { x?: number; z?: number; yaw?: number; id?: number; ticks?: number; shots?: number } = {},
    hunters?: ReadonlyMap<number, readonly number[]>,
    bot = new Bot(o.id ?? 0, 7),
  ): number[] => {
    const id = o.id ?? 0;
    const me = {
      id,
      team: 0,
      state: {
        ...spawn(0, world, 0, 0),
        yaw: o.yaw ?? 0,
        ammo: 60,
        mag: 30,
        shots: o.shots ?? 0,
      },
    };
    const [x, z] = [o.x ?? 0, o.z ?? 0];
    const foe = { id: 9, team: 1, state: { ...spawn(1, world, 0, 1), x, z } };
    const want = Math.atan2(-(x - me.state.x), -(z - me.state.z));
    const offs: number[] = [];
    failed = [];
    for (let k = 0; k < (o.ticks ?? 240); k++) {
      const i = bot.think({ me, others: [foe], flags: [home, home], world, hunters });
      me.state.yaw = i.yaw;
      me.state.held = 0;
      if (i.keys & KEY.FIRE) {
        failed.push(fails(id, me.state.shots, personaOf(id, 7).fail));
        // A u8 on the wire, as step() counts it.
        me.state.shots = (me.state.shots + 1) & 255;
        offs.push(Math.abs(Math.atan2(Math.sin(i.yaw - want), Math.cos(i.yaw - want))));
      }
    }
    return offs;
  };

  it('fires its first shots past a new enemy, then at him', () => {
    const offs = shots();
    const { warn } = personaOf(0, 7);
    expect(offs.length).toBeGreaterThan(warn + 5);
    // 1.6 m beside him at 10 m is 0.16 rad off.
    expect(offs.slice(0, warn).every(a => a > 0.12)).toBe(true);
    // Then at him, but FAIL of them past him.
    const [on, off] = split(offs, warn);
    expect(on.length).toBeGreaterThan(3);
    expect(mean(on)).toBeLessThan(0.06);
    // Those flinch PAST aside, give or take the aim's wander: 0.8 m off him at the least.
    expect(off.length).toBeGreaterThan(0);
    expect(off.every(a => a > 0.08)).toBe(true);
  });

  it('sends a share of the shots it means to hit past, by its skill (the user, 2026-12-01: too precise)', () => {
    // 60 % for a novice, 40 % at the default skill, 25 % for a godlike one.
    expect([0, 4, 7].map(k => personaOf(0, k).fail)).toEqual([
      FAIL_NOVICE,
      expect.closeTo(FAIL_NOVICE + ((FAIL_GODLIKE - FAIL_NOVICE) * 4) / 7, 9),
      FAIL_GODLIKE,
    ]);
    for (const fail of [FAIL_NOVICE, 0.4, FAIL_GODLIKE]) {
      for (const id of [0, 3, 7]) {
        const share =
          Array.from({ length: 256 }, (_, n) => fails(id, n, fail)).filter(Boolean).length / 256;
        expect(share).toBeGreaterThan(fail - 0.07);
        expect(share).toBeLessThan(fail + 0.07);
      }
    }
  });

  it('sends the pistol’s shot past as the trigger is let go, when it leaves (the gun, not a stand-in)', () => {
    const bot = new Bot(0, 7);
    const me = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 60, mag: 30 } };
    const foe = { id: 9, team: 1, state: { ...spawn(1, world, 0, 1), x: 0, z: 0 } };
    const want = Math.atan2(-(foe.state.x - me.state.x), -(foe.state.z - me.state.z));
    const [on, off]: number[][] = [[], []];
    const { warn } = personaOf(0, 7);
    for (let seq = 0; seq < 400; seq++) {
      const intent = bot.think({ me, others: [foe], flags: [home, home], world });
      me.state.yaw = intent.yaw;
      if (
        step(me.state, { ...intent, keys: intent.keys & KEY.FIRE, seq }, world, 0) !== STRIKE.SHOT
      ) {
        continue;
      }
      // The shot it just fired: the count went up as it left.
      const shot = (me.state.shots - 1) & 255;
      if (shot >= warn) {
        const a = Math.abs(Math.atan2(Math.sin(intent.yaw - want), Math.cos(intent.yaw - want)));
        (fails(0, shot, personaOf(0, 7).fail) ? off : on).push(a);
      }
    }
    expect(on.length).toBeGreaterThan(3);
    expect(off.length).toBeGreaterThan(0);
    expect(mean(on)).toBeLessThan(0.06);
    expect(off.every(a => a > 0.09)).toBe(true);
  });

  it.each([
    [KEY.RAIL, STRIKE.RAIL, 10, { rail: 240, cap: 80 }],
    [KEY.RIFLE, STRIKE.LASER, 42, { rifle: 30, clip: 10 }],
  ] as const)(
    'fires a loaded heavy weapon without plasma and finishes its warnings',
    (key, strike, distance, load) => {
      const bot = new Bot(0, 7);
      const me = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: -1, mag: 0, ...load } };
      const foe = { id: 9, team: 1, state: { ...spawn(1, world, 0, 1), z: 10 - distance } };
      const firing: boolean[] = [];
      for (let seq = 0; seq < 180; seq++) {
        const intent = bot.think({ me, others: [foe], flags: [home, home], world });
        const fired = step(
          me.state,
          { ...intent, keys: intent.keys & (KEY.FIRE | key), seq },
          world,
          0,
        );
        if (fired === strike) {
          firing.push(bot.hunting === foe.id);
        }
      }
      const { warn } = personaOf(0, 7);
      expect(firing.slice(0, warn)).toEqual(Array(warn).fill(false));
      expect(firing.slice(warn)).toContain(true);
      if (key === KEY.RAIL) {
        expect(me.state.shots).toBe(0);
      }
    },
  );

  it('counts its warning shots across the wrap of the shot count', () => {
    const offs = shots({ shots: 254 });
    const { warn } = personaOf(0, 7);
    expect(offs.slice(0, warn).every(a => a > 0.12)).toBe(true);
    expect(mean(split(offs, warn)[0])).toBeLessThan(0.06);
  });

  it('holds no token while it still reacts to an enemy it meets again', () => {
    const bot = new Bot(0, 7);
    shots({ ticks: 120 }, undefined, bot);
    expect(bot.hunting).toBe(9);
    bot.think({
      me: { id: 0, team: 0, state: spawn(0, world, 0, 0) },
      others: [],
      flags: [home, home],
      world,
    });
    // Back in sight: no warning shot for him, but its reaction runs again before it shoots.
    shots({ ticks: 1 }, undefined, bot);
    expect(bot.hunting).toBe(-1);
  });

  it('warns no enemy again that it has just fought', () => {
    const bot = new Bot(0, 7);
    shots({ ticks: 120 }, undefined, bot);
    // Out of sight a tick (behind a teammate's back, say), then back: no new warning.
    bot.think({
      me: { id: 0, team: 0, state: spawn(0, world, 0, 0) },
      others: [],
      flags: [home, home],
      world,
    });
    const offs = shots({ ticks: 120 }, undefined, bot);
    // Its first shot meant to hit, the FAIL left out.
    expect(split(offs, 0)[0][0]).toBeLessThan(0.12);
  });

  it('sees ahead and hears close by, but never shoots one behind its back it has not met', () => {
    // 20 m behind it.
    expect(shots({ z: 30, yaw: 0 })).toEqual([]);
    // 4 m behind it: heard.
    expect(shots({ z: 14, yaw: 0 }).length).toBeGreaterThan(0);
    // 20 m ahead.
    expect(shots({ z: -10, yaw: 0 }).length).toBeGreaterThan(0);
  });

  it('shoots past an enemy two of its team already shoot to hit', () => {
    const { warn } = personaOf(5, 7);
    const busy = shots({ id: 5 }, new Map([[9, [2, 3]]])).slice(warn);
    expect(busy.length).toBeGreaterThan(5);
    expect(busy.every(a => a > 0.12)).toBe(true);
    // Two of higher ids give way to it.
    const free = shots({ id: 5 }, new Map([[9, [7, 8]]]));
    expect(mean(split(free, warn)[0])).toBeLessThan(0.06);
  });
});
