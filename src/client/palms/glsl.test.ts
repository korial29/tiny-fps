import { describe, expect, it } from 'vitest';
import { FERN_VEINS } from './glsl';

describe('FERN_VEINS', () => {
  it('is guarded by FADE and leaves palms out (Lb.x < 0)', () => {
    expect(FERN_VEINS).toContain('#ifdef FADE');
    expect(FERN_VEINS).toContain('Lb.x>=0.');
  });
  it('makes no texture or noise call', () => {
    for (const call of ['texture(', 'vn(', 'vn3(']) {
      expect(FERN_VEINS).not.toContain(call);
    }
  });
  it('fades out between 8 and 12 m', () => {
    expect(FERN_VEINS).toContain('smoothstep(8.,12.');
  });
});
