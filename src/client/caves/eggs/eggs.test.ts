// The wall of eggs as it is drawn (index.ts): a look by the health lost, an answer to a blow, a burst seen, its light gone with it.
import { expect, it } from 'vitest';
import { CAVES } from '../../../shared/caves/level';
import type { WeakState } from '../../../shared/weak/state';
import { build } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import type { WeakScene } from '../../render/scene';
import type { Pieces } from '../../render/store';
import { Verts } from '../../verts';
import { createEggs, lookOf } from './index';

const EYE: Vec3 = [-10, 18.6, 3.8];
const world = build(CAVES);
const scene = (blows = 0, open = false): WeakScene => ({
  spots: CAVES.caves!.wall!.eggs.map((weak): WeakState => ({ weak, blows, open })),
  told: [],
});
const make = () => {
  const eggs = createEggs(world, () => 0);
  return (s: WeakScene, now: number) => {
    const pieces: Pieces = [];
    const v = new Verts();
    eggs.pieces(pieces, s, EYE, now);
    eggs.glow(v, now);
    const lights = eggs.lit(() => [])(EYE);
    const drawn = v.a.subarray(0, v.length);
    expect(drawn.every(Number.isFinite)).toBe(true);
    expect(pieces.every(p => 'm' in p && p.t.every(Number.isFinite) && Number.isFinite(p.k))).toBe(
      true,
    );
    return {
      firsts: pieces.map(p => ('m' in p ? p.m.first : -1)),
      size: pieces.map(p => ('m' in p ? p.k : 1)),
      n: v.length,
      lights: lights.map(l => [...l.color]),
    };
  };
};

it('shows how much of its health each has lost', () => {
  expect([0, 1, 2, 4, 5, 6].map(lookOf)).toEqual([0, 0, 1, 1, 2, 2]);
  const frame = make();
  const [whole, split, torn] = [0, 2, 5].map(n => frame(scene(n), n).firsts);
  expect(whole[0]).not.toBe(split[0]);
  expect(split[0]).not.toBe(torn[0]);
});

it('answers a blow at once: swollen, brighter, drops thrown', () => {
  const frame = make();
  const calm = frame(scene(), 10);
  const s = scene();
  s.told.push({ t: 'weak', k: 0, kind: 'egg', at: [0, 0, 0] });
  const hit = frame(s, 10.01);
  expect(s.told).toEqual([]);
  expect(hit.size[0]).toBeGreaterThan(calm.size[0] + 0.03);
  expect(frame(scene(), 10.06).n).toBeGreaterThan(calm.n);
  expect(hit.lights[0][1]).toBeGreaterThan(calm.lights[0][1]);
});

it('bursts as it breaks and not on one who comes later; the light goes with the last', () => {
  const [seen, late] = [make(), make()];
  seen(scene(6), 10);
  expect(seen(scene(7, true), 10.02).n).toBeGreaterThan(0);
  const after = late(scene(7, true), 10.02);
  expect([after.n, after.lights]).toEqual([0, []]);
  expect(seen(scene(7, true), 14).lights).toEqual([]);
});
