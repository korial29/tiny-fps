import { describe, expect, it } from 'vitest';
import { Bot } from './index';
import { KITS, ROLE } from '../kit';
import type { Kit } from '../kit';
import { HIGHLINE } from '../map';
import { MOON, hops } from '../moon';
import { navOf, path } from '../nav';
import { move, spawn } from '../physics';
import { FLAG, KEY, MODE, TEX } from '../types';
import type { FlagState } from '../types';
import { build } from '../world';
import type { Brush, World, WorldDef } from '../world';

describe('Bot: the gun', () => {
  const slab: Brush = { min: [-50, -5, -50], max: [50, 0, 50], top: TEX.TILE, side: TEX.BRICK };
  const arena = (brushes: Brush[]): WorldDef => ({
    brushes: [slab, ...brushes],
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

  /** Whether a red bot with the gun fires at a blue player 20 m ahead within a second. */
  const fires = (brushes: Brush[]): boolean => {
    const world = build(arena(brushes));
    const bot = new Bot(0);
    const me = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 10, mag: 5 } };
    const foe = { id: 1, team: 1, state: spawn(1, world, 0, 1) };
    let fired = false;
    for (let k = 0; k < 60; k++) {
      const i = bot.think({ me, others: [foe], flags: [home, home], world });
      fired ||= (i.keys & KEY.FIRE) !== 0;
    }
    return fired;
  };

  /** Where a red bot of the kit `kit` with no gun wants to be, a blue player 10 m to its left. */
  const goal = (kit: Kit) => {
    const world = build(arena([]));
    const bot = new Bot(0);
    const me = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: -1 } };
    const foe = { id: 1, team: 1, state: { ...spawn(1, world, 0, 1), x: -10, z: 10 } };
    bot.think({ me, others: [foe], flags: [home, home], world, kit });
    return bot['goal'];
  };

  it('goes at an enemy close by with the claws, and for the flag with a gun', () => {
    expect(goal(KITS[ROLE.XENO])).toEqual([-10, 0, 10]);
    expect(goal(KITS[ROLE.MARINE])).toEqual([0, 0, -40]);
  });

  it('pursues enemies with the katana and mixes normal and special attacks', () => {
    const world = build(arena([]));
    const kit = KITS[ROLE.NINJA];
    const bot = new Bot(0);
    const me = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0, kit), ammo: 20, mag: 6 } };
    const foe = { id: 1, team: 1, state: { ...me.state, id: 1, z: me.state.z - 1.4 } };
    let attacks = 0;
    for (let i = 0; i < 90; i++) {
      const intent = bot.think({ me, others: [foe], flags: [home, home], world, kit });
      expect(intent.keys & KEY.BLADE).toBe(KEY.BLADE);
      attacks |= intent.keys & (KEY.FIRE | KEY.SPECIAL);
    }
    expect(attacks).toBe(KEY.FIRE | KEY.SPECIAL);
    expect(bot.view().why).toBe('hunt');
  });

  it('shoots an enemy in sight, not through a wall', () => {
    expect(fires([])).toBe(true);
    expect(fires([{ min: [-5, 0, -1], max: [5, 4, 1], top: TEX.TILE, side: TEX.BRICK }])).toBe(
      false,
    );
  });
});

describe('Bot: the keys of a leg', () => {
  const world = build(HIGHLINE);
  const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

  it('keeps forward in the air when it has no way yet, to clear the gap it jumped', () => {
    const me = {
      id: 0,
      team: 0,
      state: { ...spawn(0, world, 0, 0), ground: false, mode: MODE.AIR },
    };
    const i = new Bot(0).think({ me, others: [], flags: [home, home], world });
    expect(i.keys & KEY.FORWARD).toBe(KEY.FORWARD);
  });

  it('keeps the sprint of a jump’s run-up with the enemy carrier in sight', () => {
    const me = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 10, mag: 5 } };
    // Blue's player with red's flag, 10 m behind on the same roof.
    const foe = { id: 1, team: 1, state: { ...spawn(1, world, 0, 1), x: 16, y: 26, z: 246 } };
    const carried: FlagState = { ...home, state: FLAG.CARRIED, by: 1 };
    const bot = new Bot(0);
    const goal = [foe.state.x, foe.state.y, foe.state.z];
    // On the Spine's run-up to its 11 m jump: the leg after the run to it.
    const steps = path(
      navOf(world),
      world,
      [me.state.x, me.state.y, me.state.z],
      HIGHLINE.teams[1].base,
      0,
    );
    const step = steps.findIndex(st => st.leg?.k === 'leap');
    expect(steps[step - 1].leg?.k).toBe('go');
    Object.assign(bot, {
      steps,
      step,
      goal,
      plannedWhy: 'chase carrier',
      planned: 0,
      last: [me.state.x, me.state.y, me.state.z],
    });
    const i = bot.think({ me, others: [foe], flags: [carried, home], world });
    expect(i.keys & KEY.SPRINT).toBe(KEY.SPRINT);
  });
});

describe('Bot: on the moon', () => {
  const world = build(MOON);
  const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

  /** A red bot of this id flown from a point with the real physics: the lowest it went and where it ended. */
  const flight = (id: number, [x, y, z]: [number, number, number], secs: number) => {
    const me = {
      id,
      team: 0,
      state: {
        ...spawn(id, world, 0, 0),
        x,
        y,
        z,
        ammo: 10,
        mag: 5,
        blade: true,
        rifle: 10,
        rail: 10,
      },
    };
    const bot = new Bot(id);
    let low = Infinity;
    for (let k = 0; k < secs * 60 && me.state.z > 110; k++) {
      const i = bot.think({ me, others: [], flags: [home, home], world });
      move(me.state, { ...i, seq: k & 0xffff }, world, 0);
      low = Math.min(low, me.state.y);
    }
    return { low, z: me.state.z };
  };

  it('crosses the rille by the east stones, jumping from stone to stone', () => {
    // Id 2 prefers the third route: the stones.
    const { low, z } = flight(2, [128.5, 0, 158], 30);
    expect(low).toBeGreaterThan(-1);
    expect(z).toBeLessThanOrEqual(110);
  });

  it('crosses the rille by the west long jump, if need be by the far lip and a climb', () => {
    const { low, z } = flight(1, [18, 0, 195], 30);
    // Hanging from the lip, the feet are 2 m under it.
    expect(low).toBeGreaterThan(-3);
    expect(z).toBeLessThanOrEqual(110);
  });

  it('spreads the bots over the bridge, the west jump and the east stones', () => {
    const nav = navOf(world);
    const [r, b] = MOON.teams;
    const [x, y, z] = r.spawns[0];
    const legs = [0, 1, 2].map(k =>
      path(nav, world, [x, y, z], b.base, k)
        .flatMap(st => (st.leg?.k === 'leap' ? [st.leg] : []))
        .map(l => l.to.join(',')),
    );
    // Each also jumps between the rift's islands (moon/rift.ts), on both sides: those set apart.
    const isles = new Set(
      hops().flatMap(({ from, to }) =>
        [from, to].flatMap(([x, z]) => [`${x},${140 + z}`, `${x},${140 - z}`]),
      ),
    );
    const rille = (l: string[]) => l.filter(t => !isles.has(t));
    expect(rille(legs[0])).toEqual([]);
    expect(rille(legs[1])).toEqual(['18,125']);
    expect(rille(legs[2])).toHaveLength(4);
  });
});

describe('Bot: in a fight', () => {
  const ledge: Brush = { min: [-1, -5, -50], max: [50, 0, 50], top: TEX.TILE, side: TEX.BRICK };
  const def = (brushes: Brush[]): WorldDef => ({
    brushes,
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

  /** The keys of a red bot with the gun, facing a blue player 20 m ahead, over a second. */
  const keys = (world: World, flags: FlagState[] = [home, home]) => {
    const bot = new Bot(0);
    const me = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 10, mag: 5 } };
    const foe = { id: 1, team: 1, state: spawn(1, world, 0, 1) };
    return Array.from({ length: 60 }, () => bot.think({ me, others: [foe], flags, world }).keys);
  };

  it('steps aside while it shoots, never toward a drop', () => {
    // The slab ends 1 m to its left (west, at x = -1): the void.
    const ks = keys(build(def([ledge])));
    expect(ks.some(k => k & KEY.FIRE)).toBe(true);
    expect(ks.some(k => k & KEY.RIGHT)).toBe(true);
    expect(ks.some(k => k & KEY.LEFT)).toBe(false);
  });

  it('carries the flag home at a sprint, not stopping to shoot', () => {
    const world = build(def([{ ...ledge, min: [-50, -5, -50] }]));
    const theirs: FlagState = { ...home, state: FLAG.CARRIED, by: 0 };
    const ks = keys(world, [home, theirs]);
    expect(ks.some(k => k & KEY.FIRE)).toBe(false);
    expect(ks.every(k => k & KEY.SPRINT)).toBe(true);
  });

  it('never walks into the void its goal lies over, for ten seconds', () => {
    // A slab ending 1 m ahead (north), its goal past it over the void.
    const world = build(
      def([{ min: [-50, -5, 9], max: [50, 0, 50], top: TEX.TILE, side: TEX.BRICK }]),
    );
    const bot = new Bot(0);
    const me = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 10, mag: 5 } };
    let low = Infinity;
    for (let k = 0; k < 600; k++) {
      const i = bot.think({ me, others: [], flags: [home, home], world });
      move(me.state, { ...i, seq: k }, world, 0);
      low = Math.min(low, me.state.y);
    }
    expect(low).toBeGreaterThan(-0.01);
  });
});
