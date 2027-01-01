// The insurgent city in deathmatch and survival: the uprising's city, without its rules, with racks
// everywhere a bot can walk to, and no top a xeno cannot reach.
import { describe, expect, it } from 'vitest';
import { join } from '../../../test/bot';
import { problems } from '../../../test/pickups';
import { Sim } from '../../../test/pilot';
import { fly } from '../../../test/routes';
import { TICK_HZ } from '../constants/core';
import { havensOf } from '../deathmatch/havens';
import { KITS, ROLE } from '../kit';
import { RACKS, missingRacks } from '../mapcheck/racks';
import { ARENAS, MAPS, mapOf } from '../maps';
import { navOf, path } from '../nav';
import { canStand, floorAt } from '../physics/collision';
import { Room } from '../room';
import { lairsOf } from '../survival/lairs';
import { build } from '../world';
import type { Vec3 } from './data';
import { REVOLT_ARENA as ARENA } from './arena';
import { ROADS } from './data';
import { REVOLT } from './level';

const world = build(ARENA);
const PICKS = ['packs', 'ammo', 'cells', 'vests', 'furies', 'plates'] as const;
const spawns = ARENA.teams.flatMap(t => t.spawns);
const points: Vec3[] = [
  ...spawns.map(([x, y, z]): Vec3 => [x, y, z]),
  ...ARENA.teams.flatMap(t => RACKS.map(r => t[r]!)),
  ...PICKS.flatMap(k => ARENA[k] ?? []),
];
const off = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The points of `all` a class's mesh cannot walk to from the first spawn, or back. */
const lost = (all: Vec3[], climbs: boolean) => {
  const nav = navOf(world, climbs);
  const home = points[0];
  const ends = (from: Vec3, to: Vec3) => path(nav, world, from, to).at(-1)?.to ?? from;
  return all.filter(q => off(ends(home, q), q) > 1 || off(ends(q, home), home) > 1);
};

describe('the insurgent city as an arena', () => {
  it('is the city of the uprising to the last brush, without its rules', () => {
    expect(ARENA.brushes).toBe(REVOLT.brushes);
    expect(ARENA.scenery).toBe('revolt');
    expect(ARENA.revolt).toBeUndefined();
    expect(ARENA.masts).toHaveLength(REVOLT.revolt!.relays.length);
    // The hall's gate is no wall: one walks in from the plaza.
    expect(lost([[0, 0, -12.9]], false)).toEqual([]);
  });

  it('is played in deathmatch and survival, the uprising keeping its own', () => {
    expect(mapOf('revolt', 'deathmatch')).toBe(ARENA);
    expect(mapOf('revolt', 'survival')).toBe(ARENA);
    expect(mapOf('revolt', 'assassination')).toBe(REVOLT);
    expect(ARENAS.revolt).toBe(REVOLT);
    expect(MAPS).not.toHaveProperty('revolt');
    expect(missingRacks(REVOLT)).not.toEqual([]);
  });

  it('has the six racks a side and its pick-ups on tops with room', () => {
    expect(missingRacks(ARENA)).toEqual([]);
    expect([ARENA.furies, ARENA.plates].map(a => a?.length)).toEqual([1, 1]);
    // The street's slab runs under the pavements: cut to the roads for the check of the tops.
    const [slab, ...rest] = ARENA.brushes;
    const roads = ROADS.map(([x0, x1, z0, z1]) => ({
      ...slab,
      min: [x0, slab.min[1], z0] as Vec3,
      max: [x1, slab.max[1], z1] as Vec3,
    }));
    expect(problems({ ...ARENA, brushes: [...roads, ...rest] })).toEqual([]);
  });

  it('brings one in on a floor with room, on the ground and on the roofs of every side', () => {
    for (const [x, y, z] of points) {
      expect(floorAt(world, x, z, y + 0.5), `${x},${y},${z}`).toBeCloseTo(y, 5);
    }
    for (const [x, y, z] of spawns) {
      expect(canStand({ x, y, z } as Parameters<typeof canStand>[0], world)).toBe(true);
    }
    const roofs = spawns.filter(s => s[1] > 3);
    for (const on of [spawns, roofs]) {
      expect(on.some(([x]) => x < -20) && on.some(([x]) => x > 20)).toBe(true);
      expect(on.some(([, , z]) => z < -22)).toBe(true);
    }
    expect(havensOf(world).length).toBeGreaterThan(80);
  });

  it('has every spawn, rack and pick-up on the bots’ ways, there and back', () => {
    expect(lost(points, false)).toEqual([]);
    expect(lost(points, true)).toEqual([]);
  });

  it('lets survival’s waves in from every side, the roofs too', () => {
    const lairs = lairsOf(world);
    for (const side of [
      (q: readonly number[]) => q[0] > 20,
      (q: readonly number[]) => q[2] < -20,
      (q: readonly number[]) => q[2] > 20,
      (q: readonly number[]) => q[1] > 3,
    ]) {
      expect(lairs.filter(l => side(l as unknown as number[])).length).toBeGreaterThan(3);
    }
  });
});

describe('survival’s xenos in the city', () => {
  it.each([
    ['a lamp of the plaza', [3.9, 4.6, 1.3]],
    ['the footbridge’s rail', [-28.55, 6.03, 17.15]],
    ['the statue’s shins', [0.63, 4.2, 4.95]],
  ])('claw a man who stands on %s', (_, [x, y, z]) => {
    const room = new Room({ mode: 'survival', map: 'revolt', bots: 0, botSkill: 4 });
    join(room, 'Ann');
    const me = room.players().find(p => !p.bot)!.state;
    Object.assign(me, { x, y, z, vx: 0, vy: 0, vz: 0 });
    const hp = me.hp;
    for (let k = 0; k < 60 * TICK_HZ && me.hp >= hp; k++) {
      room.tick();
    }
    expect(me.hp).toBeLessThan(hp);
  });
});

describe('the narrow tops, for the xeno', () => {
  it.each(ARENA.perches!.map(p => [p.top.join(), p] as const))(
    'gets up on %s by the real physics',
    (_, { from, legs, top }) => {
      const s = Sim.at(world);
      s.kit = KITS[ROLE.XENO];
      s.put(...from);
      expect(fly(s, legs).ok).toBe(true);
      expect(off([s.p.x, s.p.y, s.p.z], top)).toBeLessThan(1.5);
    },
  );

  it('leaves the men’s mesh and the uprising without them', () => {
    expect(REVOLT.perches).toBeUndefined();
    const up = (climbs: boolean) =>
      navOf(world, climbs)
        .out.flat()
        .filter(e => ARENA.perches!.some(p => e.end && off(e.end, p.top) < 0.3)).length;
    expect(up(true) - up(false)).toBeGreaterThanOrEqual(ARENA.perches!.length);
  });
});
