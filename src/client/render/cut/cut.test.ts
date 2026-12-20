import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../shared/maps';
import { build } from '../../../shared/world';
import type { PlayerState } from '../../../shared/types';
import highline from '../../highline/highline';
import { NAMES, twin } from '../pixel/gbuffer';
import { CUT, PIXEL, createPrograms } from '../programs';
import { CUT_SPOTS } from './data';
import { createCut, cutRound } from './spots';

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

const at = (x: number, z: number, down = 0) => ({ x, y: 1, z, down }) as PlayerState;

describe('the overhead cut-away (render/cut/)', () => {
  it('links no program with its code until a page asks for it', () => {
    const { P, frags } = programs();
    P.use(P.land);
    P.use(P.bodies);
    expect(frags.some(f => f.includes('#define CUT'))).toBe(false);
  });

  it('cuts the map, never what moves, and links its twins ahead with the pixel mode', () => {
    const { P, frags } = programs();
    P.pix = [twin, NAMES];
    P.flag(PIXEL, true);
    P.prime(CUT);
    const linked = frags.length;
    const cut = frags.filter(f => f.includes('#define CUT'));
    // The land's, plain and in pixel art; not the bodies', the shadow maps' nor the globe's.
    expect(cut.length).toBeGreaterThanOrEqual(1);
    expect(cut.every(f => f.includes('#define LAND'))).toBe(true);
    expect(cut.some(f => f.includes('#define FLESH'))).toBe(false);
    // The frame it is drawn with: nothing more to link.
    P.flag(CUT, true);
    P.use(P.land);
    P.use(P.bodies);
    P.use(P.shade);
    P.flag(CUT, false);
    expect(frags).toHaveLength(linked);
  });

  it('keeps the runners nearest the look, packed from the first, the rest emptied', () => {
    const cut = createCut();
    const many = Array.from({ length: CUT_SPOTS + 4 }, (_, i) => at(i, 0));
    cutRound(cut, [at(50, 0, 30), ...many.reverse()], at(-1, 0), [0, 0, 0], 4);
    expect(cut.n).toBe(CUT_SPOTS);
    // Nearest first (the first come first at a tie: the runner at 1 m, then the own player); the one down is left out.
    const xs = Array.from({ length: CUT_SPOTS }, (_, i) => cut.at[i * 4]);
    expect(xs.slice(0, 3)).toEqual([0, 1, -1]);
    expect(Math.max(...xs)).toBe(CUT_SPOTS - 2);
    expect(cut.at[3]).toBe(4);
    cutRound(cut, [at(3, 4)], undefined, [0, 0, 0], 4);
    expect(cut.n).toBe(1);
    expect([...cut.at.subarray(0, 4)]).toEqual([3, 1, 4, 4]);
    expect(cut.at.subarray(4).every(v => v === 0)).toBe(true);
  });
});
