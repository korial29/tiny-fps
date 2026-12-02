import { describe, expect, it } from 'vitest';
import { POST_FRAG } from './vert';

describe('POST_FRAG cost', () => {
  it('computes the speed lines only inside the if(L>0.) block', () => {
    const start = POST_FRAG.indexOf('if(L>0.){');
    expect(start).toBeGreaterThan(0);
    const end = POST_FRAG.indexOf('}', POST_FRAG.indexOf('*.22;', start));
    const block = POST_FRAG.slice(start, end);
    expect(block).toContain('atan(');
    expect(POST_FRAG.replace(block, '')).not.toContain('atan(');
  });
});
