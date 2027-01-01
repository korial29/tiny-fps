// The insurgent city in capture the flag: two bases that are not mirrored, balanced by where things stand. The ways are
// walked with the real physics by the bots' own pilot, both ways.
import { describe, expect, it } from 'vitest';
import { join, snap } from '../../../test/bot';
import { problems } from '../../../test/pickups';
import { Bot } from '../bot';
import { JUMP_SPEED, SNAP_EVERY, TICK_HZ } from '../constants/core';
import { KITS, ROLE } from '../kit';
import { missingRacks } from '../mapcheck/racks';
import { MAPS, mapOf } from '../maps';
import { navOf, path } from '../nav';
import { move, spawn } from '../physics';
import { canStand, floorAt } from '../physics/collision';
import { campsOf } from '../respawn/camp';
import { Room } from '../room';
import { FLAG } from '../types';
import { build, hidden } from '../world';
import { REVOLT_ARENA } from './arena';
import { CLOTHS, FLAGS, YARD } from './bases';
import { REVOLT_CTF as CTF, WAYS } from './ctf';
import type { Vec3 } from './data';
import { ROADS } from './data';
import { REVOLT } from './level';

type Body = Parameters<typeof canStand>[0];

const world = build(CTF);
const nav = navOf(world);
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
/** How far apart two times are, as a share of their mean. */
const gap = (a: number, b: number) => Math.abs(a - b) / ((a + b) / 2);

/** What of a bot the walk drives by hand. */
interface Piloted {
  goal?: Vec3;
  ticks: number;
  pilot: (q: ReturnType<typeof spawn>) => { keys: number; yaw: number };
}
/** Seconds a class's pilot takes through `pts`, as straight as it can or as a bot plans its way in a match; Infinity when it cannot. */
const walk = (
  pts: readonly (readonly number[])[],
  role: number = ROLE.MARINE,
  short = true,
  prefer = -1,
  track?: Vec3[],
): number => {
  const kit = KITS[role];
  const p = Object.assign(spawn(0, world, 0, 0), { x: pts[0][0], y: pts[0][1], z: pts[0][2] });
  let k = 0;
  for (const to of pts.slice(1) as Vec3[]) {
    const bot = new Bot(1) as unknown as Piloted;
    const plan = () =>
      Object.assign(bot, {
        world,
        steps: path(nav, world, [p.x, p.y, p.z], to, prefer, short),
        step: 0,
        flight: undefined,
        goal: to,
        steer: kit.jump !== JUMP_SPEED || (kit.pace ?? 1) > 1,
        best: Infinity,
      });
    plan();
    const end = k + 25 * TICK_HZ;
    while (Math.hypot(p.x - to[0], p.z - to[2]) > 1.2 || Math.abs(p.y - to[1]) > 0.6) {
      if (k > end) {
        return Infinity;
      }
      // As in a match: a new way when it gives one up, none in the middle of a jump's (bot/index.ts).
      if (!bot.goal) {
        plan();
      }
      bot.ticks++;
      const m = bot.pilot(p);
      move(p, { keys: m.keys, yaw: m.yaw, pitch: 0, seq: k++ & 0xffff }, world, 0, [], kit);
      track?.push([p.x, p.y, p.z]);
    }
  }
  return k / TICK_HZ;
};
const [red, blue] = CTF.teams;
const way = (k: keyof typeof WAYS) => [red.base, ...WAYS[k], blue.base];

describe('the insurgent city in capture the flag', () => {
  it('is a variant of its own, the other modes and the uprising as they were', () => {
    expect(mapOf('revolt', 'ctf')).toBe(CTF);
    expect(mapOf('revolt', 'deathmatch')).toBe(REVOLT_ARENA);
    expect(mapOf('revolt', 'assassination')).toBe(REVOLT);
    expect(REVOLT_ARENA.brushes).toBe(REVOLT.brushes);
    expect(CTF.brushes).toHaveLength(REVOLT.brushes.length + YARD.length + CLOTHS.length);
    for (const def of [REVOLT, REVOLT_ARENA]) {
      expect([def.lanes, def.camps]).toEqual([undefined, undefined]);
    }
    // The bots' ways by lanes, and the room they ask for over an edge (nav/portals.ts), are this map's alone.
    for (const key of Object.keys(MAPS)) {
      for (const mode of ['ctf', 'deathmatch', 'survival'] as const) {
        const def = mapOf(key, mode);
        expect(def === CTF || def.lanes === undefined, `${key} ${mode}`).toBe(true);
      }
    }
  });

  it('has the six racks a side and its pick-ups on tops with room', () => {
    expect(missingRacks(CTF)).toEqual([]);
    const [slab, ...rest] = CTF.brushes;
    const roads = ROADS.map(([x0, x1, z0, z1]) => ({
      ...slab,
      min: [x0, slab.min[1], z0] as Vec3,
      max: [x1, slab.max[1], z1] as Vec3,
    }));
    // The starts are in closed rooms, a few steps from the yard their first rack stands in: none sees it. It is near.
    const found = problems({ ...CTF, brushes: [...roads, ...rest] });
    expect(found.filter(l => !l.includes('not in sight of the spawn'))).toEqual([]);
    for (const { rack, spawns } of CTF.teams) {
      for (const at of spawns) {
        expect(walk([at.slice(0, 3), rack!])).toBeLessThan(3);
      }
    }
  });

  it('starts and brings back each side on floors with room, none in the other’s sight at the start', () => {
    for (const [x, y, z] of [...CTF.teams.flatMap(t => t.spawns), ...campsOf(world).flat()]) {
      expect(floorAt(world, x, z, y + 0.5), `${x},${y},${z}`).toBeCloseTo(y, 1);
      expect(canStand({ x, y, z } as Body, world)).toBe(true);
    }
    for (const t of CTF.teams) {
      expect(t.spawns).toHaveLength(8);
      for (const [x, , z] of t.spawns) {
        expect(Math.hypot(x - t.base[0], z - t.base[2])).toBeLessThan(13);
      }
    }
    for (const a of red.spawns) {
      for (const b of blue.spawns) {
        expect(hidden(world, [a[0], a[1] + 1.6, a[2]], [b[0], b[1] + 1.2, b[2]])).toBe(true);
      }
    }
  });

  it.each([ROLE.MARINE, ROLE.HUNTER])(
    'takes class %i the same time by each way for both sides, within 5 %%',
    role => {
      for (const k of Object.keys(WAYS) as (keyof typeof WAYS)[]) {
        const [out, back] = [walk(way(k), role), walk(way(k).reverse(), role)];
        expect(out, k).toBeLessThan(20);
        expect(gap(out, back), `${k} ${out} ${back}`).toBeLessThan(0.05);
      }
    },
  );

  it('lets a ninja through each way, both ways', () => {
    for (const k of Object.keys(WAYS) as (keyof typeof WAYS)[]) {
      const [out, back] = [walk(way(k), ROLE.NINJA), walk(way(k).reverse(), ROLE.NINJA)];
      expect(Math.max(out, back), k).toBeLessThan(20);
      expect(gap(out, back), `${k} ${out} ${back}`).toBeLessThan(0.06);
    }
  });

  it('takes a bot the same time to the enemy’s flag as it plans its way in a match', () => {
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
      const [out, back] = [
        walk([red.base, blue.base], role, false),
        walk([blue.base, red.base], role, false),
      ];
      expect(gap(out, back), `${role} ${out} ${back}`).toBeLessThan(0.05);
    }
  });

  it.each([0, 1, 2, 3])('takes a bot sent by way %i the same time for both sides', prefer => {
    for (const role of [ROLE.MARINE, ROLE.NINJA]) {
      const [out, back] = [
        walk([red.base, blue.base], role, false, prefer),
        walk([blue.base, red.base], role, false, prefer),
      ];
      expect(gap(out, back), `${role} ${out} ${back}`).toBeLessThan(0.06);
    }
  });

  it('lets a bot down from the posts and the signals a hand may catch', () => {
    for (const { min, max } of CTF.brushes) {
      const at: Vec3 = [(min[0] + max[0]) / 2, max[1], (min[2] + max[2]) / 2];
      const post = Math.max(max[0] - min[0], max[2] - min[2]) < 0.35 && at[1] > 2 && at[1] < 5;
      if (post && canStand({ x: at[0], y: at[1], z: at[2] } as Body, world)) {
        expect(walk([at, red.base], ROLE.NINJA, false), at.join()).toBeLessThan(20);
      }
    }
  });

  it('lets a bot down from the van under the footbridge, by a side its head clears', () => {
    const van: Vec3 = [-2.43, 1.82, 17.59];
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
      for (const { base } of CTF.teams) {
        expect(walk([van, base], role, false), `${role} ${base}`).toBeLessThan(20);
      }
    }
  });

  it('shows neither flag for long to those who come for it, down a street or over the roofs', () => {
    const seen = [blue, red].map((from, k) => {
      const { base } = CTF.teams[k];
      return [0, 1, 2, 3].map(prefer => {
        const track: Vec3[] = [];
        expect(walk([from.base, base], ROLE.MARINE, false, prefer, track)).toBeLessThan(20);
        const open = track.filter(
          ([x, y, z]) => !hidden(world, [x, y + 1.6, z], [base[0], base[1] + 1.2, base[2]]),
        );
        return open.length / TICK_HZ;
      });
    });
    // 6 s by the square when red's flag stood in the main street's line (2027-01-01): blue won twice as often.
    expect(Math.max(...seen.flat()), seen.join(' | ')).toBeLessThan(3);
    expect(Math.abs(mean(seen[0]) - mean(seen[1])), seen.join(' | ')).toBeLessThan(0.8);
  });

  it('puts both sides as far from both flags, at the start and when they come back', () => {
    const to = (from: readonly (readonly number[])[], flag: readonly number[]) =>
      mean(from.map(q => walk([q.slice(0, 3), flag])));
    const camps = campsOf(world);
    expect(gap(to(camps[0], red.base), to(camps[1], blue.base))).toBeLessThan(0.06);
    expect(gap(to(camps[0], blue.base), to(camps[1], red.base))).toBeLessThan(0.06);
    expect(gap(to(red.spawns, blue.base), to(blue.spawns, red.base))).toBeLessThan(0.06);
    // A second from their own flag: the gap in seconds, where a share of it says nothing.
    expect(Math.abs(to(red.spawns, red.base) - to(blue.spawns, blue.base))).toBeLessThan(0.3);
  });

  it('keeps the power-ups half way', () => {
    for (const at of [...CTF.furies!, ...CTF.plates!]) {
      expect(
        gap(walk([red.base, at], ROLE.MARINE, false), walk([blue.base, at], ROLE.MARINE, false)),
        at.join(),
      ).toBeLessThan(0.1);
    }
  });

  it('parts the middle of the city into four ways for the bots', () => {
    expect(nav.ways).toBe(4);
    for (const [k, prefer] of (Object.keys(WAYS) as (keyof typeof WAYS)[]).map(
      (w, i) => [w, i] as const,
    )) {
      const mid = nav.polys.filter((_, i) => nav.route[i] === prefer);
      expect(mid.length, k).toBeGreaterThan(0);
    }
  });

  it.each([0, 1])('has side %i take the other’s flag and bring it home', side => {
    const room = new Room({ mode: 'ctf', map: 'revolt', bots: 0 });
    const c = join(room, 'Ann');
    const other = join(room, 'Bob');
    const me = room.players().find(p => p.info.team === side)!;
    const view = me.info.name === 'Ann' ? c : other;
    const stand = ([x, y, z]: readonly number[]) => {
      Object.assign(me.state, { x, y, z, vx: 0, vy: 0, vz: 0 });
      for (let k = 0; k < 2 * SNAP_EVERY; k++) {
        room.tick();
      }
    };
    stand(FLAGS[1 - side]);
    expect(snap(view).flags[1 - side].state).toBe(FLAG.CARRIED);
    stand(FLAGS[side]);
    expect(snap(view).score[side]).toBe(1);
    expect(snap(view).flags.map(f => f.state)).toEqual([FLAG.HOME, FLAG.HOME]);
  });
});
