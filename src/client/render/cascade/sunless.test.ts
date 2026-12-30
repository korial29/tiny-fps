// The sun's maps under the rock (Decor.sunlit, the caves): no near pass where no place in the sun can be seen.
import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../../mesh';
import { sunAt, sunProj } from '../camera';
import { createShadows } from '../shadows';
import { NEAR_LAYER } from './data';
import { NOWHERE } from './sun';

type Args = Parameters<typeof createShadows>;

/** The layers a Fine frame draws, how often the ground goes in them, and the near window told to the shader. */
const frame = (sunny: boolean) => {
  const layers: number[] = [];
  let [grounds, wn]: [number, ArrayLike<number>] = [0, []];
  const layer = (...a: number[]) => layers.push(a[4]);
  const gl = new Proxy({}, { get: (_, k) => (k === 'framebufferTextureLayer' ? layer : () => {}) });
  const uni = (_: string, name: string, v: ArrayLike<number>) => name === 'Wn' && (wn = v);
  const none = () => {};
  const sun: Vec3 = [0.4, 0.8, 0.45];
  const eye: Vec3 = [1, 2, 3];
  const shadows = createShadows(
    gl as unknown as Args[0],
    { sunlit: { casts: (r: unknown) => r, seen: () => sunny } } as unknown as Args[1],
    sun,
    {} as Args[3],
    { uni, use: none, flag: none } as unknown as Args[4],
    { near: none } as unknown as Args[5],
    { beamAt: 0, crowd: [], spans: [], pieces: [], mapPieces: [] } as unknown as Args[6],
    { map: () => grounds++, after: 0 } as unknown as Args[7],
    undefined,
    none,
    none,
    { draw: none } as unknown as Args[11],
  );
  shadows.fine(true);
  const m = new Float32Array(16);
  const pk = { maps: 0, m } as unknown as Parameters<typeof shadows.draw>[4];
  shadows.draw(m, eye, 0.7, sunProj(sun, sunAt(eye, 0.7)), pk, 0, 0);
  return { layers, grounds, wn };
};

describe('Fine shadows under the rock', () => {
  it('have their near window where a place in the sun can be seen', () => {
    const { layers, grounds, wn } = frame(true);
    expect(layers).toEqual([0, NEAR_LAYER]);
    expect(grounds).toBe(2);
    expect(wn).not.toEqual(NOWHERE);
  });

  it('have none elsewhere, nor read the last one drawn', () => {
    const { layers, grounds, wn } = frame(false);
    expect(layers).toEqual([0]);
    expect(grounds).toBe(0);
    expect(wn).toEqual(NOWHERE);
  });
});
