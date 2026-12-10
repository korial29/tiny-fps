import { describe, expect, it } from 'vitest';
import { nearest } from './triangle';

/** The weights nearest() gives the point (x, y, z) on the triangle (0,0,0) (1,0,0) (0,1,0). */
const on = (x: number, y: number, z: number) =>
  [...nearest([0, 0, 0, 1, 0, 0, 0, 1, 0, x, y, z], 9, 0, 3, 6, new Float64Array(3))].map(
    v => +v.toFixed(6),
  );

describe('nearest', () => {
  it('projects a point over the face onto it', () => {
    expect(on(0.25, 0.25, 0.5)).toEqual([0.5, 0.25, 0.25]);
  });
  it('projects a point behind the plane onto the face the same way', () => {
    expect(on(0.25, 0.25, -0.5)).toEqual([0.5, 0.25, 0.25]);
  });
  it('clamps a point beside an edge onto that edge', () => {
    expect(on(0.5, -1, 0)).toEqual([0.5, 0.5, 0]);
    expect(on(-1, 0.5, 0.2)).toEqual([0.5, 0, 0.5]);
    expect(on(2, 2, 0)).toEqual([0, 0.5, 0.5]);
  });
  it('clamps a point past a corner onto the vertex', () => {
    expect(on(-1, -1, 3)).toEqual([1, 0, 0]);
    expect(on(3, -0.5, 0)).toEqual([0, 1, 0]);
    expect(on(-0.5, 3, -1)).toEqual([0, 0, 1]);
  });
});
