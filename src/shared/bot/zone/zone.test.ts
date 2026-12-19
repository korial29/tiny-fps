// The bots in king of the hill (bot/zone/): the roles dealt to a team, the covering posts round the
// zone, the spots in it, and the goal a bot picks from them.
import { describe, expect, it } from 'vitest';
import { EYE } from '../../constants/core';
import { HIGHLINE } from '../../map';
import { MAPS } from '../../maps';
import { navOf, path } from '../../nav';
import type { Vec3 } from '../../nav';
import { spawn } from '../../physics';
import { FLAG, TEX } from '../../types';
import type { FlagState } from '../../types';
import { build, hidden } from '../../world';
import { inZone } from '../../zone';
import { zoneOf } from '../../zone/place';
import { HOLD, ZONE_R } from '../../zone/data';
import { KEEP } from '../constants';
import { flat } from '../geometry';
import { Bot } from '../index';
import type { Seen, Sight } from '../types';
import { COVER_IN, COVER_OUT } from './data';
import { contested, coverPosts, sidePosts, spotIn, zoneSquad } from '.';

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
const zone = zoneOf(world);
/** A player of `team` at (x, z), a bot unless said. */
const at = (id: number, team: number, x: number, z: number, more: Partial<Seen> = {}): Seen => ({
  id,
  team,
  state: { ...spawn(team, world, id, team), x, z, ammo: 10, mag: 5 },
  bot: true,
  ...more,
});
const roles = (players: Seen[], holder: number = HOLD.EMPTY, team = 0) =>
  [...zoneSquad(team, players, { at: zone, holder }).roles].sort(([a], [b]) => a - b);
/** A seeded draw, the same every run. */
const draws = (seed = 1) => {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
};

describe('zoneSquad', () => {
  it('sends the nearest two thirds in and has the farthest third cover the zone', () => {
    const red = [at(1, 0, 0, 30), at(2, 0, 0, 5), at(3, 0, 0, 10), at(4, 0, 0, 20)];
    expect(roles(red)).toEqual([
      [1, 'cover'],
      [2, 'hold'],
      [3, 'hold'],
      [4, 'hold'],
    ]);
    const six = [1, 2, 3, 4, 5, 6].map(id => at(id, 0, 0, id * 5));
    expect(roles(six).filter(([, r]) => r === 'cover')).toEqual([
      [5, 'cover'],
      [6, 'cover'],
    ]);
    // One or two bots: no cover, both go in.
    expect(roles(red.slice(0, 2)).map(([, r]) => r)).toEqual(['hold', 'hold']);
  });

  it('deals to the team’s bots up only, again as they come and go', () => {
    const players = [
      at(1, 0, 0, 5),
      at(2, 0, 0, 10, { bot: false }),
      at(3, 0, 0, 15),
      at(4, 1, 0, -5),
      at(5, 0, 0, 20),
      at(6, 0, 0, 25),
    ];
    players[5].state.down = 30;
    expect(roles(players)).toEqual([
      [1, 'hold'],
      [3, 'hold'],
      [5, 'cover'],
    ]);
    // One more bot of the team comes up: still one cover, the farthest.
    players[5].state.down = 0;
    expect(roles(players).filter(([, r]) => r === 'cover')).toEqual([[6, 'cover']]);
  });

  it('sends every bot in while the other team is in the zone', () => {
    const red = [at(1, 0, 0, 30), at(2, 0, 0, 5), at(3, 0, 0, 10)];
    for (const holder of [HOLD.BLUE, HOLD.CONTESTED]) {
      expect(contested(0, holder)).toBe(true);
      expect(roles(red, holder).map(([, r]) => r)).toEqual(['hold', 'hold', 'hold']);
    }
    expect(contested(0, HOLD.RED)).toBe(false);
    expect(contested(0, HOLD.EMPTY)).toBe(false);
    expect(roles(red, HOLD.RED).filter(([, r]) => r === 'cover')).toEqual([[1, 'cover']]);
  });

  it('keeps a bot that went in on its role against one less than KEEP metres nearer', () => {
    const red = [at(1, 0, 0, 10), at(2, 0, 0, 11), at(3, 0, 0, 10 + KEEP + 2)];
    const first = zoneSquad(0, red, { at: zone, holder: HOLD.EMPTY });
    expect(first.roles.get(3)).toBe('cover');
    red[1].state.z = 10 + KEEP + 1;
    red[2].state.z = 10 + KEEP;
    const next = zoneSquad(0, red, { at: zone, holder: HOLD.EMPTY }, first);
    expect(next.roles.get(2)).toBe('hold');
    expect(next.roles.get(3)).toBe('cover');
  });
});

describe('coverPosts', () => {
  for (const [key, def] of Object.entries(MAPS)) {
    it(`${key}: stands just outside the zone, on the mesh, seeing its middle`, () => {
      const w = build(def);
      const foot = zoneOf(w);
      const posts = coverPosts(w, foot);
      expect(posts.length).toBeGreaterThan(4);
      expect(coverPosts(w, foot)).toBe(posts);
      for (const p of posts) {
        const d = flat(p[0], p[2], foot[0], foot[2]);
        expect(d).toBeGreaterThan(ZONE_R + COVER_IN - 0.6);
        expect(d).toBeLessThan(ZONE_R + COVER_OUT + 0.6);
        expect(inZone(foot, { x: p[0], y: p[1], z: p[2] })).toBe(false);
        expect(hidden(w, [p[0], p[1] + EYE, p[2]], [foot[0], foot[1] + 1, foot[2]])).toBe(false);
      }
    });
  }
});

describe('the zone on Highline, mirrored between its ends', () => {
  const w = build(HIGHLINE);
  const foot = zoneOf(w);
  const d = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

  it('is as far by the mesh from each team’s spawns', () => {
    const nav = navOf(w);
    const way = (from: Vec3) => {
      let [length, last] = [0, from];
      for (const { to } of path(nav, w, from, foot)) {
        [length, last] = [length + d(last, to), to];
      }
      return length;
    };
    const [red, blue] = w.def.teams.map(t => t.spawns.map(([x, y, z]) => way([x, y, z])));
    red.forEach((r, k) => expect(Math.abs(r - blue[k])).toBeLessThan(0.5));
  });

  it('gives each team the mirror of the other’s covering posts, in the same order', () => {
    const [red, blue] = [0, 1].map(t => sidePosts(w, foot, t));
    expect(red.length).toBeGreaterThan(4);
    expect(blue).toHaveLength(red.length);
    const [rb, bb] = [w.def.teams[0].base, w.def.teams[1].base];
    red.forEach((p, k) => {
      const q = blue[k];
      // Nearer its own stand, as far from the zone and from its stand as its mirror.
      expect(d(p, rb)).toBeLessThan(d(p, bb));
      expect(d(q, bb)).toBeLessThan(d(q, rb));
      expect(flat(q[0], q[2], foot[0], foot[2])).toBeCloseTo(flat(p[0], p[2], foot[0], foot[2]), 1);
      expect(d(q, bb)).toBeCloseTo(d(p, rb), 1);
      // Highline's ends mirror across z.
      expect(q[0]).toBeCloseTo(p[0], 1);
      expect(q[2] - foot[2]).toBeCloseTo(foot[2] - p[2], 1);
    });
  });
});

describe('spotIn', () => {
  it('draws spots of the floor inside the zone, spread over it', () => {
    const rnd = draws();
    const spots = Array.from({ length: 40 }, () => spotIn(world, zone, rnd));
    for (const s of spots) {
      expect(inZone(zone, { x: s[0], y: s[1], z: s[2] })).toBe(true);
    }
    const far = Math.max(...spots.map(s => flat(s[0], s[2], zone[0], zone[2])));
    expect(far).toBeGreaterThan(ZONE_R / 2);
    expect(new Set(spots.map(s => s.join())).size).toBe(spots.length);
  });
});

describe('Bot: goals in king of the hill', () => {
  const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
  const sight = (me: Seen, others: Seen[], holder: number): Sight => {
    const z = { at: zone, holder };
    return {
      me,
      others,
      flags: [home, home],
      world,
      zone: z,
      squad: zoneSquad(me.team, [me, ...others], z),
    };
  };
  const why = (s: Sight) => {
    const bot = new Bot(s.me.id);
    bot.think(s);
    return bot.view();
  };
  const mates = [at(2, 0, 0, 2), at(3, 0, 0, 4)];

  it('goes into the zone, not to the enemy flag, and covers it from a post when farthest', () => {
    const near = why(sight(at(1, 0, 0, 3), [...mates, at(4, 0, 0, 30)], HOLD.EMPTY));
    expect(near.why).toBe('zone');
    const goal = near.path.at(-1)!;
    expect(inZone(zone, { x: goal[0], y: goal[1], z: goal[2] })).toBe(true);
    const far = why(sight(at(1, 0, 0, 30), mates, HOLD.EMPTY));
    expect(far.why).toBe('cover');
    const post = far.path.at(-1)!;
    // The view rounds to a decimetre.
    const gap = Math.min(...coverPosts(world, zone).map(p => flat(p[0], p[2], post[0], post[2])));
    expect(gap).toBeLessThan(0.1);
  });

  it('pushes in while the other team holds it, and turns to an enemy near it while its own does', () => {
    const blue = at(9, 1, 0, -14);
    expect(why(sight(at(1, 0, 0, 30), mates, HOLD.BLUE)).why).toBe('contest');
    const cover = why(sight(at(1, 0, 0, 30), [...mates, blue], HOLD.RED));
    expect(cover.why).toBe('defend');
    expect(cover.path.at(-1)).toEqual([0, 0, -14]);
    // Far from the zone, the enemy leaves the cover at its post.
    blue.state.z = -40;
    expect(why(sight(at(1, 0, 0, 30), [...mates, blue], HOLD.RED)).why).toBe('cover');
  });
});
