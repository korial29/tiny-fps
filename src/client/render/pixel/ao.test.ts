import { describe, expect, it } from 'vitest';
import { AO_NEAR, AO_SAMPLES } from './data';
import { EDGES_FRAG } from './edges';

describe('the soft ambient occlusion in the lines pass', () => {
  it('loops over a constant number of taps', () => {
    expect(AO_SAMPLES).toBe(12);
    expect(EDGES_FRAG).toContain(`for(int i=0;i<${AO_SAMPLES};i++)`);
  });
  it('places them apart on a spiral, in no line, and shades evenly (the user, 2026-12-29)', () => {
    const list = /vec2 AK\[12\]=vec2\[12\]\((.*)\);/.exec(EDGES_FRAG)![1];
    const taps = [...list.matchAll(/vec2\(([-\d.]+),([-\d.]+)\)/g)].map(m => [+m[1], +m[2]]);
    expect(taps).toHaveLength(AO_SAMPLES);
    const ways = taps.map(([x, y]) => Math.atan2(y, x)).sort((a, b) => a - b);
    ways.slice(1).forEach((a, i) => expect(a - ways[i]).toBeGreaterThan(0.2));
    for (const [x, y] of taps) {
      expect(Math.hypot(x, y)).toBeGreaterThan(0.4);
      expect(Math.hypot(x, y)).toBeLessThan(1);
    }
    expect(EDGES_FRAG).not.toContain('ao=floor(');
  });
  it('leaves the own weapon and hands (nearer than 1 m) out', () => {
    expect(AO_NEAR).toBe(1);
    expect(EDGES_FRAG).toContain('d>1.');
    expect(EDGES_FRAG).toContain('b.z<1.');
  });
});
