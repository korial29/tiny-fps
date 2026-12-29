import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../shared/maps';
import highline from '../../highline/highline';
import { frag } from '../shader/frag';
import { band, bands } from './bands';
import { EDGES_FRAG, PIXEL_LINES, edgesFrag } from './edges';
import { LIGHT_STEPS } from './light';

const FINER = [LIGHT_STEPS.moderate, LIGHT_STEPS.soft];
const source = frag(highline());
const uniforms = (s: string) => [...s.matchAll(/uniform [^;]+;/g)].map(m => m[0]);

describe('the trial lights (options/light.ts)', () => {
  it('leaves today’s sources as they are', () => {
    const { cel, ao } = LIGHT_STEPS.today;
    expect(bands(source, MAPS.highline, cel)).toBe(bands(source, MAPS.highline));
    expect(edgesFrag(PIXEL_LINES, 1, false, false, ao)).toBe(EDGES_FRAG);
  });

  it('adds no uniform and no texture read to a scene program', () => {
    const today = bands(source, MAPS.highline);
    for (const { cel } of FINER) {
      const s = bands(source, MAPS.highline, cel);
      expect(uniforms(s)).toEqual(uniforms(today));
      expect(s.match(/texture\w*\(/g)?.length).toBe(today.match(/texture\w*\(/g)?.length);
    }
  });

  it('reads the occlusion’s taps in a loop of constant length', () => {
    for (const { ao } of FINER) {
      const n = ao.taps ?? 8;
      const s = edgesFrag(PIXEL_LINES, 1, false, false, ao);
      expect(s).toContain(`for(int i=0;i<${n};i++){ivec2 sq`);
      expect(/vec2 AK\[\d+\]=vec2\[\d+\]\((.*)\);/.exec(s)![1].match(/vec2\(/g)).toHaveLength(n);
    }
  });

  it('keeps the exposure of today’s bands, and the shadow band where no sun falls', () => {
    const share = (s: number, { cel }: (typeof FINER)[number]) => {
      const { gain, toe } = cel.fine!;
      const t = Math.min(s / toe, 1);
      const x = s * gain * t * t * (3 - 2 * t) * (cel.bands - 1) + cel.lift;
      return Math.min(Math.floor(x), cel.bands - 1) / (cel.bands - 1);
    };
    const mean = (f: (s: number) => number) =>
      Array.from({ length: 1000 }, (_, i) => f((i + 0.5) / 1000)).reduce((a, b) => a + b) / 1000;
    for (const l of FINER) {
      expect(share(0, l)).toBe(0);
      expect(share(1, l)).toBe(1);
      expect(Math.abs(mean(s => share(s, l)) - mean(band))).toBeLessThan(0.03);
    }
  });
});
