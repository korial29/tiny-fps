import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../shared/maps';
import { PIXEL_LIGHT, PIXEL_OUT, PIXEL_SKY, clearSky } from '../shader/pieces';
import { frag } from '../shader/frag';
import { FLAT_PIECES } from '../shader/flat';
import { flatFrag } from '../detail/flat';
import { LEAVES } from '../../palms/leaves';
import highline from '../../highline/highline';
import { BANDS, FOG_STEPS, SKY_STEPS } from './data';
import { band, bands, fogStep, hue, skyOf, skyStep } from './bands';
import { twin } from './gbuffer';

describe('the bands', () => {
  it('floors the sun into BANDS, lifted round the forms', () => {
    expect(band(0)).toBe(0);
    expect(band(1)).toBe(1);
    // The lift: a tenth of the sun is lit already, and most of a sphere reads in the top bands.
    expect(band(0.1)).toBeGreaterThan(0);
    expect(band(0.09)).toBe(0);
    const seen = new Set([0, 0.2, 0.4, 0.6, 0.8, 1].map(band));
    expect(seen.size).toBe(BANDS);
    for (let s = 0; s < 1; s += 0.01) {
      expect(band(s + 0.01)).toBeGreaterThanOrEqual(band(s));
    }
  });

  it('cools the shadow band and warms the top one, at a luminance of 1', () => {
    const lum = (c: number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    const [s, l] = [hue(0), hue(1)];
    expect(lum(s)).toBeCloseTo(1, 6);
    expect(lum(l)).toBeCloseTo(1, 6);
    expect(s[2]).toBeGreaterThan(s[0]);
    expect(l[0]).toBeGreaterThan(l[2]);
  });

  it('steps the haze and the sky', () => {
    expect(fogStep(0)).toBe(0);
    expect(fogStep(1)).toBe(1);
    expect(fogStep(0.4) * FOG_STEPS).toBe(Math.round(0.4 * FOG_STEPS));
    const n = 8;
    expect(skyStep(0, n)).toBe(0);
    expect(skyStep(1, n)).toBe(1);
    expect(skyStep(-0.5, n)).toBe(-skyStep(0.5, n));
    const steps = new Set<number>();
    for (let h = 0; h <= 1; h += 0.001) {
      steps.add(skyStep(h, n));
    }
    expect(steps.size).toBe(n);
  });

  it('has a sky count for every map, none on Seraphfall', () => {
    for (const def of Object.values(MAPS)) {
      expect(skyOf(def)).toBe(SKY_STEPS[def.scenery ?? 'city']);
    }
    expect(skyOf(MAPS.seraphfall)).toBe(0);
    expect(skyOf(MAPS.highline)).toBeGreaterThan(1);
  });
});

describe('the bands in the twins', () => {
  const sources = [frag(highline()), LEAVES, flatFrag(FLAT_PIECES)];

  it('puts the light and the haze in every scene shader, the sky in FRAG alone', () => {
    for (const f of sources) {
      const b = bands(f, MAPS.highline);
      expect(b).toContain('pxb(pn)');
      expect(b).toContain('pxf(pk)');
      expect(b.includes('pxq(kd.y)')).toBe(f.includes(PIXEL_SKY));
      // Light at its seam, before the haze; the haze's step before the G-buffer's write.
      expect(b.indexOf('pxb(pn)')).toBeLessThan(b.indexOf(PIXEL_LIGHT));
      expect(b.indexOf('pxf(pk)')).toBeLessThan(b.indexOf(PIXEL_OUT));
      expect(() => twin(b)).not.toThrow();
    }
    expect(bands(sources[0], MAPS.seraphfall)).not.toContain('pxq(kd.y)');
  });

  it('leaves the classic shaders as they were, the seams comments', () => {
    for (const f of sources) {
      expect(f).not.toMatch(/\bpx[bhfsq]\(/);
      for (const m of [PIXEL_LIGHT, PIXEL_OUT, PIXEL_SKY]) {
        expect(m).toMatch(/^\/\/[A-Z_]+\n$/);
      }
    }
    // The clear sky's text is the one the shared gradient (SKY_RAMP) was cut from.
    expect(clearSky('')).toContain(
      'vec3 c=mix(H[4],H[3],pow(clamp(h,0.,1.),.5));\nc=mix(c,H[4]*1.08,exp(-abs(h)*7.));\nreturn c+X*',
    );
  });

  it('refuses a shader without its seams', () => {
    expect(() => bands('out vec4 o;void main(){o=vec4(1);}', MAPS.highline)).toThrow();
  });
});
