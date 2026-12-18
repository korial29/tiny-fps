import { describe, expect, it } from 'vitest';
import { AO_NEAR, AO_SAMPLES } from './data';
import { EDGES_FRAG } from './edges';

describe('the soft ambient occlusion in the lines pass', () => {
  it('loops over a constant number of taps', () => {
    expect(AO_SAMPLES).toBe(8);
    expect(EDGES_FRAG).toContain(`for(int i=0;i<${AO_SAMPLES};i++)`);
  });
  it('leaves the own weapon and hands (nearer than 1 m) out', () => {
    expect(AO_NEAR).toBe(1);
    expect(EDGES_FRAG).toContain('d>1.');
    expect(EDGES_FRAG).toContain('b.z<1.');
  });
});
