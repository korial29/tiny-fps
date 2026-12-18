import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { build } from '../../shared/world';
import highline from '../highline/highline';
import { NAMES, twin } from './pixel/gbuffer';
import { PIXEL, VISION, createPrograms } from './programs';

/** The scene's programs over a context that does nothing, and the fragment shaders it compiled. */
const programs = () => {
  const frags: string[] = [];
  let shader = 0;
  const gl = new Proxy(
    {
      createShader: (type: number) => ({ type, id: shader++ }),
      shaderSource: (s: { type: number }, src: string) => void (s.type == 2 && frags.push(src)),
      FRAGMENT_SHADER: 2,
      VERTEX_SHADER: 1,
    } as Record<string, unknown>,
    {
      get: (t, p) =>
        typeof p === 'string' && p in t
          ? t[p]
          : typeof p === 'string' && /^[A-Z_0-9]+$/.test(p)
            ? 4
            : () => ({}),
    },
  ) as unknown as WebGL2RenderingContext;
  const P = createPrograms(gl, build(MAPS.highline), highline());
  P.build();
  return { P, frags };
};

describe('the vision twins linked ahead (Programs.prime(), Renderer.wear())', () => {
  it('links none on the frame a vision first comes, with the pixel mode on before or after', () => {
    const { P, frags } = programs();
    P.prime(VISION);
    // The pixel mode comes after the roster (its chunk loads meanwhile): its vision twins with it.
    P.pix = [twin, NAMES];
    P.flag(PIXEL, true);
    const linked = frags.length;
    // A vision frame: the map and the runners drawn through their twins.
    P.see(true);
    P.use(P.land);
    P.use(P.bodies);
    P.see(false);
    P.use(P.land);
    expect(frags).toHaveLength(linked);
    expect(frags.filter(f => f.includes('#define VISION')).length).toBeGreaterThanOrEqual(4);
  });
});
