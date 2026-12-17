import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../shared/maps';
import { frag } from '../shader/frag';
import highline from '../../highline/highline';
import { bands } from './bands';
import { COMIC_CEL, COMIC_EDGES, COMIC_FRAG } from './comic';
import { EDGES_FRAG } from './edges';
import { UPSCALE_FRAG } from './upscale';
import { COMIC_BANDS } from './data';

describe('the comic look', () => {
  it('cuts the light into its own fewer bands, each number a float to GLSL', () => {
    const b = bands(frag(highline()), MAPS.highline, COMIC_CEL);
    expect(b).not.toBe(bands(frag(highline()), MAPS.highline));
    expect(b).toContain(`pxb(float s){return clamp(floor(s*${COMIC_BANDS - 1}.+`);
    // An integer next to a float does not compile in GLSL ES (a COMIC_LIFT of 1 drew nothing).
    expect(b).not.toMatch(/pxb\(float s\)\{return clamp\(floor\(s\*\d+\.\+\d+\)/);
  });

  it("shares the pixel mode's ink code, reshaped", () => {
    const loop = 'for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++)';
    expect(UPSCALE_FRAG).toContain(loop);
    expect(COMIC_FRAG).toContain(loop);
    expect(COMIC_FRAG).toContain('a=pow(a,');
    expect(UPSCALE_FRAG).not.toContain('a=pow(a,');
  });

  it('draws denser lines than the pixel mode through the same pass', () => {
    expect(COMIC_EDGES).not.toBe(EDGES_FRAG);
    // Its own lines where the colour jumps on the map, none in the pixel mode's.
    expect(COMIC_EDGES).toContain('vec2 rg=vec2(1e4)');
    expect(EDGES_FRAG).not.toContain('vec2 rg=');
    expect(COMIC_EDGES.split('float w=edge>gap')[0].replace(/[\d.]+/g, '#')).toBe(
      EDGES_FRAG.split('float w=edge>gap')[0].replace(/[\d.]+/g, '#'),
    );
  });

  it('runs no smoothstep with its edges reversed (undefined in GLSL)', () => {
    for (const m of COMIC_FRAG.matchAll(/smoothstep\(([\d.]+),([\d.]+),/g)) {
      expect(+m[1]).toBeLessThan(+m[2]);
    }
  });
});
