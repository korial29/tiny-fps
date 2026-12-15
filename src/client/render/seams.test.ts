import { describe, expect, it, vi } from 'vitest';
import { MAPS } from '../../shared/maps';
import { build } from '../../shared/world';
import highline from '../highline/highline';
import { drawBuffers } from './attachments';
import { PIXEL, VISION, createPrograms } from './programs';
import { createOffscreen } from './targets';

/** A stand-in for the context: every method does nothing, every constant is 4. */
const fake = (own: Record<string, unknown> = {}) =>
  new Proxy(own, {
    get: (t, p) =>
      typeof p === 'string' && p in t
        ? t[p]
        : typeof p === 'string' && /^[A-Z_0-9]+$/.test(p)
          ? 4
          : () => ({}),
  }) as unknown as WebGL2RenderingContext;

const programs = () => {
  const P = createPrograms(fake(), build(MAPS.highline), highline());
  P.build();
  return P;
};

describe('the program twins', () => {
  it('gives a variant itself for no flag, and caches one twin per variant and mask', () => {
    const P = programs();
    const v = P.land;
    expect(P.twinOf(v, 0)).toBe(v);
    const sight = P.twinOf(v, VISION);
    expect(sight).not.toBe(v);
    expect(sight.base).toBe(v);
    expect(P.twinOf(v, VISION)).toBe(sight);
    expect(P.twinOf(v, PIXEL)).not.toBe(sight);
    expect(P.twinOf(v, VISION | PIXEL)).not.toBe(sight);
    expect(P.sightOf(v)).toBe(P.twinOf(v, VISION));
  });

  it('drops the vision for the depth and the globe programs', () => {
    const used: unknown[] = [];
    const gl = fake({ useProgram: (p: unknown) => void used.push(p) });
    const P = createPrograms(gl, build(MAPS.highline), highline());
    P.build();
    P.flag(VISION, true);
    used.length = 0;
    P.use(P.shade);
    expect(used).toEqual([P.shade.p]);
    P.use(P.land);
    expect(used.at(-1)).toBe(P.twinOf(P.land, VISION).p);
  });
});

describe('the post step', () => {
  it('returns the step it replaces, and restores the plain one', () => {
    const T = createOffscreen(fake(), build(MAPS.highline), highline());
    expect(T.resolve).toBe(T.plain);
    const step = vi.fn();
    expect(T.post(step)).toBe(T.plain);
    expect(T.resolve).toBe(step);
    expect(T.post()).toBe(step);
    expect(T.resolve).toBe(T.plain);
    expect(T.layers).toBe(1);
  });
});

describe('drawBuffers', () => {
  it('makes no gl call with one layer, and picks the lists with more', () => {
    const drawBuffersFn = vi.fn();
    const gl = { drawBuffers: drawBuffersFn } as unknown as WebGL2RenderingContext;
    drawBuffers(gl, 1, true);
    drawBuffers(gl, 1, false);
    expect(drawBuffersFn).not.toHaveBeenCalled();
    drawBuffers(gl, 3, true);
    drawBuffers(gl, 3, false);
    expect(drawBuffersFn.mock.calls).toEqual([[[0x8ce0, 0x8ce1, 0x8ce2]], [[0x8ce0]]]);
  });
});
