import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { frag } from '../render/shader';
import {
  EASE,
  FOG_AT,
  HAZE,
  HEAD,
  LIGHT,
  NOISE,
  SHADE,
  SPEC_OF,
  SUN,
  VISION_PIXEL,
} from '../render/shader/pieces';
import { LEAVES } from './leaves';
import { shaded } from '../../../test/shaders';

/** The scene's fragment shader with Landfall's code (its chunk's, Decor.shader). */
const FRAG = frag(shaded(MAPS.landfall));

/** `src` without its `#ifdef VISION` blocks, the `#ifdef FLESH` ones they nest taken out first. */
const unseen = (src: string) =>
  src
    .replace(/#ifdef FLESH\n[\s\S]*?#endif\n/g, '')
    .replace(/#ifdef VISION\n[\s\S]*?#endif\n/g, '');

describe("the palms' shader", () => {
  it('builds both shaders from the same pieces', () => {
    for (const src of [FRAG, LEAVES]) {
      expect(src.startsWith('#version 300 es\n')).toBe(true);
      expect(src).toContain('void main(){');
      for (const piece of [
        HEAD,
        EASE,
        NOISE,
        SPEC_OF,
        SUN,
        SHADE,
        LIGHT,
        FOG_AT,
        HAZE,
        VISION_PIXEL,
      ]) {
        expect(src).toContain(piece);
      }
    }
    expect(LEAVES).toContain('if(dz())discard;');
    expect(LEAVES).toContain('//FOREST');
  });

  it("keeps the palms' vision under its define only", () => {
    expect(VISION_PIXEL.startsWith('#ifdef VISION\n')).toBe(true);
    const plain = unseen(LEAVES);
    expect(plain).not.toContain('Vn>0');
    expect(plain).not.toContain('hv(');
    expect(plain).not.toContain('hpal(');
  });

  it('skips the point lights, the texture and the reflected sky', () => {
    expect(LEAVES).not.toContain('A[i]');
    expect(LEAVES).not.toContain('texture(S,');
    expect(LEAVES).not.toContain('K1(');
  });
});
