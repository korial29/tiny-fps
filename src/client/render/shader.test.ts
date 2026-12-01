import { describe, expect, it } from 'vitest';
import { INST_VERT } from '../instances/glsl';
import { VERT } from './shader';

describe('the vertex shader modes', () => {
  it('gives each Sm mode one branch, so the xenomorph tail does not take the instanced copies', () => {
    const modes = [...VERT.matchAll(/if\(Sm==(\d+)\)/g)].map((m) => m[1]);
    expect(modes.length).toBeGreaterThan(0);
    expect(new Set(modes).size).toBe(modes.length);
    expect(VERT).toContain(INST_VERT.split('\n')[1]);
    expect(INST_VERT).toContain('if(Sm==4)');
    expect(modes.filter((m) => m === '4')).toHaveLength(1);
  });
});
