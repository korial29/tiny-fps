// The animals' places and ways: clear of every solid all along, as many as the Details level says, and afraid of
// the own player and of noises alone.
import { describe, expect, it } from 'vitest';
import { BEACH } from '../../shared/beach';
import { ground } from '../../shared/relief';
import { build } from '../../shared/world';
import { DETAILS, DETAIL_OF } from '../details/data';
import { MODE } from './life/gulls';
import { createLife } from './life';
import { CRAB, LANDFALL } from './data';
import { free } from './solid';
import type { FaunaBudget } from './types';

const world = build(BEACH);
const HIGH = DETAIL_OF.high.fauna!;
const alive = (b: FaunaBudget = HIGH) => createLife(world, LANDFALL, b);
type Life = ReturnType<typeof alive>;
/** Runs `s` seconds in frames of uneven length, `each` after every one. */
const run = (l: Life, s: number, each?: () => void) => {
  for (let t = 0, i = 0; t < s; i++) {
    const dt = 1 / 60 + 0.008 * Math.sin(i * 1.7);
    l.step(dt);
    each?.();
    t += dt;
  }
};
const fingers = (l: Life) =>
  [...l.gulls, ...l.crabs, ...l.butterflies].map(a => [a.x, a.y, a.z, a.yaw]);

describe("Landfall's animals (2026-12-30)", () => {
  it('are none at Low, fewer at Medium, some sixty at most in High', () => {
    const [low, some, all] = DETAILS.map(d => DETAIL_OF[d].fauna);
    expect(low).toBeUndefined();
    for (const k of ['flying', 'standing', 'crabs', 'butterflies'] as const) {
      expect(some![k]).toBeLessThan(all![k]);
    }
    for (const b of [some!, all!]) {
      const l = alive(b);
      expect(l.gulls.length).toBe(b.flying + b.standing);
      expect(l.gulls.filter(g => g.mode === MODE.STAND).length).toBe(b.standing);
      expect(l.crabs.length).toBe(b.crabs);
      expect(l.butterflies.length).toBe(b.butterflies);
      expect(l.gulls.length + l.crabs.length + l.butterflies.length).toBeLessThanOrEqual(60);
    }
  });

  it('never go into a solid, the ground or one place at once, over four minutes, scared now and then', () => {
    const l = alive();
    let hits = 0;
    let [jump, was] = [0, fingers(l)];
    let t = 0;
    run(l, 240, () => {
      t += 1 / 60;
      // The own player goes along the shore and back.
      l.fauna.near(33, 0.5, 125 + 110 * Math.sin(t * 0.05));
      for (const g of l.gulls) {
        const low = g.mode === MODE.FLY ? 3 : 0.1;
        hits +=
          +!free(world, g.x, g.y, g.z, 0.12) + +(g.y < Math.max(ground(world, g.x, g.z), 0) + low);
      }
      for (const c of l.crabs) {
        hits += +!free(world, c.x, c.y + 0.22, c.z, CRAB.room - 0.01);
      }
      for (const b of l.butterflies) {
        hits += +!free(world, b.x, b.y, b.z, 0.1) + +(b.y < ground(world, b.x, b.z) + 0.2);
      }
      const now = fingers(l);
      now.forEach(
        (p, i) =>
          (jump = Math.max(jump, Math.hypot(p[0] - was[i][0], p[1] - was[i][1], p[2] - was[i][2]))),
      );
      was = now;
    });
    expect(hits).toBe(0);
    // No pop: 16 m/s at the very most, in a frame of 1/40 s.
    expect(jump).toBeLessThan(0.4);
  });

  it('glide low within 35 m of who stands on the beach, most of the time, on either side', () => {
    const l = alive();
    const stands = [
      [40, 215],
      [38, 185],
      [38, 65],
      [40, 35],
    ];
    const seen = [0, 0, 0, 0];
    let [frames, low] = [0, 0];
    run(l, 300, () => {
      frames++;
      const air = l.gulls.filter(g => g.mode === MODE.FLY);
      low += +(air.filter(g => g.flock < 2 && g.y > 5 && g.y < 16).length > 5);
      stands.forEach(([x, z], i) => {
        const d = Math.min(...air.map(g => Math.hypot(g.x - x, g.y - 2, g.z - z)));
        seen[i] += +(d < 35);
      });
    });
    expect(low / frames).toBeGreaterThan(0.6);
    for (const n of seen) {
      expect(n / frames).toBeGreaterThan(0.6);
    }
  });

  it('take off when the own player comes, fly round, and stand somewhere again', () => {
    const l = alive();
    const g = l.gulls.find(q => q.mode === MODE.STAND)!;
    const [x, y, z] = [g.x, g.y, g.z];
    l.fauna.near(x + 4, y, z);
    run(l, 2);
    expect(g.mode).not.toBe(MODE.STAND);
    l.fauna.nobody();
    run(l, 6);
    expect(Math.hypot(g.x - x, g.z - z)).toBeGreaterThan(10);
    run(l, 240);
    expect(l.gulls.filter(q => q.mode === MODE.STAND).length).toBeGreaterThan(HIGH.standing / 2);
  });

  it('crabs run from him; a noise far off moves none, one near does', () => {
    const l = alive();
    run(l, 3);
    const c = l.crabs[0];
    const [x, z] = [c.x, c.z];
    l.fauna.near(x + 1.5, c.y, z);
    run(l, 2);
    expect(Math.hypot(c.x - x - 1.5, c.z - z)).toBeGreaterThan(2.2);
    const m = alive();
    const up = () => m.gulls.filter(g => g.mode === MODE.STAND && g.alarm >= 0).length;
    m.fauna.stir(33, 1, 60, 1);
    expect(up()).toBe(0);
    const [p] = m.gulls;
    m.fauna.stir(p.x + 5, p.y, p.z, 10);
    expect(up()).toBeGreaterThan(0);
  });

  it('are told of no runner but the own player', () => {
    // near(), nobody() and stir(): no list of players has a way in.
    expect(Object.keys(alive().fauna).sort()).toEqual(['at', 'near', 'nobody', 'stir']);
  });
});
