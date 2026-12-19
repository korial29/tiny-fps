// Escort's rules off the room (vip/): the VIP's choice, his escort within ESCORT_R, his progress
// along the route (kept, never back), the extraction and the winner. Highline, passed explicitly:
// ROOFTOPS has no nav way between its stands (its route stops short, tested below).
import { describe, expect, it } from 'vitest';
import { kitOf } from '../kit';
import { ROOFTOPS } from '../map';
import { MAPS } from '../maps';
import { build } from '../world';
import { ESCORTS, ESCORT_R, EXTRACT_R, STOPPERS, VIP_DOWNS, VIP_HP, VIP_PACE } from './data';
import { Convoy, vipOf } from './match';
import { alongOf, routeOf, spotOf } from './route';
import { isEscortMode, vipKit } from '.';
import type { Vec3 } from '.';

const highline = build(MAPS.highline);
const route = routeOf(highline);
const bot = true;

/** The point `d` metres along the route. */
const at = (d: number): Vec3 => {
  let i = 1;
  while (i < route.points.length - 1 && route.along[i] < d) {
    i++;
  }
  const [a, b] = [route.points[i - 1], route.points[i]];
  const t = (d - route.along[i - 1]) / (route.along[i] - route.along[i - 1]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
};
const state = ([x, y, z]: Vec3) => ({ x, y, z });

describe('escort: the route', () => {
  it('goes from red’s flag stand to blue’s on Highline, and stops short on ROOFTOPS', () => {
    const [from, to] = highline.def.teams.map(t => t.base);
    expect(route.points[0]).toEqual(from);
    expect(route.extract).toEqual(to);
    const end = route.points.at(-1)!;
    expect(Math.hypot(end[0] - to[0], end[2] - to[2])).toBeLessThan(EXTRACT_R);
    expect(route.length).toBeGreaterThan(200);
    expect(routeOf(highline)).toBe(route);
    const roofs = routeOf(build(ROOFTOPS));
    const far = roofs.points.at(-1)!;
    expect(Math.hypot(far[0] - roofs.extract[0], far[2] - roofs.extract[2])).toBeGreaterThan(10);
  });

  it('reads a place along it, but not off it nor from far ahead', () => {
    expect(alongOf(route, at(30), 25)).toBeCloseTo(30, 3);
    expect(alongOf(route, [at(30)[0] + 20, at(30)[1], at(30)[2]], 25)).toBe(25);
    // A place far down the route counts only once progress is near it.
    expect(alongOf(route, at(200), 0)).toBe(0);
    expect(alongOf(route, at(200), 195)).toBeCloseTo(200, 3);
  });

  it('brings a downed VIP back at the last corner he got past', () => {
    const d = (route.along[3] + route.along[4]) / 2;
    expect(spotOf(route, d)).toBe(route.points[3]);
    expect(spotOf(route, 0)).toBe(route.points[0]);
  });
});

describe('escort: the VIP', () => {
  it('is red’s first bot by join order, never a human, nobody without a red bot', () => {
    expect(
      vipOf([
        { id: 1, team: ESCORTS, bot: false, since: 0 },
        { id: 4, team: ESCORTS, bot, since: 3 },
        { id: 3, team: ESCORTS, bot, since: 2 },
        { id: 2, team: STOPPERS, bot, since: 1 },
      ]),
    ).toBe(3);
    expect(vipOf([{ id: 1, team: ESCORTS, bot: false, since: 0 }])).toBe(-1);
    expect(vipOf([{ id: 2, team: STOPPERS, bot, since: 0 }])).toBe(-1);
  });

  it('is kept while he plays, chosen again when he goes', () => {
    const c = new Convoy(route);
    const all = [
      { id: 3, team: ESCORTS, bot, since: 2 },
      { id: 4, team: ESCORTS, bot, since: 3 },
    ];
    expect(c.appoint(all)).toBe(true);
    expect(c.vip).toBe(3);
    expect(c.appoint(all)).toBe(false);
    expect(c.appoint(all.slice(1))).toBe(true);
    expect(c.vip).toBe(4);
  });

  it('has double health and walks', () => {
    const kit = kitOf(0, highline.def);
    expect(vipKit(kit).hp).toBe(kit.hp * VIP_HP);
    expect(vipKit(kit).run).toBe(VIP_PACE);
    expect(vipKit(kit)).toBe(vipKit(kit));
    expect(isEscortMode({ mode: 'escort' })).toBe(true);
    expect(isEscortMode({ mode: 'ctf' })).toBe(false);
  });
});

describe('escort: the match', () => {
  const convoy = () => {
    const c = new Convoy(route);
    c.appoint([{ id: 1, team: ESCORTS, bot, since: 0 }]);
    return c;
  };

  it('is escorted by a living mate within 6 m, not by himself nor a foe', () => {
    const c = convoy();
    const v = at(20);
    const vip = { id: 1, team: ESCORTS, state: state(v) };
    c.tick([vip]);
    expect(c.escorted).toBe(false);
    c.tick([vip, { id: 2, team: STOPPERS, state: state([v[0] + 1, v[1], v[2]]) }]);
    expect(c.escorted).toBe(false);
    c.tick([vip, { id: 3, team: ESCORTS, state: state([v[0], v[1], v[2] + ESCORT_R - 0.1]) }]);
    expect(c.escorted).toBe(true);
    c.tick([vip, { id: 3, team: ESCORTS, state: state([v[0], v[1], v[2] + ESCORT_R + 0.1]) }]);
    expect(c.escorted).toBe(false);
  });

  it('keeps his progress in percents, never back, and wins it for red at the extraction', () => {
    const c = convoy();
    for (let d = 0; d <= 100; d += 5) {
      c.tick([{ id: 1, team: ESCORTS, state: state(at(d)) }]);
    }
    const p = c.percent();
    expect(p).toBe(Math.floor((100 * 100) / route.length));
    c.tick([{ id: 1, team: ESCORTS, state: state(at(10)) }]);
    c.down(1);
    expect(c.percent()).toBe(p);
    expect(c.done(VIP_DOWNS)).toBe(false);
    c.best = route.length - 1;
    expect(c.percent()).toBe(99);
    const [x, y, z] = route.extract;
    c.tick([{ id: 1, team: ESCORTS, state: { x: x + EXTRACT_R - 0.1, y, z } }]);
    expect(c.percent()).toBe(100);
    expect(c.done(VIP_DOWNS)).toBe(true);
    expect(c.winner()).toBe(ESCORTS);
  });

  it('gives blue the match at 3 downs of the VIP, not of anyone else', () => {
    const c = convoy();
    c.down(2);
    c.down(-1);
    expect(c.downs).toBe(0);
    for (let k = 0; k < VIP_DOWNS; k++) {
      expect(c.done(VIP_DOWNS)).toBe(false);
      c.down(1);
    }
    expect(c.done(VIP_DOWNS)).toBe(true);
    expect(c.winner()).toBe(STOPPERS);
    c.reset();
    expect([c.vip, c.downs, c.best, c.out]).toEqual([-1, 0, 0, false]);
  });
});
