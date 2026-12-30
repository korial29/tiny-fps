import { GHOST } from '../../kaze/data/paint';
import { describe, expect, it } from 'vitest';
import { ALTAR } from '../../../shared/altar/level';
import { MAPS } from '../../../shared/maps';
import {
  PIXEL_LIGHT,
  PIXEL_OUT,
  PIXEL_PLUME,
  PIXEL_RAY,
  PIXEL_RELIEF,
  PIXEL_SMOKE,
  PIXEL_SEA,
  PIXEL_SKY,
  PIXEL_TILE,
  clearSky,
} from '../shader/pieces';
import { PLUME, WATER, WET } from '../../landfall/water';
import { CAUSTIC_TINT } from '../../landfall/data';
import { PUFF_FRAG } from '../../rocket/glsl';
import { EDGES_FRAG } from './edges';
import { FOE_HAZE } from './data';
import { frag } from '../shader/frag';
import { FLAT_PIECES } from '../shader/flat';
import { flatFrag } from '../detail/flat';
import { LEAVES } from '../../palms/leaves';
import highline from '../../highline/highline';
import {
  BANDS,
  CAUSTIC_STEP,
  DEPTH_STEPS,
  FILL,
  FOG_STEPS,
  PUFF_STEPS,
  SKIN_LIT,
  SKIN_PLANES,
  SKY_STEPS,
  SMOKE_BODY,
  SPIRIT,
  SUN_TOE,
} from './data';
import {
  ambient,
  band,
  bands,
  dither,
  fill,
  fogStep,
  depthStep,
  hue,
  puffStep,
  skin,
  smokeGrey,
  smokeShows,
  skyOf,
  skyStep,
  wallHeight,
} from './bands';
import { KIND, twin } from './gbuffer';

describe('the bands', () => {
  // The steps of a curve over [a, b]: the largest jump over a thousandth of the way.
  const jump = (f: (x: number) => number, a: number, b: number) =>
    Math.max(
      ...Array.from({ length: 1000 }, (_, i) => {
        const [x, d] = [a + ((b - a) * i) / 1000, (b - a) / 1000];
        return Math.abs(f(x + d) - f(x));
      }),
    );

  it('lights evenly, without a step (the user, 2026-12-29: the soft light over the 4 bands)', () => {
    expect(band(0)).toBe(0);
    expect(band(1)).toBe(1);
    for (let s = 0; s < 1; s += 0.01) {
      expect(band(s + 0.01)).toBeGreaterThanOrEqual(band(s));
    }
    expect(jump(band, 0, 1)).toBeLessThan(0.003);
    expect(jump(h => ambient(1, h), -1, 1)).toBeLessThan(0.003);
    expect(jump(d => fill(d, 0), -1, 1)).toBeLessThan(0.003);
    expect(jump(d => skin(d, -0.6), -1, 1)).toBeLessThan(0.01);
  });

  it("keeps the 4 bands' exposure, a face the sun grazes left in shadow", () => {
    const mean = (f: (s: number) => number) =>
      Array.from({ length: 1000 }, (_, i) => f((i + 0.5) / 1000)).reduce((a, b) => a + b) / 1000;
    const four = (s: number) => Math.min(Math.floor(s * 3 + 0.7), 3) / 3;
    expect(Math.abs(mean(band) - mean(four))).toBeLessThan(0.03);
    // Well under the sun it takes further on, which lights as much as it is.
    expect(band(0.05)).toBeLessThan(0.01);
    expect(band(SUN_TOE)).toBeGreaterThan(SUN_TOE);
  });

  it('tints the shadow band away from the sky ambient, the top one toward the sun, at a luminance of 1', () => {
    const lum = (c: number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    const [sky, sun] = [
      [0.4, 0.5, 0.75],
      [1.1, 1, 0.8],
    ];
    const [s, l] = [hue(0, sky, sun), hue(1, sky, sun)];
    expect(lum(s)).toBeCloseTo(1, 6);
    expect(lum(l)).toBeCloseTo(1, 6);
    // Warm against a blue sky (the user, 2026-12-18: shadows warm or neutral, never blue): its blue
    // ambient pulled back toward grey, red over green over blue.
    expect(s[0]).toBeGreaterThan(s[1]);
    expect(s[1]).toBeGreaterThan(s[2]);
    expect(l[0]).toBeGreaterThan(l[2]);
    // A grey ambient tints nothing.
    hue(0, [0.5, 0.5, 0.5], sun).forEach(x => expect(x).toBeCloseTo(1, 6));
  });

  it("takes the ambient by the sun's share and the normal's height, whole on a sunlit wall", () => {
    expect(ambient(1, 0)).toBeCloseTo(1, 6);
    expect(ambient(0, 0)).toBeLessThan(ambient(1, 0));
    expect(ambient(1, -1)).toBeLessThan(ambient(1, -0.5));
    expect(ambient(1, 1)).toBeGreaterThan(1);
  });

  it('fills the shadow side of a runner, weaker than the sun, none in full light', () => {
    expect(fill(-0.5, 0)).toBe(0);
    expect(fill(1, 0)).toBe(FILL);
    expect(fill(0.4, 0)).toBeGreaterThan(fill(0.3, 0));
    expect(FILL).toBeLessThan(band(0.5));
    expect(fill(1, 1)).toBe(0);
    expect(fill(1, band(0.5))).toBeLessThan(fill(1, 0));
  });

  it('lights a face from its lit side to its undersides, one way down its outline', () => {
    // The user, 2026-12-24: the marine's face had shadow artefacts, the crossings of four sets of steps.
    // A high sun; the light met going down a head's outline, from the crown to under the chin.
    const O = [0.6, 0.8];
    const down = (side: number, sv = 1) =>
      Array.from({ length: 181 }, (_, i) => {
        const a = ((90 - i) * Math.PI) / 180;
        const [x, y] = [side * Math.cos(a), Math.sin(a)];
        return skin(x * O[0] + y * O[1], y, sv);
      });
    // No patch of light under a darker one, on either side of the head nor in a cast shadow.
    for (const met of [down(-1), down(1, 0)]) {
      met.forEach((v, i) => expect(v).toBeLessThanOrEqual(met[Math.max(i - 1, 0)] + 1e-9));
    }
    expect(down(-1)[0]).toBeCloseTo(SKIN_PLANES[2], 6);
    expect(down(1, 0)[0]).toBeCloseTo(SKIN_PLANES[1], 6);
    expect(down(1).at(-1)).toBe(SKIN_PLANES[0]);
    expect(skin(SKIN_LIT, 0)).toBeCloseTo(SKIN_PLANES[2], 6);
    // A cheek's hollow leaning a little down stays with its side, the jaw's underside does not.
    expect(skin(-0.3, -0.3)).toBeCloseTo(SKIN_PLANES[1], 6);
    expect(skin(-0.8, -0.8)).toBe(SKIN_PLANES[0]);
    expect(SKIN_PLANES).toEqual([...SKIN_PLANES].sort((a, b) => a - b));
  });

  it('steps the haze and the sky', () => {
    expect(fogStep(0)).toBe(0);
    expect(fogStep(1)).toBe(1);
    expect(fogStep(0.4) * FOG_STEPS).toBe(Math.round(0.4 * FOG_STEPS));
    const n = 16;
    expect(skyStep(-0.5, n)).toBe(-skyStep(0.5, n));
    const steps: number[] = [];
    // Over the horizon (h 0 is the horizon itself, sign 0).
    for (let h = 0.0005; h <= 1; h += 0.001) {
      const s = skyStep(h, n);
      if (s !== steps.at(-1)) {
        steps.push(s);
      }
    }
    expect(steps).toHaveLength(n);
    // Each band at its middle: the top one under the zenith, no darker cap.
    expect(steps.at(-1)).toBeLessThan(1);
    expect(steps[0]).toBeGreaterThan(0);
  });

  it('bands the sky by the height on a wall ahead, level lines on the screen', () => {
    // Straight ahead, up and the same height on the wall seen 40 degrees to the side.
    expect(wallHeight(0, 1)).toBe(0);
    expect(wallHeight(1, 0)).toBe(1);
    const side = Math.cos((40 * Math.PI) / 180);
    // The ray to the side through the same row (same height over the distance ahead) gets the same band.
    expect(wallHeight(0.3 * side, side)).toBeCloseTo(wallHeight(0.3, 1), 9);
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
      expect(b).toContain('pxf(pq)');
      expect(b.includes('pxq(kd)')).toBe(f.includes(PIXEL_SKY));
      // Light at its seam, before the haze; the haze's step before the G-buffer's write.
      expect(b.indexOf('pxb(pn)')).toBeLessThan(b.indexOf(PIXEL_LIGHT));
      expect(b.indexOf('pxf(pq)')).toBeLessThan(b.indexOf(PIXEL_OUT));
      expect(() => twin(b)).not.toThrow();
    }
    expect(bands(sources[0], MAPS.seraphfall)).not.toContain('pxq(kd)');
    // The runners' fill: under FLESH, the bodies' program alone.
    const b = bands(sources[0], MAPS.highline);
    expect(b).toMatch(/#ifdef FLESH\n\{vec3 fd=normalize\(V/);
    expect(bands(LEAVES, MAPS.highline)).toContain('#ifdef FLESH\n{vec3 fd');
  });

  it("puts the skin's planes on skin alone, in the bodies' program, in place of the other light", () => {
    const b = bands(sources[0], MAPS.highline);
    const at = b.search(/#ifdef FLESH\nfloat ks=max\(kb,sc\);if\(ks>0\.\)/);
    // After the sun's share, the ambient and the fill, which it replaces, before the light is applied.
    expect(at).toBeGreaterThan(b.indexOf('vec3 fd=normalize(V'));
    expect(at).toBeLessThan(b.indexOf('c*=mix((e(lq)'));
    const code = b.slice(at, b.indexOf('#endif', at));
    expect(code).toContain('lq=mix(lq,(l-su)*');
    expect(code).toContain('+wr)/(1.+wr),ks)');
    expect(code).not.toMatch(/pxa\(|texture/);
    // The wrap it takes is the classic skin's, declared before.
    expect(b.indexOf('vec3 wr=vec3(')).toBeLessThan(at);
    expect(b.indexOf('vec3 wr=vec3(')).toBeGreaterThan(-1);
  });

  it("reads the regolith and the stars at High's footprint, in Ultra's finer picture", () => {
    const b = bands(sources[0], MAPS.tranquility);
    // Scaled between the footprint's reading and what fades with it: the mip level, then the bump.
    for (const [read, scale, use] of [
      ['gx=dFdx(uv),gy=dFdy(uv);', '#ifdef FINE\ngx*=Fi;gy*=Fi;\n#endif', 'mg=1.-smoothstep('],
      ['float fs=', '#ifdef FINE\nif(ks>.5)fs*=Fi;\n#endif', 'float f=1.-smoothstep(.6,2.5,fs)'],
      [
        'float kp=length(fwidth(kd))',
        '#if defined(MOON)&&defined(FINE)\nkp*=Fi;\n#endif',
        'K0(kd,kp)',
      ],
    ]) {
      expect(b.indexOf(read)).toBeGreaterThan(-1);
      expect(b.indexOf(scale)).toBeGreaterThan(b.indexOf(read));
      expect(b.indexOf(use)).toBeGreaterThan(b.indexOf(scale));
    }
  });

  it('leaves the classic shaders as they were, the seams comments', () => {
    for (const f of sources) {
      expect(f).not.toMatch(/\bpx[abhfsqu]\(|\bF[hi]\b/);
      for (const m of [PIXEL_LIGHT, PIXEL_OUT, PIXEL_RAY, PIXEL_RELIEF, PIXEL_SKY, PIXEL_TILE]) {
        expect(m).toMatch(/^\/\/[A-Z_]+\n$/);
      }
    }
    // The clear sky's text is the one the shared gradient (SKY_RAMP) was cut from.
    expect(clearSky('')).toContain(
      'vec3 c=mix(H[4],H[3],pow(clamp(h,0.,1.),.5));\nc=mix(c,H[4]*1.08,exp(-abs(h)*7.));\nreturn c+X*',
    );
  });

  it('steps the sea where it has its seam, for both its passes', () => {
    const sea = WATER('0.');
    expect(sea).toContain(PIXEL_SEA);
    expect(sea.indexOf(PIXEL_SEA)).toBeLessThan(sea.indexOf('if(Z>1.5)'));
    const b = bands(`out vec4 o;void main(){${sea}${PIXEL_LIGHT}${PIXEL_OUT}}`, MAPS.landfall);
    expect(b).toContain('fz=pxf(fz);');
    expect(b.indexOf('fz=pxf(fz);')).toBeLessThan(b.indexOf('if(Z>1.5)'));
    // The depth stepped after the foam took the true one, before the water's tints read it.
    const dq = b.indexOf('d=pow(max(ceil(sqrt(d)*');
    expect(dq).toBeGreaterThan(b.indexOf('fo=min(fo,1.)'));
    expect(dq).toBeLessThan(b.indexOf('vec3 tr=exp('));
  });

  it('tints the shallowest water as a band of its own, never as bare sand', () => {
    // A centimetre deep is drawn as the first step, not as none; the bands rise with the depth.
    expect(depthStep(0.01)).toBe(1 / DEPTH_STEPS ** 2);
    expect(depthStep(0, -0.75)).toBe(1 / DEPTH_STEPS ** 2);
    // The bed's noise moves the edges by most of a band either way: mid-band, a band up or down.
    const mid = (1.5 / DEPTH_STEPS) ** 2;
    expect(depthStep(mid, 0.75)).toBe((3 / DEPTH_STEPS) ** 2);
    expect(depthStep(mid, -0.75)).toBe((1 / DEPTH_STEPS) ** 2);
    expect(
      depthStep(mid, -0.75) < depthStep(mid, 0) && depthStep(mid, 0) < depthStep(mid, 0.75),
    ).toBe(true);
    const s = [0.01, 0.1, 0.3, 0.6, 1.2].map(depthStep);
    expect(s.every((v, i) => !i || v > s[i - 1])).toBe(true);
  });

  it("floors the caustics in Landfall's land program alone, the classic light kept", () => {
    const b = bands(sources[0], MAPS.landfall);
    const at = b.indexOf('#if defined(BEACH)&&defined(LAND)');
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(b.indexOf(PIXEL_LIGHT));
    expect(b.slice(at, b.indexOf('#endif', at))).toContain(`lc*sv*${CAUSTIC_TINT}`);
    expect(WET).toContain(`c*=1.+lc*sv*${CAUSTIC_TINT};`);
    // A caustic's light in steps: under a step none, the ratio applied to c.
    const k = (lc: number) => Math.floor(lc / CAUSTIC_STEP) * CAUSTIC_STEP;
    expect([0.05, 0.13, 0.3, 0.44].map(k)).toEqual(
      [0, 0.12, 0.24, 0.36].map(x => expect.closeTo(x, 9)),
    );
  });

  it("writes the light's nearest band in o1 after the G-buffer, two bits, which the lines read back", () => {
    expect(BANDS).toBeLessThanOrEqual(4);
    const t = twin(bands(sources[0], MAPS.highline));
    expect(t).toContain(`pxt=floor(pt*${BANDS - 1}.+.51);`);
    expect(t.indexOf('o1=vec4(oc(pn)')).toBeLessThan(t.indexOf('o1.zw*=vec2('));
    expect(EDGES_FRAG).toContain('v.zw=abs(v.zw)');
    expect(EDGES_FRAG).toMatch(/float gb\(ivec2 q\)/);
    // A REST pixel (the smoke's screen door) carries no surface on: no line on the floor by it.
    expect(EDGES_FRAG).toContain(`p=floor(r.w)==k&&z>0.?1./z:floor(r.w)==${KIND.REST}.?b.z:d`);
  });

  it('keeps a foe readable far off: no fade on his lines, a wide team line, a light haze', () => {
    // The team line and the dark outline of a foe do not fade with distance.
    expect(EDGES_FRAG).toContain(`k>=${KIND.FOE}.?1.:1.-`);
    expect(EDGES_FRAG).not.toMatch(/tk>=0\.[^\n]*smoothstep/);
    // Twelve offsets (ring 1, radius 2, diagonals); the outer ones beyond the foe's own distance (Pw),
    // FOE_WIDE but for a xeno's prey up close (render/prey/prey.test.ts).
    expect(EDGES_FRAG).toContain('for(int i=0;i<12;i++){vec4 b=g(q+nw(i))');
    expect(EDGES_FRAG).toContain(`b.z>Pw[int(kb)-${KIND.FOE}]`);
    // Inside a body's cylinder the haze takes FOE_HAZE of its share, before the output.
    const b = bands(sources[0], MAPS.highline);
    const i = b.indexOf(`pq=pk*${FOE_HAZE}`);
    expect(i).toBeGreaterThan(b.indexOf('#ifdef FLESH'));
    expect(i).toBeLessThan(b.indexOf(PIXEL_OUT));
  });

  it('dithers the smoke: an ordered pattern that keeps the opacity on average', () => {
    const cells = Array.from({ length: 16 }, (_, i) => dither(i & 3, i >> 2) * 16 - 0.5);
    expect([...cells].sort((a, b) => a - b)).toEqual([...Array(16).keys()]);
    // Each 2 x 2 block holds one threshold of each quarter: no clump.
    for (const [x, y] of [
      [0, 0],
      [2, 0],
      [0, 2],
      [2, 2],
    ]) {
      const q = [0, 1, 2, 3].map(i => Math.floor(dither(x + (i & 1), y + (i >> 1)) * 4));
      expect(q.sort()).toEqual([0, 1, 2, 3]);
    }
    expect(dither(4, 5)).toBe(dither(0, 1));
    for (const k of [0, 0.1, 0.37, 0.5, 0.82, 1]) {
      let sum = 0;
      for (let i = 0; i < 16; i++) {
        const s = puffStep(k, i & 3, i >> 2);
        expect(s * PUFF_STEPS).toBe(Math.round(s * PUFF_STEPS));
        sum += s;
      }
      expect(Math.abs(sum / 16 - k)).toBeLessThanOrEqual(1 / 32 / PUFF_STEPS + 1e-9);
    }
  });

  it("steps Landfall's smoke and flames, the puffs on their uniform, and doors the smoke of what moves", () => {
    const plume = PLUME('0.');
    expect(plume.split(PIXEL_PLUME)).toHaveLength(2);
    const b = bands(`out vec4 o;void main(){${plume}${PIXEL_LIGHT}${PIXEL_OUT}}`, MAPS.landfall);
    expect(plume.split(PIXEL_SMOKE)).toHaveLength(2);
    expect(b.split('f=pxp(f);')).toHaveLength(2);
    const smoke = `a=pxs(a,${SMOKE_BODY.toFixed(4)});c=pxg(c);`;
    expect(b.indexOf(smoke)).toBeGreaterThan(b.indexOf('vec3 c=mix('));
    expect(
      b.indexOf(`if(C.z<-2.5){if(pxs(o.a,${SMOKE_BODY.toFixed(4)})<.5)discard;o.rgb=pxg(o.rgb);}`),
    ).toBeLessThan(b.indexOf(PIXEL_OUT));
    // The classic plume has no line of it, the puffs' none but under Pd: their smoke as the rest.
    expect(plume).not.toMatch(/px[psg]\(/);
    expect(PUFF_FRAG).toMatch(/if\(Pd\.x>0\.\)\{float s=k\.x<\.5\?pxs\(a,Pd\.y\)/);
  });

  it("doors Kazehime's spirit on her map alone, before the smoke", () => {
    const of = (def: Parameters<typeof bands>[1]) =>
      bands(`out vec4 o;void main(){${PIXEL_LIGHT}${PIXEL_OUT}}`, def);
    const door = `if(C.z<${SPIRIT.under.toFixed(4)}){`;
    const b = of(ALTAR);
    expect(b.split(door)).toHaveLength(2);
    expect(b.indexOf(door)).toBeLessThan(b.indexOf('if(C.z<-2.5){'));
    expect(GHOST.layer).toBeLessThan(SPIRIT.under);
    for (const name of ['highline', 'tranquility', 'landfall', 'seraphfall'] as const) {
      expect(of(MAPS[name])).not.toContain(door);
    }
  });

  it('draws smoke solid in its body, a two-pixel dithered fringe round it, in flat greys', () => {
    // Opacity changing by 0.05 a pixel: solid from two pixels inside its edge (1 / k), none two out.
    const k = SMOKE_BODY;
    const at = (a: number) =>
      Array.from({ length: 16 }, (_, i) => +smokeShows(a, k, 0.05, i & 3, i >> 2)).reduce(
        (s, v) => s + v,
      );
    expect([at(1 / k + 0.1), at(1 / k), at(1 / k - 0.1)]).toEqual([16, 8, 0]);
    expect(at(0.9)).toBe(16);
    // Its lit top, middle and underside: three greys, half an octave apart.
    const g = [0.9, 0.75, 0.6, 0.5].map(smokeGrey);
    expect(new Set(g).size).toBe(3);
    expect(g.every((v, i) => !i || v <= g[i - 1])).toBe(true);
  });

  it('refuses a shader without its seams', () => {
    expect(() => bands('out vec4 o;void main(){o=vec4(1);}', MAPS.highline)).toThrow();
  });
});
