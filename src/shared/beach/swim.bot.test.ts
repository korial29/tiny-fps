// Landfall's bots in the water (the user, 2026-12-06): the xenomorph swims out to the islets and
// climbs to their power-ups, and in survival swims out to a man in the lagoon to kill him.
import { describe, expect, it } from 'vitest';
import { BEACH, walked } from '../beach';
import { Bot } from '../bot';
import { PACK_R } from '../constants/guns';
import { SWIM_DEPTH, TICK_HZ } from '../constants/core';
import { KITS, ROLE } from '../kit';
import { navOf } from '../nav';
import { STILL, move, spawn } from '../physics';
import { Room } from '../room';
import { HUMANS, WAVE_BREAK, XENOS } from '../survival';
import { FLAG, MODE } from '../types';
import type { Conn, FlagState } from '../types';
import { build } from '../world';
import type { Edge, Step, Vec3 } from '../nav';

const world = build(BEACH);
const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
const FURY = BEACH.furies![0] as Vec3;
const LEVEL = BEACH.water! - SWIM_DEPTH;

describe('LANDFALL, the xenomorph’s way through the water', () => {
  it('has deep water on its map, and ways out of it onto the islets and up the spires', () => {
    const nav = navOf(world, true);
    const wet = nav.polys.filter(p => p.wet);
    expect(wet.length).toBeGreaterThan(100);
    expect(wet.every(p => p.y === Math.fround(LEVEL) || p.y === LEVEL)).toBe(true);
    // Onto both spires: a climb out of the water onto each top.
    const outs = nav.out.flatMap((es, i) =>
      nav.polys[i].wet ? es.filter(e => e.legs?.[0].k === 'climb') : [],
    );
    for (const [x, , z] of [FURY, BEACH.plates![0]]) {
      expect(outs.some(e => Math.hypot(e.end![0] - x, e.end![2] - z) < 3 && e.end![1] > 5)).toBe(
        true,
      );
    }
  });

  for (const [who, climbs] of [
    ['a man', false],
    ['the xenomorph', true],
  ] as const) {
    it(`gets out of the water by each way out of ${who}'s mesh, piloted with the real physics`, () => {
      const nav = navOf(world, climbs);
      const kit = KITS[climbs ? ROLE.XENO : ROLE.MARINE];
      const outs = nav.out.flatMap((es, i) =>
        nav.polys[i].wet ? es.filter(e => e.legs?.[0].k === 'climb') : [],
      );
      expect(outs.length).toBeGreaterThan(100);
      /** Whether the bot, afloat (dx, dz) off where the climb starts, ends on the top. */
      const out = (e: Edge, dx: number, dz: number): boolean => {
        const [x, y, z] = e.from!;
        const p = Object.assign(spawn(1, world, 0, 0, kit), STILL, {
          x: x + dx,
          y,
          z: z + dz,
          mode: MODE.SWIM,
          ground: false,
        });
        const bot = new Bot(1);
        const steps: Step[] = e.legs!.map(leg => ({
          to: [leg.to[0], leg.y, leg.to[1]],
          leg,
          edge: { ...e },
        }));
        Object.assign(bot, { world, steps, step: 0, climbs, steer: climbs });
        for (let k = 0; k < 8 * TICK_HZ && bot['step'] < steps.length; k++) {
          const m = bot['pilot'](p);
          move(p, { keys: m.keys, yaw: m.yaw, pitch: 0, seq: k & 0xffff }, world, 0, [], kit);
        }
        // On the top, or off its far side where a float is narrower than the climb's run on.
        return p.mode !== MODE.SWIM && Math.abs(p.y - e.end![1]) < 0.3 && !steps[0].edge!.fails;
      };
      expect(outs.filter(e => !out(e, 0, 0)).map(e => [e.from, e.end])).toEqual([]);
      // Come at from a metre off, across: a few meet the stepped wall at another strip, fail and
      // are made dearer (scale()), and the bot plans anew.
      expect(outs.filter(e => !out(e, 0.7, 0.7)).length / outs.length).toBeLessThan(0.02);
    });
  }

  it('swims from the shore to the double damage’s spire, climbs it and takes it', () => {
    const kit = KITS[ROLE.XENO];
    const state = spawn(3, world, 0, 0, kit);
    [state.x, state.y, state.z] = [22, walked(22, 135), 135].map(Math.fround);
    const me = { id: 3, team: 0, state };
    const bot = new Bot(3);
    const modes = new Set<number>();
    let k = 0;
    const there = () =>
      Math.hypot(state.x - FURY[0], state.z - FURY[2]) < PACK_R && Math.abs(state.y - FURY[1]) < 1;
    for (; k < 40 * TICK_HZ && !there(); k++) {
      const i = bot.think({ me, others: [], flags: [home, home], world, kit, boons: [FURY] });
      move(state, { ...i, seq: k & 0xffff }, world, 0, [], kit);
      modes.add(state.mode);
    }
    expect(there()).toBe(true);
    expect(modes.has(MODE.SWIM)).toBe(true);
    expect(modes.has(MODE.CLING)).toBe(true);
    expect(k / TICK_HZ).toBeLessThan(25);
  });
});

describe('LANDFALL survival, a man out in the lagoon', () => {
  it('is no longer safe there: the xenomorphs swim out to him and kill him', () => {
    const r = new Room({ mode: 'survival', bots: 0, botSkill: 2 }, BEACH);
    const c: Conn = { send: () => {} };
    r.connect(c);
    r.receive(c, JSON.stringify({ t: 'join', name: 'p0' }));
    const man = r.players().find(p => p.info.team === HUMANS)!.state;
    // Afloat 8 m past the last of the shallows, where the xenomorphs stayed on the sand before.
    Object.assign(man, { x: 8, y: LEVEL, z: 175, vx: 0, vy: 0, vz: 0, mode: MODE.SWIM });
    const full = man.hp;
    let [hurt, down] = [-1, -1];
    for (let k = 0; k < (WAVE_BREAK + 60) * TICK_HZ && down < 0; k++) {
      r.tick();
      const t = k / TICK_HZ - WAVE_BREAK;
      hurt = hurt < 0 && man.hp < full ? t : hurt;
      down = down < 0 && man.down ? t : down;
    }
    expect(r.players().some(p => p.info.team === XENOS)).toBe(true);
    // The first wave comes in away from him, on the sand: half a minute to swim out and strike.
    expect(hurt).toBeGreaterThan(0);
    expect(hurt).toBeLessThan(30);
    expect(down).toBeGreaterThan(0);
    expect(down).toBeLessThan(45);
  });
});
