// King of the hill's rules (zone/): who holds the zone, its seconds as the score, the win at
// Rules.scoreLimit seconds held, the longer holder at the time limit, a level time a draw; and the
// zone of every map in MAPS on a floor both teams get to.
import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { END_SCREEN, RULES, TICK_HZ } from '../constants/core';
import { Ctf } from '../ctf';
import type { Runner } from '../ctf';
import { MAPS } from '../maps';
import { locate, navOf } from '../nav';
import { spawn } from '../physics';
import { FLAG, TEAM, TEX } from '../types';
import { build } from '../world';
import type { World } from '../world';
import { HOLD, ZONE_BELOW, ZONE_H, ZONE_R, ZONE_SCORE, ZONE_TIME } from './data';
import { holderOf, inZone } from '.';
import { zoneOf } from './place';

/** A slab at y = 1, red's stand at x = -20 and blue's at x = 20: the zone stands at the origin. */
const world = build({
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: [{ ...duo([[-20, 1, 0, 0]])[0] }, { ...duo([[20, 1, 0, 0]])[1] }],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});

/** A zone match, ids 0 and 1 red, 2 and 3 blue, all of them out of the zone. */
const game = (over: Partial<typeof RULES> = {}) => {
  const ctf = new Ctf(world, {
    ...RULES,
    mode: 'zone',
    scoreLimit: ZONE_SCORE,
    timeLimit: ZONE_TIME,
    ...over,
  });
  const players: Runner[] = [0, 1, 2, 3].map(id => ({
    id,
    team: id < 2 ? TEAM.RED : TEAM.BLUE,
    state: { ...spawn(id, world, 0), x: 0, y: 1, z: 40 },
  }));
  players.forEach(p => ctf.join(p.id, p.team, p.state));
  const at = (id: number, x: number, z = 0, y = 1) => Object.assign(players[id].state, { x, y, z });
  const tick = (n = 1) => {
    let turn;
    for (let k = 0; k < n; k++) {
      turn = ctf.tick(players) ?? turn;
    }
    return turn;
  };
  return { ctf, players, at, tick };
};

describe('the zone', () => {
  it('stands at the middle of the two stands, on the floor', () => {
    expect(zoneOf(world)).toEqual([0, 1, 0]);
  });

  it('is a cylinder of ZONE_R metres, from ZONE_BELOW under its floor to ZONE_H over it', () => {
    const at = zoneOf(world);
    expect(inZone(at, { x: ZONE_R - 0.01, y: 1, z: 0 })).toBe(true);
    expect(inZone(at, { x: ZONE_R + 0.01, y: 1, z: 0 })).toBe(false);
    expect(inZone(at, { x: 0, y: 1 + ZONE_H, z: 0 })).toBe(true);
    expect(inZone(at, { x: 0, y: 1.01 + ZONE_H, z: 0 })).toBe(false);
    expect(inZone(at, { x: 0, y: 1 - ZONE_BELOW, z: 0 })).toBe(true);
    expect(inZone(at, { x: 0, y: 0.99 - ZONE_BELOW, z: 0 })).toBe(false);
  });

  it('is held by a team alone in it, contested by both, empty with nobody', () => {
    const at = zoneOf(world);
    const red = { team: 0, state: { x: 1, y: 1, z: 0 } };
    const blue = { team: 1, state: { x: -1, y: 1, z: 2 } };
    const away = { team: 1, state: { x: 30, y: 1, z: 0 } };
    expect(holderOf(at, [red, away])).toBe(HOLD.RED);
    expect(holderOf(at, [blue])).toBe(HOLD.BLUE);
    expect(holderOf(at, [red, blue])).toBe(HOLD.CONTESTED);
    expect(holderOf(at, [away])).toBe(HOLD.EMPTY);
  });

  it('finds the nearest floor when the middle is over a gap', () => {
    const gap = build({
      ...world.def,
      brushes: [
        { min: [-100, -5, -100], max: [-3, 1, 100], top: TEX.TILE, side: TEX.BRICK },
        { min: [3, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK },
      ],
    });
    const [x, y] = zoneOf(gap);
    expect(Math.abs(x)).toBeGreaterThanOrEqual(3);
    expect(Math.abs(x)).toBeLessThanOrEqual(4);
    expect(y).toBe(1);
  });
});

describe('a zone match', () => {
  it('counts the seconds the team alone in it holds, nothing contested or empty', () => {
    const { ctf, at, tick } = game();
    at(0, 0);
    tick(10 * TICK_HZ);
    expect(ctf.score).toEqual([10, 0]);
    expect(ctf.wire().zone).toBe(HOLD.RED);
    at(2, 2);
    tick(5 * TICK_HZ);
    expect(ctf.score).toEqual([10, 0]);
    expect(ctf.wire().zone).toBe(HOLD.CONTESTED);
    at(0, 40);
    tick(3 * TICK_HZ);
    expect(ctf.score).toEqual([10, 3]);
    at(2, 40);
    tick(4 * TICK_HZ);
    expect(ctf.score).toEqual([10, 3]);
    expect(ctf.wire().zone).toBe(HOLD.EMPTY);
  });

  it('leaves the flags at home: nobody takes one at its stand', () => {
    const { ctf, at, tick } = game();
    at(0, 20);
    at(2, -20);
    tick(TICK_HZ);
    expect(ctf.flags.map(f => f.state)).toEqual([FLAG.HOME, FLAG.HOME]);
  });

  it('is won by the first team to hold it Rules.scoreLimit seconds', () => {
    const { ctf, at, tick } = game();
    at(3, 0);
    expect(tick(ZONE_SCORE * TICK_HZ - 1)).toBeUndefined();
    expect(tick()).toBe('end');
    expect(ctf.score).toEqual([0, ZONE_SCORE]);
    expect(ctf.winner()).toBe(TEAM.BLUE);
  });

  it('goes at the time limit to the longer holder', () => {
    const { ctf, at, tick } = game({ timeLimit: 30 });
    at(0, 0);
    tick(11 * TICK_HZ);
    at(0, 40);
    at(2, 0);
    tick(10 * TICK_HZ);
    at(2, 40);
    expect(tick(9 * TICK_HZ)).toBe('end');
    expect(ctf.score).toEqual([11, 10]);
    expect(ctf.winner()).toBe(TEAM.RED);
  });

  it('is a draw when both held it as many whole seconds, as the score shows', () => {
    const { ctf, at, tick } = game({ timeLimit: 30 });
    at(0, 0);
    tick(10 * TICK_HZ + 30);
    at(0, 40);
    at(2, 0);
    tick(10 * TICK_HZ);
    at(2, 40);
    expect(tick(10 * TICK_HZ - 30)).toBe('end');
    expect(ctf.score).toEqual([10, 10]);
    expect(ctf.winner()).toBe(-1);
  });

  it('starts the next match with nothing held', () => {
    const { ctf, at, tick } = game({ timeLimit: 2 });
    at(0, 0);
    expect(tick(2 * TICK_HZ)).toBe('end');
    expect(tick(END_SCREEN * TICK_HZ)).toBe('start');
    expect(ctf.score).toEqual([0, 0]);
    expect(ctf.zone?.held).toEqual([0, 0]);
  });
});

/** The rectangles of the nav that a body walking, jumping and dropping gets to from `from`. */
const reached = (w: World, from: number): Set<number> => {
  const nav = navOf(w);
  const seen = new Set([from]);
  const todo = [from];
  while (todo.length) {
    for (const e of nav.out[todo.pop()!]) {
      if (!seen.has(e.to)) {
        seen.add(e.to);
        todo.push(e.to);
      }
    }
  }
  return seen;
};

describe('the zone of each map', () => {
  for (const [key, def] of Object.entries(MAPS)) {
    it(`${key}: stands on a floor both teams get to from their spawns, over the water`, () => {
      const w = build(def);
      const at = zoneOf(w);
      expect(at[1]).toBeGreaterThan(def.floor);
      if (def.water !== undefined) {
        expect(at[1]).toBeGreaterThan(def.water);
      }
      const nav = navOf(w);
      const [poly, onto] = locate(nav, w, at);
      expect(poly).toBeGreaterThanOrEqual(0);
      expect(Math.hypot(onto[0] - at[0], onto[1] - at[1], onto[2] - at[2])).toBeLessThan(0.5);
      for (const team of def.teams) {
        const [sx, sy, sz] = team.spawns[0];
        const [start] = locate(nav, w, [sx, sy, sz]);
        expect(reached(w, start).has(poly)).toBe(true);
      }
    });
  }
});
