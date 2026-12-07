import { describe, expect, it } from 'vitest';
import { HIGHLINE } from '../../shared/map';
import { MAPS } from '../../shared/maps';
import { MID } from '../../shared/seraph/constants';
import { FRAME } from '../../shared/seraph/frame';
import { FOG_LAYER } from '../render/constants';
import { daylight } from '../render/scene';
import { frag } from '../render/shader';
import { SERAPH_HAZE, SERAPH_HEAD, SERAPH_SKY } from './glsl';
import { ABYSS_LAYER, BEYOND, BRUISE, EMBER, PIT } from './data';
import { GATE, MAW } from './landmarks';
import { fragAs, shaded } from '../../../test/shaders';

const SERAPH = MAPS.seraphfall;
/** The scene's fragment shader with Seraphfall's code (its chunk's, Decor.shader). */
const FRAG = frag(shaded(SERAPH));
/** `src` as a map without SERAPH compiles it: each of its blocks cut, up to its #else or #endif. */
const plain = (src: string) => src.replace(/#ifdef SERAPH\n[\s\S]*?\n#(else|endif)/g, '');
const luma = (c: number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];

describe("Seraphfall's sky, haze and light in the scene's shader", () => {
  it('is compiled only into Seraphfall, in every one of its programs', () => {
    for (const kind of ['LAND\n#define FLESH', 'LAND', 'FLESH']) {
      expect(fragAs(SERAPH, kind)).toContain('\n#define SERAPH\n');
    }
    for (const def of [HIGHLINE, MAPS.tranquility, MAPS.landfall]) {
      expect(fragAs(def)).not.toContain('#define SERAPH');
    }
    expect(fragAs(SERAPH)).not.toContain('#define MOON');
    expect(fragAs(SERAPH)).not.toContain('#define BEACH');
  });

  it('leaves nothing of itself in the other maps: no gradient, shafts, shoulder or dither', () => {
    const src = plain(FRAG);
    for (const call of ['sg(', 'sf(', 'kn(', 'dn(']) {
      expect(FRAG).toContain(call);
      expect(src).not.toContain(call);
    }
    expect(FRAG).toContain(SERAPH_HEAD);
    expect(FRAG).toContain(SERAPH_SKY);
    expect(FRAG).toContain(SERAPH_HAZE);
  });

  it("keeps the other maps' haze as it was, and thickens Seraphfall's low layer", () => {
    expect(plain(FRAG)).toContain(`#define FY ${FOG_LAYER}\n`);
    expect(FRAG).toContain(`#define FY ${ABYSS_LAYER}.\n`);
    expect(ABYSS_LAYER).toBeGreaterThan(FOG_LAYER * 50);
    expect(FRAG).toContain('*D*(1.+FY*exp(');
  });

  it('paints a dusk gold round the Gate, the horizon amber under a bruise, the pit near black and red', () => {
    const [zenith, horizon] = SERAPH.sky;
    expect(luma(zenith)).toBeGreaterThan(0.5);
    expect(luma(zenith)).toBeLessThan(0.7);
    expect(zenith[0]).toBeGreaterThan(zenith[1]);
    expect(zenith[1]).toBeGreaterThan(zenith[2]);
    expect(luma(horizon)).toBeLessThan(luma(zenith));
    expect(horizon[0]).toBeGreaterThan(horizon[2] * 3);
    // The bruise is violet: more blue than green; the pit and the embers are red.
    expect(BRUISE[2]).toBeGreaterThan(BRUISE[1]);
    expect(luma(BRUISE)).toBeLessThan(luma(horizon));
    expect(luma(PIT)).toBeLessThan(0.01);
    expect(BEYOND[2]).toBeGreaterThan(BEYOND[0] * 2);
    expect(PIT[0]).toBeGreaterThan(PIT[1] * 2);
    expect(EMBER[0]).toBeGreaterThan(EMBER[1] * 4);
  });

  it('keeps a white feather under the sun below white: the light eases off before it clips', () => {
    // FRAG's e() then the shoulder kn(), on a white face lit by the sky above and the full sun.
    const e = (x: number) => 2 * (1 - Math.exp(-0.5 * x));
    const kn = (c: number) => (c < 0.7 ? c : 1 - 0.3 * Math.exp((0.7 - c) / 0.3));
    expect(FRAG).toContain('vec3 kn(vec3 c){return mix(c,1.-.3*exp((.7-c)/.3),step(.7,c));}');
    const above = daylight(SERAPH)[0];
    const side = daylight(SERAPH)[1];
    const sun = SERAPH.sun.color;
    const top = [0, 1, 2].map(i => kn(e(above[i] + sun[i] * SERAPH.sun.dir[1])));
    const shade = [0, 1, 2].map(i => kn(e(above[i])));
    const flank = [0, 1, 2].map(i => kn(e(side[i] + sun[i] * SERAPH.sun.dir[0])));
    expect(Math.max(...top)).toBeLessThan(0.97);
    expect(luma(top) - luma(shade)).toBeGreaterThan(0.2);
    expect(luma(top) - luma(flank)).toBeGreaterThan(0.12);
    for (let x = 0; x < 3; x += 0.05) {
      expect(kn(x + 0.05)).toBeGreaterThan(kn(x));
      expect(kn(x)).toBeLessThan(1);
    }
    expect(kn(0.7 - 1e-9)).toBeCloseTo(kn(0.7), 6);
  });

  it('stands the Gate over the heart and the Maw under it, far past the body, where the shader draws them', () => {
    for (const mark of [GATE, MAW]) {
      expect([mark.at[0], mark.at[2]]).toEqual([FRAME.chest, MID]);
      expect(mark.r).toBeGreaterThan(100);
    }
    const tops = SERAPH.brushes.filter(b => !b.ghost).map(b => b.max[1]);
    expect(GATE.at[1]).toBeGreaterThan(Math.max(...tops) + 300);
    expect(MAW.at[1]).toBeLessThan(SERAPH.floor - 200);
    expect(FRAG).toContain(`GC=vec3(${GATE.at}),MC=vec3(${MAW.at})`);
    expect(SERAPH_SKY).toContain(`/${GATE.r}.`);
    expect(SERAPH_SKY).toContain(`/${MAW.r}.`);
    // Left brighter than white for the bloom: the ring and the core are added after the shoulder.
    expect(SERAPH_SKY).toContain('c=kn(c)+x;');
  });
});
