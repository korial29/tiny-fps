import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { build } from '../../shared/world';
import highline from '../highline/highline';
import { NAMES, twin } from './pixel/gbuffer';
import { PIXEL, SHARP, VISION, createPrograms } from './programs';

/** The scene's programs over a context that does nothing, and the fragment shaders it compiled. */
const programs = (gone?: () => boolean) => {
  const frags: string[] = [];
  /** What the driver was asked that waits for a link. */
  const asked: string[] = [];
  let shader = 0;
  const gl = new Proxy(
    {
      createShader: (type: number) => ({ type, id: shader++ }),
      shaderSource: (s: { type: number }, src: string) => void (s.type == 2 && frags.push(src)),
      getExtension: (n: string) =>
        gone && n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 37297 } : null,
      getProgramParameter: (_: unknown, what: number) => (what === 37297 ? gone!() : true),
      getUniformLocation: (_: unknown, n: string) => (asked.push(n), {}),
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
  return { P, frags, asked };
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

  it('links the fine shadows with the pixel mode in one go when told it comes next', () => {
    const { P, frags } = programs();
    const plain = frags.length;
    P.flag(SHARP, true, true);
    expect(frags.length - plain).toBeLessThanOrEqual(1);
    P.pix = [twin, NAMES];
    P.flag(PIXEL, true);
    const linked = frags.length;
    [P.land, P.bodies, P.shade].forEach(P.use);
    expect(frags).toHaveLength(linked);
    expect(
      frags.slice(plain).filter(f => f.includes('uniform vec4 Wn;')).length,
    ).toBeGreaterThanOrEqual(2);
  });

  /** The fragment shaders compiled by each step of behind(), to the end. */
  const steps = ({ P, frags }: ReturnType<typeof programs>) => {
    const each: number[] = [];
    for (let n = frags.length; P.behind(); n = frags.length) {
      each.push(frags.length - n);
    }
    return each;
  };
  const sees = ({ P, frags }: ReturnType<typeof programs>) => {
    const linked = frags.length;
    P.see(true);
    [P.land, P.bodies, P.shade].forEach(P.use);
    P.outline();
    P.see(false);
    return frags.length - linked;
  };

  it('in a match, links one program a frame where the driver has no parallel links', () => {
    const p = programs();
    const linked = p.frags.length;
    p.P.primeLater(VISION);
    expect(p.frags).toHaveLength(linked);
    const each = steps(p);
    expect(Math.max(...each)).toBe(1);
    expect(each.length).toBeGreaterThan(1);
    expect(sees(p)).toBe(0);
    expect(p.P.behind()).toBe(false);
  });

  it('asks nothing of a program until the driver says it is linked', () => {
    let done = false;
    const p = programs(() => done);
    p.P.primeLater(VISION);
    const before = p.asked.length;
    const linked = p.frags.length;
    for (let i = 0; i < 5; i++) {
      expect(p.P.behind()).toBe(true);
    }
    expect(p.frags).toHaveLength(linked + 1);
    expect(p.asked).toHaveLength(before);
    done = true;
    expect(Math.max(...steps(p))).toBe(1);
    expect(p.asked.length).toBeGreaterThan(before);
    expect(sees(p)).toBe(0);
  });

  it('links on demand what a vision needs before then, never twice, and all again on a restored context', () => {
    const p = programs(() => false);
    p.P.primeLater(VISION);
    p.P.behind();
    // The one under way is finished, not made again: the contour, then the map's and the runners' twins.
    expect(sees(p)).toBe(2);
    p.P.primeLater(VISION);
    p.P.build();
    expect(sees(p)).toBe(0);
  });
});
