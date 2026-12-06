import { describe, expect, it } from 'vitest';
import { Bot } from './index';
import { KITS, ROLE } from '../kit';
import { MAPS } from '../maps';
import { navOf } from '../nav';
import type { Edge, Step } from '../nav';
import { move, spawn } from '../physics';
import { MODE } from '../types';
import { build } from '../world';

const XENO = KITS[ROLE.XENO];

/**
 * A xenomorph bot put at the foot of a climb with that climb its way, piloted (movement.ts) with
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

describe('Bot: a xenomorph up a wall (movement.ts)', () => {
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
});
