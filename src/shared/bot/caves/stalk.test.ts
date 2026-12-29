import { describe, expect, it } from 'vitest';
import { ceiling as world } from '../../../../test/ceiling';
import { ALOFT } from '../../caves/data';
import { PLAYER_H } from '../../constants/core';
import { KITS, ROLE } from '../../kit';
import type { Kit } from '../../kit';
import { step } from '../../gun';
import { strike } from '../../blade';
import { move, spawn } from '../../physics';
import { HANG } from '../../physics/ceiling';
import { hold } from '../../physics/mount';
import { overhead } from '../../physics/state';
import { FLAG, KEY, MODE } from '../../types';
import type { FlagState, PlayerState } from '../../types';
import { Bot } from '../index';
import { Stalk } from './stalk';
import type { BroodSight } from './types';

const BROOD: Kit = { ...KITS[ROLE.XENO], ceiling: HANG };
const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
const YES: BroodSight = { climbs: true, dives: true, leaps: true };
const put = (id: number, x: number, z: number): PlayerState => ({
  ...spawn(id, world, 0, 0),
  x,
  y: 0,
  z,
});

interface Run {
  me: PlayerState;
  him: PlayerState;
  bot: Bot;
  keys: number;
  k: number;
  hit: boolean;
}
/** A bot of the brood from `me` against a man who goes his way with `keys` along `yaw`, one tick at a time. */
const play = (
  id: number,
  me: PlayerState,
  him: PlayerState,
  secs: number,
  see: (r: Run) => boolean | void,
  { keys = 0, yaw = 0, brood = YES }: { keys?: number; yaw?: number; brood?: BroodSight } = {},
): Run => {
  const bot = new Bot(id);
  bot.stalk = new Stalk();
  const r: Run = { me, him, bot, keys: 0, k: 0, hit: false };
  for (; r.k < secs * 60; r.k++) {
    const i = bot.think({
      me: { id, team: 1, state: me },
      others: [{ id: 99, team: 0, state: him }],
      flags: [home, home],
      world,
      kit: BROOD,
      swarm: true,
      brood,
    });
    r.keys = i.keys;
    const s = step(me, { ...i, seq: r.k }, world, 1, true, [], BROOD);
    move(him, { keys, yaw, pitch: 0, seq: r.k }, world, 0, [], KITS[0]);
    r.hit ||= !!s && strike(world, me, [him]).length > 0;
    if (see(r)) {
      break;
    }
  }
  return r;
};
const hung = (x: number, over: number, z = 0): PlayerState => {
  const p = put(1, x, z);
  hold(p, over);
  return p;
};

describe('Bot: the caves’ brood over the ceiling (caves/stalk.ts)', () => {
  it('goes up the wall, over the steps to him, waits over him, warns still, and drops on him claws first', () => {
    let [up, warned, moved, fired] = [0, 0, 0, false];
    let off: number | undefined;
    const r = play(1, put(1, 1, 0), put(9, -5, 0), 14, ({ me, bot, keys, k, hit }) => {
      up ||= overhead(me) ? k : 0;
      if (bot.dive > 0) {
        warned++;
        moved += Math.abs(me.vx) + Math.abs(me.vz);
      }
      off ??= up && !overhead(me) ? k : undefined;
      fired ||= me.mode === MODE.AIR && !!(keys & KEY.FIRE);
      return hit;
    });
    expect(up).toBeGreaterThan(0);
    expect([warned, moved]).toEqual([ALOFT.WARN, 0]);
    expect(off).toBeGreaterThan(up);
    expect([fired, r.hit]).toEqual([true, true]);
  });

  it('drops on a man on the move', () => {
    for (const keys of [KEY.FORWARD, KEY.FORWARD | KEY.SPRINT]) {
      const hits = [1, 2, 3, 4, 5, 6].filter(id => {
        const me = { ...hung(-1.5, 4.6, 18), id };
        let air = 0;
        const r = play(
          id,
          me,
          put(9, -1.5, 24),
          12,
          ({ me: p, hit }) => {
            air += +(p.mode === MODE.AIR);
            return hit || (air > 0 && p.ground);
          },
          { keys, yaw: 0 },
        );
        return r.hit;
      });
      expect(hits.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('comes off the rock only once it may, whatever he does under it', () => {
    const brood = { ...YES, dives: false };
    const r = play(1, hung(-1.5, 4.6), put(9, -1.5, 1), 12, () => {}, { brood });
    expect(overhead(r.me)).toBe(true);
  });

  it('feels its way round what hangs across, and never off an edge', () => {
    const r = play(
      1,
      hung(-1.5, 4.6, 4),
      put(9, -1.5, 11),
      8,
      ({ me, bot }) => bot.dive > 0 || !overhead(me),
    );
    expect(overhead(r.me)).toBe(true);
    expect(r.me.z).toBeGreaterThan(7);
    // Past the edge, out of its reach: down where it is, warned.
    let quiet = true;
    let warned = false;
    play(2, hung(-4, 5.1), put(9, -16, 0), 12, ({ me, bot }) => {
      warned ||= bot.dive > 0;
      quiet &&= warned || overhead(me);
      return me.ground;
    });
    expect([quiet, warned]).toEqual([true, true]);
  });

  it('stays on the floor when it is not its turn, or in no caves', () => {
    for (const brood of [{ ...YES, climbs: false }, undefined]) {
      let off = false;
      play(
        1,
        put(1, 1, 0),
        put(9, -8, 0),
        6,
        ({ me }) => {
          off ||= me.mode === MODE.CLING;
        },
        { brood: brood ?? { climbs: false, dives: false, leaps: false } },
      );
      expect(off).toBe(false);
    }
  });

  it('starts its fall with its head at the rock', () => {
    const r = play(1, hung(-1.5, 4.6), put(9, -1.5, 0), 6, ({ me }) => !overhead(me));
    expect(r.me.y + PLAYER_H).toBeLessThanOrEqual(4.6);
    expect(r.me.vy).toBeLessThan(-3);
  });
});
