// The drowned tunnel's water as it is drawn: the light's nets and the surface in the caves' shader alone, the weed each
// clump out of step with the next, the surface gone at the rock.
import { expect, it } from 'vitest';
import { LEVEL } from '../../../shared/caves/drowned.data';
import { spanAt } from '../../../shared/caves/layout';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { GRAIN } from '../../landfall/water';
import type { Spot } from '../dress/spot';
import { STREAM } from '../rock/data';
import { CAVES_SHADER } from '../rock/glsl';
import { SHEETS, SWAY, UNDER } from './data';
import { sunken } from './growth';
import { sheetsOf } from './sheets';
import { SWAY_GLSL } from './sway';

it('draws the caustics Landfall has, on the caves’ own noise', () => {
  const { noise, reflect } = CAVES_SHADER.glsl!;
  for (const drift of ['p*1.1+T*.14)),0.)', 'p*1.7-T*.17)),0.)']) {
    expect(GRAIN).toContain(drift);
    expect(noise).toContain(drift);
  }
  expect(reflect).toContain('cvw(P)');
});

it('writes a vertex shader a driver takes, with no loop', () => {
  expect(SWAY_GLSL).not.toMatch(/--|undefined|NaN|for\(/);
  expect(SWAY_GLSL.split('(').length).toBe(SWAY_GLSL.split(')').length);
});

it('sways each clump of weed at its own phase, rooted at its foot', () => {
  const clumps = new Set<number>();
  for (let i = 0; i < 40; i++) {
    const out: number[] = [];
    // Its own numbers, of which the first picks weed.
    const r = (k: number) => (k ? Math.abs(Math.sin(12.9 * k + 78.2 * i)) : 0.97);
    const p: Vec3 = [24 + 0.37 * i, -5, -46];
    sunken({ out, big: [], p, n: [0, 1, 0], l: 1, r, slot: () => 0 } as Spot, 0);
    const own = new Set<number>();
    for (let o = 0; o < out.length; o += STRIDE) {
      if (out[o + 8] === SWAY.layer) {
        const [far, clump] = [out[o + 3], out[o + 4]];
        own.add(clump);
        expect(far).toBeGreaterThanOrEqual(0);
        expect(far).toBeLessThan(0.4);
        if (out[o + 1] === p[1]) {
          expect(far).toBe(0);
        }
      }
    }
    expect(own.size).toBeLessThanOrEqual(1);
    own.forEach(c => clumps.add(c));
  }
  expect(clumps.size).toBeGreaterThan(5);
});

it('lays the still water at its level, whole in its middle and gone at the rock', () => {
  const v = sheetsOf(() => 1);
  expect(v.length % (STRIDE * 3)).toBe(0);
  let [whole, gone] = [0, 0];
  for (let o = 0; o < v.length; o += STRIDE) {
    const [x, y, z, , off, , depth, still, layer] = v.slice(o, o + STRIDE);
    expect([y, depth, still, layer]).toEqual([LEVEL, SHEETS.depth, UNDER.still, STREAM]);
    if (!spanAt(x, y, z)) {
      expect(off).toBe(0);
      gone++;
    }
    whole += off === 1 ? 1 : 0;
  }
  expect(whole).toBeGreaterThan(100);
  expect(gone).toBeGreaterThan(20);
});
