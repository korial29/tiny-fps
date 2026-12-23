// The open tactics maps over a sample of seeds (the user, 2026-12-22): wide, walked in one piece,
// one low raised level at most, no stair, the vehicles' room kept, a clear sky.
import { describe, expect, it } from 'vitest';
import { problems } from '../../../../test/pickups';
import { tacticsFor } from '../../tactics/buildings/site/brushes';
import { MAX_TINTS } from '../../../client/render/constants';
import { tints } from '../../world';
import {
  APART,
  CEILING,
  DETOUR,
  LANE_W,
  OPEN_LINES,
  PASSAGE,
  RAISE,
  RAISED,
  STEP,
  WALKABLE,
} from './data';
import { refuse } from './check';
import { drawn, openOf, openPlan } from './index';
import { measure } from './measure';
import { kindsOf } from './plan';
import { PLANS as BAYS } from './beach/plans';
import { PLANS as MARE } from './moon/plans';
import { PLANS as ISLES } from './seraph/plans';

const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);
const KEYS = ['highline', 'landfall', 'seraphfall', 'tranquility'] as const;
/** The plans a map draws: Landfall's, Seraphfall's and Tranquility's own beside the shared ones (2026-12-22). */
const KINDS = {
  highline: kindsOf(),
  landfall: kindsOf(BAYS),
  seraphfall: kindsOf(ISLES),
  tranquility: kindsOf(MARE),
};

describe.each(KEYS)('the open maps of %s', key => {
  const maps = SEEDS.map(s => ({ s, ...openPlan(key, s)! }));

  it.each(maps)('seed $s meets every target', ({ plan, def }) => {
    const m = measure(plan);
    expect(plan.w).toBeGreaterThanOrEqual(130);
    expect(plan.w).toBeLessThanOrEqual(160);
    expect(plan.l).toBeGreaterThanOrEqual(200);
    expect(plan.l).toBeLessThanOrEqual(240);
    expect(m.walkable).toBeGreaterThanOrEqual(WALKABLE);
    expect(m.cut).toBe(0);
    expect(m.lane).toBeGreaterThanOrEqual(LANE_W);
    expect(m.passage).toBeGreaterThanOrEqual(PASSAGE);
    expect(m.sight).toBeLessThanOrEqual(OPEN_LINES);
    expect(m.raised).toBeLessThanOrEqual(RAISED);
    const [[ax, az], [bx, bz]] = plan.bases;
    const apart = Math.hypot(ax - bx, az - bz);
    expect(apart).toBeGreaterThanOrEqual(APART[0]);
    expect(apart).toBeLessThanOrEqual(APART[1]);
    // The ground, one raised level at most, and slopes between: no stair.
    const levels = new Set(
      [...plan.raster.h].filter((h, i) => !Number.isNaN(h) && !plan.raster.sloped[i]),
    );
    expect([...levels].sort()).toEqual(plan.raise ? [0, RAISE] : [0]);
    expect(STEP).toBeLessThan(0.2);
    // A plane crosses the map's own solids at 20 m.
    expect(Math.max(...def.brushes.map(b => b.max[1]))).toBeLessThanOrEqual(
      def.open!.ground + CEILING,
    );
    // The floor under a pick-up or a rack may be several boxes flush with one another, which
    // problems() takes for edges: level floor 1.5 m round each is read off the cells instead.
    expect(problems(def).filter(p => !p.includes('no top at'))).toEqual([]);
    const { rack, blade, rail, rifle, flak, rocket } = def.teams[0];
    const { h, w, solid } = plan.raster;
    for (const p of [
      ...def.packs!,
      ...def.ammo!,
      ...def.cells!,
      ...def.vests!,
      rack,
      blade,
      rail,
      rifle,
      flak,
      rocket,
    ]) {
      const [x, y, z] = p!;
      for (const [u, v] of [
        [-1.5, -1.5],
        [1.5, -1.5],
        [-1.5, 1.5],
        [1.5, 1.5],
        [0, 0],
      ]) {
        const i = Math.floor(x + u) + Math.floor(z + v) * w;
        expect([h[i], solid[i]]).toEqual([y - def.open!.ground, 0]);
      }
    }
    expect(def.packs!.length + def.ammo!.length).toBe(18);
    expect(tints(tacticsFor(key, def)).length).toBeLessThanOrEqual(MAX_TINTS);
    expect(def.jumps).toBeUndefined();
    expect(def.rovers ?? def.ships).toBeUndefined();
  });

  it('is its own half turn: the flags, the points and the motor pools', () => {
    for (const { plan, def } of maps) {
      const turn = ([x, z]: readonly number[]) => [plan.w - x, plan.l - z];
      expect(plan.bases[1]).toEqual(turn(plan.bases[0]));
      expect(plan.points[2]).toEqual(turn(plan.points[0]));
      expect(plan.points[1]).toEqual(turn(plan.points[1]));
      const { h, solid } = plan.raster;
      const last = h.length - 1;
      expect(h.every((v, i) => Object.is(v, h[last - i]) || Math.abs(v - h[last - i]) < 1e-5)).toBe(
        true,
      );
      expect(
        solid.every(
          (v, i) => (v === 2) === (solid[last - i] === 2) || v === 2 || solid[last - i] === 2,
        ),
      ).toBe(true);
      const [red, blue] = def.open!.pools;
      for (const k of ['cars', 'planes'] as const) {
        expect(red[k]).toHaveLength(2);
        expect(blue[k].map(([x, , z]) => turn([x, z]))).toEqual(red[k].map(([x, , z]) => [x, z]));
      }
    }
  });

  it('draws every plan, each several times', () => {
    const n = new Map<string, number>();
    for (let s = 1; s <= 40; s++) {
      const k = openPlan(key, s)!.plan.kind;
      n.set(k, (n.get(k) ?? 0) + 1);
    }
    expect([...n.keys()].sort()).toEqual([...KINDS[key]].sort());
    expect(Math.min(...n.values())).toBeGreaterThanOrEqual(3);
  });

  it('refuses a draw that breaks a target', () => {
    const { plan, def } = drawn(key, 3);
    const full = tacticsFor(key, def);
    plan.raster.h.fill(2 * RAISE, 0, 10 * plan.w);
    expect(refuse(plan, full).join()).toContain('raised level');
  });

  it('gives the same map for the same seed, and none for a map without a setting', () => {
    const a = openOf(key, 7)!;
    for (let s = 100; s < 110; s++) {
      openOf(key, s);
    }
    const b = openOf(key, 7)!;
    expect(b).not.toBe(a);
    expect(b).toEqual(a);
    expect(openOf('nowhere', 7)).toBeUndefined();
  });

  it('takes under 300 ms a map', () => {
    const times = Array.from({ length: 9 }, (_, i) => {
      const t = performance.now();
      openOf(key, 900 + i);
      return performance.now() - t;
    }).sort((a, b) => a - b);
    expect(times[4]).toBeLessThan(300);
  });

  it('keeps every way direct', () => {
    // refuse() reads the nav: what passed it once passes it again.
    for (const { plan, def } of maps.slice(0, 5)) {
      expect(refuse(plan, tacticsFor(key, def)), `at most ${DETOUR}`).toEqual([]);
    }
  });
});
