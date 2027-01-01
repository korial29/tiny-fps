import { describe, expect, it } from 'vitest';
import { Bot } from './index';
import { KITS, ROLE } from '../kit';
import { MAPS } from '../maps';
import { navOf } from '../nav';
import type { Edge, Step } from '../nav';
import { move, spawn } from '../physics';
import { REVOLT_ARENA } from '../revolt/arena';
import { MODE } from '../types';
import { build } from '../world';

const XENO = KITS[ROLE.XENO];

/**
 * A xeno bot put at the foot of a climb with that climb its way, piloted (movement.ts) with
 * the real physics: whether it stands on the top within `secs`, and whether it went by the wall.
 */
const scale = (key: string, e: Edge, secs = 20) => {
  const w = build(MAPS[key]);
  const [x, y, z] = e.from!;
  const p = { ...spawn(1, w, 0, 0), x, y, z };
  const bot = new Bot(1);
  const steps: Step[] = e.legs!.map(leg => ({ to: [leg.to[0], leg.y, leg.to[1]], leg, edge: e }));
  Object.assign(bot, { world: w, steps, step: 0, climbs: true, steer: true });
  let clung = false;
  for (let k = 0; k < secs * 60; k++) {
    const m = bot['pilot'](p);
    move(p, { keys: m.keys, yaw: m.yaw, pitch: 0, seq: k & 0xffff }, w, 0, [], XENO);
    clung ||= p.mode === MODE.CLING;
    if (bot['step'] >= steps.length) {
      break;
    }
  }
  return { up: p.ground && Math.abs(p.y - e.end![1]) < 0.3, clung, fails: e.fails ?? 0 };
};

describe('Bot: a xeno up a wall (movement.ts)', () => {
  for (const key of Object.keys(MAPS)) {
    it(`climbs each wall of its mesh on ${key}`, () => {
      // Not out of the water: Landfall's ways out of it are beach/swim.bot.test.ts's.
      const nav = navOf(build(MAPS[key]), true);
      const climbs = nav.out.flatMap((es, i) =>
        nav.polys[i].wet ? [] : es.filter(e => e.legs?.[0].k === 'climb'),
      );
      const failed = climbs.filter(e => {
        const r = scale(key, e);
        return !r.up || !r.clung || r.fails;
      });
      expect(failed.map(e => [e.from, e.end])).toEqual([]);
    });
  }

  it('lets go of a wall it climbs no higher on, the climb dearer, once down', () => {
    // The market's front in the insurgent city (2027-01-01): having overrun the foot, a bot hung under the roof.
    const w = build(REVOLT_ARENA);
    const e = navOf(w, true)
      .out.flat()
      .find(
        l => l.legs?.[0].k === 'climb' && Math.hypot(l.end![0] - 4.5, l.end![2] + 25.75) < 0.5,
      )!;
    const p = { ...spawn(1, w, 0, 0), x: 4.1, y: 0, z: -26.2 };
    const bot = new Bot(1);
    const steps: Step[] = e.legs!.map(leg => ({ to: e.end!, leg, edge: e }));
    Object.assign(bot, { world: w, steps, step: 0, climbs: true, steer: true });
    // Past the foot already, as a sprint leaves it.
    Object.assign(bot, { flight: { leg: e.legs![0], k: 0 } });
    let clung = false;
    for (let k = 0; k < 300 && !e.fails; k++) {
      const m = bot['pilot'](p);
      move(p, { keys: m.keys, yaw: m.yaw, pitch: 0, seq: k }, w, 0, [], XENO);
      clung ||= p.mode === MODE.CLING;
    }
    expect([clung, e.fails]).toEqual([true, 1]);
  });
});
