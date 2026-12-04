// What a bot walks through without a jump: a stair, and an opening too low to stand in.
import { describe, expect, it } from 'vitest';
import { KITS } from '../kit';
import { move, spawn } from '../physics';
import { MID, SERAPH, ZED } from '../seraph';
import { EV, FLAG, MODE } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build } from '../world';
import type { Brush, World, WorldDef } from '../world';
import { Bot } from '.';

const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

/** Runs an armed bot from `from` until `done`: to the other flag, or home with it when `carries`. Its events and modes while `on` holds. */
const run = (
  world: World,
  id: number,
  team: number,
  from: number[],
  carries: boolean,
  on: (p: PlayerState) => boolean,
  done: (p: PlayerState) => boolean,
) => {
  const state: PlayerState = {
    ...spawn(id, world, 0, team),
    ammo: 10,
    mag: 5,
    blade: true,
    rifle: 10,
    rail: 10,
  };
  [state.x, state.y, state.z] = from;
  const flags = [home, home];
  if (carries) {
    flags[1 - team] = { state: FLAG.CARRIED, by: id, x: from[0], y: from[1], z: from[2], left: 0 };
  }
  const bot = new Bot(id);
  const modes = new Set<number>();
  let [ev, k] = [0, 0];
  for (; k < 1200 && !done(state); k++) {
    const me = { id, team, state };
    const i = bot.think({ me, others: [], flags, world, kit: KITS[0] });
    move(state, { ...i, seq: k & 0xffff }, world, team);
    ev |= on(state) || state.ev & EV.RESPAWN ? state.ev : 0;
    if (on(state)) {
      modes.add(state.mode);
    }
  }
  return { ok: done(state), ev, modes, at: [state.x, state.y, state.z] };
};

describe('a bot on a stair', () => {
  const world = build(SERAPH);
  const side = (team: number, z: number) => (team ? ZED - z : z);
  const on = (p: PlayerState) => {
    const z = p.z < MID ? ZED - p.z : p.z;
    return z > 146.5 && z < 175.5 && p.x > 25 && p.x < 31;
  };

  it('runs up and down the Chains’, on both wings, its feet on the steps', () => {
    for (const team of [0, 1]) {
      // Up with the other flag, its own side's stair; down toward the other flag, by its own route.
      const up = run(world, 2, team, [28, -6, side(team, 141)], true, on, p => p.y === 16);
      expect([up.ok, up.ev & (EV.JUMP | EV.RESPAWN)], `${team}: ${up.at}`).toEqual([true, 0]);
      expect([...up.modes]).toEqual([MODE.GROUND]);
      const top = [28, 16, side(team, 180)];
      const down = run(world, 2, team, top, false, on, p => p.y === -6);
      expect([down.ok, down.ev & (EV.JUMP | EV.RESPAWN)], `${team}: ${down.at}`).toEqual([true, 0]);
      expect([...down.modes]).toEqual([MODE.GROUND]);
    }
  });
});

describe('a bot before an opening it has to duck for', () => {
  const box = (min: Brush['min'], max: Brush['max']): Brush => ({ min, max, top: 3, side: 3 });
  /** A hall cut across by a wall 4 m thick, 1.2 m off the floor; with `door`, a way to stand round its end. */
  const hall = (door: boolean): World => {
    const def: WorldDef = {
      ...SERAPH,
      scenery: undefined,
      floor: -20,
      fires: [],
      brushes: [box([0, -1, 0], [20, 0, 60]), box([0, 1.2, 28], [door ? 17 : 20, 8, 32])],
      teams: SERAPH.teams.map((t, i) => ({
        ...t,
        base: [15, 0, i ? 5 : 55],
        spawns: t.spawns.map((_, n) => [4 + n, 0, i ? 8 : 52, 0]),
      })) as WorldDef['teams'],
    };
    return build(def);
  };
  const under = (p: PlayerState) => p.z > 28.5 && p.z < 31.5;

  it('goes through it, both ways', () => {
    const world = hall(false);
    for (const team of [0, 1]) {
      const far = (p: PlayerState) => (team ? p.z > 50 : p.z < 10);
      const r = run(world, 1, team, [10, 0, team ? 8 : 52], false, under, far);
      expect(r.ok, `${team}: ${r.at}`).toBe(true);
      expect([...r.modes].every(m => m === MODE.SLIDE || m === MODE.CROUCH)).toBe(true);
    }
  });

  it('walks round it where that is as quick', () => {
    const world = hall(true);
    const r = run(world, 1, 0, [18, 0, 52], false, under, p => p.z < 10);
    expect(r.ok, `${r.at}`).toBe(true);
    expect([...r.modes]).toEqual([MODE.GROUND]);
  });
});
