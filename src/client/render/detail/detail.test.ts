import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../shared/maps';
import { build } from '../../../shared/world';
import { STRIDE } from '../../mesh';
import { createPrograms } from '../programs';
import highline from '../../highline/highline';
import { createDetail, createLevels, layDetail } from './detail';
import { createSession } from '../state';
import { PLAIN, flatSource } from './flat';
import { FLAT_PIECES } from '../shader/flat';

/** A triangle of STRIDE floats a point, its first point at (x, 0, z). */
const tri = (x: number, z = 5) => [0, 1, 2].flatMap(k => [x + k * 0.1, 0, z, 0, 1, 0, 0, 0, 0, 1]);
/** A view matrix that sees everything. */
const ALL = new Float32Array([1e-4, 0, 0, 0, 0, 1e-4, 0, 0, 0, 0, 1e-4, 0, 0, 0, 0, 1]);

/** A stand-in for the context: each shader source given, each program used and each draw, in order. */
const fake = () => {
  const log: string[] = [];
  const sources: string[] = [];
  const gl = new Proxy({} as Record<string, unknown>, {
    get: (_, p) =>
      p === 'shaderSource'
        ? (_s: unknown, src: string) => void sources.push(src)
        : p === 'drawArrays'
          ? (_m: number, f: number, n: number) => void log.push(`draw ${f} ${n}`)
          : typeof p === 'string' && /^[A-Z_0-9]+$/.test(p)
            ? 4
            : () => ({}),
  }) as unknown as WebGL2RenderingContext;
  return { gl, log, sources };
};

const detail = {
  near: tri(5),
  far: tri(6),
  bare: tri(10),
  flat: { base: tri(7), near: tri(8), far: tri(9), bare: tri(11) },
  tile: 16,
  reach: 50,
  material: PLAIN,
};

describe('the small detail module', () => {
  it('lays the detail out in its seven parts, the fine and stand-in ones tiled', () => {
    const { v, at } = layDetail(detail);
    const { near, far, bare, base, flatNear, flatFar, flatBare, n } = at;
    expect([near, far, bare, base, flatNear, flatFar, flatBare, n]).toEqual([
      3, 3, 3, 3, 3, 3, 3, 21,
    ]);
    expect([0, 3, 6, 9, 12, 15, 18].map(i => v[i * STRIDE])).toEqual([5, 6, 10, 7, 8, 9, 11]);
  });

  it('draws near pieces on the program in use, the simple ones on its own, the shadow pass only what is at every distance and not bare', () => {
    const { gl, log } = fake();
    const { v, at } = layDetail(detail);
    const ground = [...tri(0), ...v];
    const land = { kind: 'LAND' } as never;
    const flat = { kind: 'FLAT' } as never;
    const P = { land, flat, use: (p: { kind: string }) => void log.push(`use ${p.kind}`) };
    const d = createDetail(gl, ground, 3, at, P);
    d.draw(ALL, [0, 0, 0]);
    // The fine pieces (from 3) and the bare ones (9); the simple program's at every distance (12),
    // fine (15) and bare (21).
    expect(log).toEqual([
      'draw 3 3',
      'draw 9 3',
      'use FLAT',
      'draw 12 3',
      'draw 15 3',
      'draw 21 3',
      'use LAND',
    ]);
    log.length = 0;
    d.draw(ALL, [0, 0, 0], true);
    expect(log).toEqual(['draw 12 3']);
  });

  it('builds the simple program only for a map that hands its detail', () => {
    const def = MAPS.highline;
    for (const material of [undefined, PLAIN]) {
      const { gl, sources } = fake();
      const P = createPrograms(gl, build(def), highline(), material);
      P.build();
      expect(!!P.flat).toBe(!!material);
      // The simple program's source, with or without the sky mirrored.
      const own = [false, true].map(mirror => flatSource(FLAT_PIECES, PLAIN, false, mirror));
      expect(sources.some(s => own.includes(s))).toBe(!!material);
    }
  });

  it('draws the fine tiles only within reach times the scale, the stand-ins past it; no scale is the old reach', () => {
    const run = (scale?: number) => {
      const { gl, log } = fake();
      // Fine tile at 5..7 m from the eye (draw 3 3), its stand-in at 6 m (draw 6 3), reach 50.
      const v = [...tri(0), ...tri(5), ...tri(6)];
      const levels = createLevels(gl, v, 3, 3, 3, 16, 50);
      levels.draw(ALL, [0, 0, 0], scale);
      return log;
    };
    expect(run()).toEqual(run(1));
    expect(run(1)).toEqual(['draw 3 3']);
    // Reach 50 * 0.01 = 0.5 m: the tile is past it, so the stand-in draws instead.
    expect(run(0.01)).toEqual(['draw 6 3']);
  });

  it('starts a session with a reach of 1, the classic distances', () => {
    expect(createSession().reach).toBe(1);
  });
});
