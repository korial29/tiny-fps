// The blast before the guards' part of `threat` (docs/CAVES.md "The rockfall"): its shot in the open, and that part unchanged after it.
import { describe, expect, it, vi } from 'vitest';
import { CAVES } from '../../../shared/caves/level';
import type { PlayerState } from '../../../shared/types';
import { build, ray } from '../../../shared/world';
import type { Tracer } from '../../beams/types';
import type { Vec3 } from '../../mesh';
import { CHARGES } from '../rockfall/data';
import { createBlast } from './blast';
import { LEAD, ROCK } from './blast.data';
import { UP } from './host';
import { createThreat } from './threat';

const world = build(CAVES);
const off = (view: { at: Vec3; yaw: number }, x: number, z: number) => {
  const a = Math.atan2(view.at[0] - x, view.at[2] - z) - view.yaw;
  return Math.atan2(Math.sin(a), Math.cos(a));
};

describe('the blast behind him', () => {
  it.each([49, 53.5, 58])('is seen past him, who turns to it, from z %s', z => {
    const me = { ...UP, id: 1, x: 69.7, y: 35, z, yaw: 1 } as PlayerState;
    const act = createBlast(world);
    const guards = createThreat(world);
    for (let t = 0; t < LEAD; t += 0.05) {
      const view = act.view!(t, me);
      expect(Math.abs(off(view, me.x, me.z))).toBeLessThan(0.55);
      expect(Math.abs(off(view, ROCK.x, 53))).toBeLessThan(0.4);
      // In the open, nothing before the rock.
      const to = [64.8, 38, 53].map((v, i) => v - view.at[i]) as Vec3;
      const far = Math.hypot(...to);
      expect(ray(world, view.at, to.map(v => v / far) as Vec3, far)).toBeGreaterThan(far - 0.6);
    }
    const his = act.self!(LEAD - 0.1, me)!;
    expect(Math.abs(off({ at: [me.x, 35, z], yaw: his.yaw }, ROCK.x, 53.4))).toBeLessThan(0.05);
    for (const t of [0, 2, 5, 8.5]) {
      expect(act.view!(LEAD + t, me)).toEqual(guards.view!(LEAD + t - LEAD, me));
      expect(act.self!(LEAD + t, me)).toEqual(guards.self!(LEAD + t - LEAD, me));
    }
  });

  it('sets each charge off once, and none for who joins it late', () => {
    const play = (from: number) => {
      const rockets = { explode: vi.fn(), time: () => 0, puffs: { add: vi.fn() } };
      const act = createBlast(world);
      const show = { v: [], pieces: [], eye: [76, 36, 53], dt: 1 / 60, others: [] };
      for (let t = from; t < LEAD + 1; t += 1 / 60) {
        act.draw({ ...show, t, tracer: { rockets } as unknown as Tracer } as never);
      }
      return [rockets.explode.mock.calls.length, rockets.puffs.add.mock.calls.length];
    };
    expect(play(0)[0]).toBe(CHARGES.length);
    // Far under the smoke's store (rocket/constants.ts MOST).
    expect(play(0)[1]).toBeLessThan(200);
    expect(play(LEAD)[0]).toBe(0);
  });
});
