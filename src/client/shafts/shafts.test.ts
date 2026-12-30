// The light in the air: which maps show it and where, and loops the GPU can unroll.
import { describe, expect, it } from 'vitest';
import type { World } from '../../shared/world';
import { AIRS, STEPS } from './data';
import { BLUR, LAY, MARCH } from './glsl';
import { airOf } from './index';

const def = (d: object) => d as World['def'];

describe('light shafts (2026-12-30)', () => {
  it('are of the city, the beach and Seraphfall, not of the night fort', () => {
    expect(airOf(def({}))).toBe(AIRS.city);
    expect(airOf(def({ scenery: 'beach' }))).toBe(AIRS.beach);
    expect(airOf(def({ scenery: 'seraph' }))).toBe(AIRS.seraph);
    expect(airOf(def({ scenery: 'fort' }))).toBeUndefined();
  });

  it('stay off the airless regolith: inside the station, and none without one', () => {
    expect(airOf(def({ scenery: 'moon' }))).toBeUndefined();
    const box = airOf(def({ scenery: 'moon', station: { hull: [80, 560, 140], deck: 600 } }))?.box;
    expect(box?.[0][1]).toBeGreaterThan(500);
  });

  it('loops a constant number of times', () => {
    expect(MARCH).toContain(`i<${STEPS};`);
    for (const m of (MARCH + BLUR + LAY).matchAll(/for\(([^)]*)\)/g)) {
      expect(m[1]).toMatch(/^int i=0;i<\d+;i\+\+$/);
    }
  });
});
