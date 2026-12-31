// The landing's storm: its own map's alone, the swell flat at the waterline and under a barge's deck, a strike's light
// capped, its sea watertight.
import { describe, expect, it } from 'vitest';
import { mapOf } from '../../shared/maps';
import { FRAME } from '../../shared/beachhead/frame';
import { STRIDE } from '../mesh';
import { DETAIL_OF } from '../details/data';
import { BEACH_SHADER } from '../landfall/shader';
import { LIFT } from '../landfall/data';
import { BARE, fragOf } from '../render';
import { hasShafts } from '../render/air';
import { FLASH, SWELL, WAVES } from './data';
import { createLight, lit } from './light';
import { overView } from './pass';
import { past, sheet } from './sheet';
import { STORM_SHADER } from './downpour';
import { strikeOf } from './strikes';
import { swell } from './swell';

const LANDING = mapOf('landfall', 'assault');
const fragWith = (shader: typeof BEACH_SHADER) =>
  fragOf(
    LANDING,
    'LAND',
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    {
      ...BARE,
      shader,
    },
  );

describe('the landing’s storm (2026-12-31)', () => {
  it('is in its own shader, not in Landfall’s', () => {
    for (const name of ['sw(', 'rg(', 'zg(', 'uniform vec4 Lg']) {
      expect(fragWith(STORM_SHADER)).toContain(name);
      expect(fragWith(BEACH_SHADER)).not.toContain(name);
    }
  });

  it('has no light shafts', () => {
    expect(hasShafts(LANDING)).toBe(false);
    expect(hasShafts(mapOf('landfall', 'ctf'))).toBe(true);
  });

  it('rains by the Details level: none at Low, less at Medium', () => {
    expect(DETAIL_OF.low.rain).toBeUndefined();
    expect(DETAIL_OF.medium.rain!.drops).toBeLessThan(DETAIL_OF.high.rain!.drops);
  });
});

describe('its swell', () => {
  it('has weights that add to 1', () => {
    expect(WAVES.reduce((s, [, , w]) => s + w, 0)).toBeCloseTo(1);
  });

  it('leaves the waterline where it is, and stays under a deck in the lanes', () => {
    let [top, low] = [-9, 9];
    for (let t = 0; t < 60; t += 0.7) {
      for (let x = FRAME.sea; x <= 0; x += 5) {
        for (let z = 25; z <= 95; z += 7) {
          expect(swell(x, z, SWELL.shoal[0], t)).toBeCloseTo(0, 9);
          const h = swell(x, z, 20, t);
          [top, low] = [Math.max(top, h), Math.min(low, h)];
        }
      }
    }
    expect(top + LIFT).toBeLessThan(FRAME.deck - 0.05);
    expect(top).toBeGreaterThan(0.1);
    expect(low).toBeGreaterThan(-SWELL.lanes[0] - 0.01);
  });

  it('never bares the bed: the sheet stays over it', () => {
    for (let deep = SWELL.shoal[0]; deep < 6; deep += 0.05) {
      for (let t = 0; t < 12; t += 0.5) {
        expect(deep + swell(-40, 60, deep, t)).toBeGreaterThan(0.2);
        expect(deep + swell(-170, 60, deep, t)).toBeGreaterThan(0);
      }
    }
  });
});

describe('its sheet', () => {
  it('has lines ever further apart past the lattice, and only finite numbers', () => {
    const d = past();
    d.slice(2).forEach((v, i) => expect(v - d[i + 1]).toBeGreaterThan(d[i + 1] - d[i]));
    const v = sheet(LANDING);
    expect(v.length % (6 * STRIDE)).toBe(0);
    expect(v.every(Number.isFinite)).toBe(true);
  });
});

describe('its lightning', () => {
  it('lights the scene for a moment, never past the cap, and leaves a picture alone', () => {
    const sent = new Map<string, number[]>();
    const uni = ((_: string, name: string, v: Float32Array) => sent.set(name, [...v])) as never;
    const light = createLight(LANDING, uni);
    light.set(0, true, 0);
    const calm = sent.get('H')!;
    for (let id = 0; id < 300; id++) {
      const s = strikeOf(id);
      if (!s) {
        continue;
      }
      expect(lit(s, s.at - 0.01)).toBe(0);
      expect(lit(s, s.at + 4)).toBeLessThan(0.003);
      for (let t = 0; t < 1.5; t += 0.05) {
        light.set(s.at + t, false, 0);
        sent
          .get('H')!
          .forEach((v, i) => expect(v).toBeLessThanOrEqual(calm[i] * (1 + FLASH.ambient) + 1e-5));
      }
      light.set(s.at + 0.05, true, 0);
      expect(sent.get('H')).toEqual(calm);
    }
  });
});

describe('its map of the roofs', () => {
  it('sees the whole landing from above, the higher the nearer', () => {
    const m = overView();
    const at = (x: number, y: number, z: number) =>
      [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
    expect(at(83, 70, 60)[2]).toBeCloseTo(-1);
    expect(at(83, -12, 60)[2]).toBeCloseTo(1);
    for (const x of [-40, 180]) {
      expect(Math.abs(at(x, 0, 60)[0])).toBeLessThan(1);
    }
  });
});
