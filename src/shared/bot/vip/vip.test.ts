// The bots in escort (bot/vip/): the roles dealt round the VIP, the points along his route, the
// spots his guards, scouts, ambushers and defenders stand at.
import { describe, expect, it } from 'vitest';
import { EYE } from '../../constants/core';
import type { Vec3 } from '../../nav';
import { spawn } from '../../physics';
import { TEX } from '../../types';
import { ESCORTS, ESCORT_R, STOPPERS } from '../../vip/data';
import type { Route } from '../../vip/route';
import { build, hidden } from '../../world';
import { KEEP } from '../constants';
import { flat } from '../geometry';
import type { Seen } from '../types';
import { AMBUSH_SIDE, GUARD_AHEAD, HIGH_SPOTS, LEG_NEAR } from './data';
import {
  ambushSpot,
  guardSpot,
  highGround,
  landingOf,
  placeOf,
  pointAt,
  rankOf,
  ringSpot,
  routeSpot,
  vipSquad,
  wayOf,
} from '.';
import type { VipSight } from '.';

// A flat floor, red's stand at +z, blue's (the extraction) at -z; a wall across x = 20 for cover,
// a block 4 m high 20 m before the extraction for high ground.
const world = build({
  brushes: [
    { min: [-50, -5, -50], max: [50, 0, 50], top: TEX.TILE, side: TEX.TILE },
    { min: [19, 0, -10], max: [21, 4, 10], top: TEX.TILE, side: TEX.TILE },
    { min: [-10, 0, -24], max: [10, 4, -14], top: TEX.TILE, side: TEX.TILE },
  ],
  teams: [
    { base: [0, 0, 40], spawns: [[0, 0, 40, 0]] },
    { base: [0, 0, -40], spawns: [[0, 0, -40, Math.PI]] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});

/** A route straight down the floor from red's stand to blue's, with a run-up and a leap in it. */
const route: Route = {
  points: [
    [0, 0, 40],
    [0, 0, 20],
    [0, 0, 10],
    [0, 0, 0],
    [0, 0, -40],
  ],
  along: [0, 20, 30, 40, 80],
  legs: ['', '', 'go', 'leap', ''],
  length: 80,
  extract: [0, 0, -40],
};
const sight = (id: number, more: Partial<VipSight> = {}): VipSight => ({
  id,
  escorted: true,
  extract: route.extract,
  route,
  best: 0,
  along: 0,
  ...more,
});
/** A player of `team` at (x, z), a bot unless said. */
const at = (id: number, team: number, x: number, z: number, more: Partial<Seen> = {}): Seen => ({
  id,
  team,
  state: { ...spawn(team, world, id, team), x, y: 0, z, ammo: 10, mag: 5 },
  bot: true,
  ...more,
});
const roles = (team: number, players: Seen[], v = sight(1), last?: ReturnType<typeof vipSquad>) =>
  [...vipSquad(team, players, v, last).roles].sort(([a], [b]) => a - b);

describe('vipSquad', () => {
  const vip = at(1, ESCORTS, 0, 30);
  const red = [vip, at(2, ESCORTS, 2, 30), at(3, ESCORTS, 0, 20), at(4, ESCORTS, 3, 31)];
  const blue = [
    at(5, STOPPERS, 0, 10),
    at(6, STOPPERS, 0, -10),
    at(7, STOPPERS, 5, 0),
    at(8, STOPPERS, 0, -30),
  ];

  it('makes red’s two bots nearest the VIP his guards and the others scouts; he takes no role', () => {
    expect(roles(ESCORTS, [...red, ...blue])).toEqual([
      [2, 'bodyguard'],
      [3, 'scout'],
      [4, 'bodyguard'],
    ]);
    // In any order: the same roles in every head.
    expect(roles(ESCORTS, [...blue, ...red].reverse())).toEqual(roles(ESCORTS, red));
    // A human takes no role.
    expect(roles(ESCORTS, [vip, at(9, ESCORTS, 1, 30, { bot: undefined })])).toEqual([]);
  });

  it('makes blue’s nearest third harass and the others lie in ambush', () => {
    expect(roles(STOPPERS, [...red, ...blue])).toEqual([
      [5, 'harass'],
      [6, 'ambush'],
      [7, 'ambush'],
      [8, 'ambush'],
    ]);
    expect(roles(STOPPERS, blue.slice(0, 2)).map(([, r]) => r)).toEqual(['ambush', 'ambush']);
  });

  it('gives a tie to the lower id, and keeps a guard on its role against one less than KEEP nearer', () => {
    const tie = [vip, at(4, ESCORTS, 5, 30), at(3, ESCORTS, 0, 25), at(2, ESCORTS, 0, 35)];
    expect(roles(ESCORTS, tie)).toEqual([
      [2, 'bodyguard'],
      [3, 'bodyguard'],
      [4, 'scout'],
    ]);
    const last = vipSquad(ESCORTS, red, sight(1));
    const near = at(9, ESCORTS, 0, 30 - 3 + KEEP - 1);
    const shifted = [
      vip,
      at(2, ESCORTS, 0, 27),
      at(3, ESCORTS, 0, 10),
      at(4, ESCORTS, 0, 33),
      near,
    ];
    expect(roles(ESCORTS, shifted, sight(1), last).find(([id]) => id === 9)).toEqual([9, 'scout']);
  });

  it('deals by the VIP’s comeback spot while he is down, and no role before he is chosen', () => {
    const down = { ...vip, state: { ...vip.state, down: 30 } };
    expect(placeOf(sight(1, { best: 25 }), down)).toEqual(route.points[1]);
    expect(placeOf(sight(1), vip)).toEqual([0, 0, 30]);
    expect(roles(ESCORTS, red, sight(-1))).toEqual([]);
  });

  it('ranks a bot among those of its role by id', () => {
    const r = new Map([
      [7, 'ambush' as const],
      [3, 'ambush' as const],
      [5, 'harass' as const],
      [9, 'ambush' as const],
    ]);
    expect([3, 7, 9].map(id => rankOf(r, id, 'ambush'))).toEqual([0, 1, 2]);
  });
});

describe('the route’s points', () => {
  it('reads a point and its stretch’s way along the route, clamped to its ends', () => {
    expect(pointAt(route, 25).at).toEqual([0, 0, 15]);
    // Down the route toward -z: yaw 0.
    expect(pointAt(route, 25).yaw).toBeCloseTo(0);
    expect(pointAt(route, -5).at).toEqual(route.points[0]);
    expect(pointAt(route, 99).at).toEqual(route.extract);
    // From off the route, the way goes toward its point WAY_LOOK on.
    expect(wayOf(route, 0, [8, 0, 32])).toBeCloseTo(Math.PI / 2);
  });

  it('sends the guards to the end of the leap ahead, from LEG_NEAR before its run-up', () => {
    expect(landingOf(route, 20 - LEG_NEAR - 1, [0, 0, 40 - 20 + LEG_NEAR + 1])).toBeUndefined();
    // Before the run-up and on it: past the leap.
    expect(landingOf(route, 20 - LEG_NEAR + 1, [0, 0, 20 + LEG_NEAR - 1])).toEqual(route.points[3]);
    expect(landingOf(route, 35, [0, 0, 5])).toEqual(route.points[3]);
    // Past it, and off the route: none.
    expect(landingOf(route, 50, [0, 0, -10])).toBeUndefined();
    expect(landingOf(route, 25, [10, 0, 15])).toBeUndefined();
  });

  it('finds the nearest point of the mesh back along the route from one off it', () => {
    const off: Route = { ...route, points: route.points.map(([x, y, z]) => [x + 60, y, z]) };
    // Past the floor's edge (x 50) the whole route is off the mesh: the point it started from.
    expect(routeSpot(world, off, 30, 10)).toEqual(pointAt(off, 10).at);
    const on = routeSpot(world, route, 30, 10);
    expect(flat(on[0], on[2], 0, 10)).toBeLessThan(0.5);
  });
});

describe('the spots', () => {
  it('puts the guards within the escort’s reach of the VIP, one ahead and one behind', () => {
    const place: Vec3 = [0, 0, 30];
    const [ahead, behind] = [0, 1].map(k => guardSpot(world, place, 0, k));
    for (const g of [ahead, behind]) {
      expect(Math.hypot(g[0] - place[0], g[2] - place[2])).toBeLessThan(ESCORT_R - 1.5);
    }
    // Yaw 0 faces -z: ahead is at a lower z, and the two stand on either side of his way.
    expect(ahead[2]).toBeCloseTo(30 - GUARD_AHEAD, 1);
    expect(behind[2]).toBeGreaterThan(30);
    expect(Math.sign(ahead[0])).toBe(-Math.sign(behind[0]));
    // Off the floor: his own place.
    expect(guardSpot(world, [49, 0, 0], -Math.PI / 2, 0)).toEqual([49, 0, 0]);
  });

  it('lies in ambush behind cover from the VIP that sees the route', () => {
    // The VIP east of the wall, the route's point on it: the ambush is west of the wall.
    const vip: Vec3 = [30, 0, 0];
    const spot = ambushSpot(world, [14, 0, 0], vip);
    expect(flat(spot[0], spot[2], 14, 0)).toBeCloseTo(AMBUSH_SIDE, 0);
    const eye = (v: Vec3): Vec3 => [v[0], v[1] + EYE, v[2]];
    expect(hidden(world, eye(spot), eye(vip))).toBe(true);
    expect(hidden(world, eye(spot), eye([14, 0, 0]))).toBe(false);
    // In the open, nowhere is hidden: the route's point itself.
    expect(ambushSpot(world, [-30, 0, 30], [-30, 0, 20])).toEqual([-30, 0, 30]);
  });

  it('takes the highest ground near the extraction', () => {
    const tops = highGround(world, route);
    expect(tops).toHaveLength(HIGH_SPOTS);
    expect(tops[0][1]).toBeCloseTo(4, 0);
    expect(highGround(world, route)).toBe(tops);
  });

  it('spreads the defenders and the holders round a point', () => {
    const spots = [0, 1, 2, 3].map(k => ringSpot(world, route.extract, 6, k, 4));
    for (const v of spots) {
      expect(flat(v[0], v[2], 0, -40)).toBeCloseTo(6, 0);
    }
    expect(new Set(spots.map(v => `${v[0].toFixed(1)},${v[2].toFixed(1)}`)).size).toBe(4);
  });
});
