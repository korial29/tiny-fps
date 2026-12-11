import { describe, expect, it } from 'vitest';
import { mapOf } from '../shared/maps';
import { build } from '../shared/world';
import { STRIDE } from './mesh';
import { BARE, decor, scenery } from './render';

describe('decor, the scenery loaded with its map', () => {
  it('brings Tranquility its ground and its Earth from its chunk', async () => {
    const d = await decor(mapOf('tranquility'));
    expect(d.land.length).toBeGreaterThan(0);
    expect(d.sky.length % STRIDE).toBe(0);
    expect(d.sky.length).toBeGreaterThan(0);
    expect(d.heavens).toHaveLength(3);
  });

  it('draws no orbital station over Tranquility in survival (the user, 2026-12-11)', async () => {
    const [ctf, survival] = await Promise.all([
      decor(mapOf('tranquility')),
      decor(mapOf('tranquility', 'survival')),
    ]);
    expect(survival.land.length).toBeGreaterThan(0);
    expect(survival.land.length).toBeLessThan(ctf.land.length);
  });

  it('brings Landfall its forest and its wreck, and no sky', async () => {
    const d = await decor(mapOf('landfall'));
    expect(d.land.length).toBeGreaterThan(0);
    expect(d.sky).toEqual([]);
  });

  it('brings Highline its look from its chunk: the city’s vertices, surfaces and shader code', async () => {
    const d = await decor(mapOf('highline'));
    expect(d.land).toEqual([]);
    expect(d.city?.glsl.pixel).toContain('textureGrad');
    expect(d.city?.upload).toBeTypeOf('function');
  });

  it('draws a city map with no look but its brushes, plain', async () => {
    const def = mapOf('highline');
    const world = build(def);
    expect(scenery(world, BARE).length).toBeLessThan(scenery(world, await decor(def)).length);
  });

  it('gives a map loaded before at once, the same scenery', async () => {
    const d = await decor(mapOf('landfall'));
    expect(decor(mapOf('landfall'))).toBe(d);
  });

  it('draws a map with its scenery after its brushes, the moon’s Earth last', async () => {
    const def = mapOf('tranquility');
    const d = await decor(def);
    const all = scenery(build(def), d);
    expect(all.length).toBe(scenery(build(def)).length + d.land.length + d.sky.length);
    expect(all.slice(-d.sky.length)).toEqual(d.sky);
  });
});
