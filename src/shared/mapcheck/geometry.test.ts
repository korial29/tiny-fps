import { describe, expect, it } from 'vitest';
import { PLAYER_R } from '../constants/core';
import type { Brush } from '../world';
import { brushGaps, cracks, mirrorLine, overlaps, pointGap, room } from './geometry';
import { missingRacks } from './racks';

const box = (min: Brush['min'], max: Brush['max']): Brush => ({ min, max, top: 0, side: 0 });

describe('the map checks', () => {
  it('counts an overlap by its depth, not two brushes that touch', () => {
    const a = box([0, 0, 0], [4, 4, 4]);
    expect(overlaps([a, box([4, 0, 0], [8, 4, 4])])).toEqual([]);
    const [o] = overlaps([a, box([3.5, 1, 1], [8, 4, 4])]);
    expect(o.i).toBe(0);
    expect(o.j).toBe(1);
    expect(o.m).toBeCloseTo(0.5, 9);
  });

  it('finds a crack narrower than a body, but not a wide one nor one a third brush fills', () => {
    const [a, b] = [box([0, 0, 0], [4, 4, 4]), box([4.3, 0, 0], [8, 4, 4])];
    expect(cracks([a, b]).map(c => [c.i, c.j, +c.m.toFixed(6)])).toEqual([[0, 1, 0.3]]);
    expect(cracks([a, box([4 + 2 * PLAYER_R + 0.2, 0, 0], [9, 4, 4])])).toEqual([]);
    expect(cracks([a, b, box([4, 0, 0], [4.3, 3, 4])])).toEqual([]);
  });

  it('leaves out the ghost brushes and the float-noise cracks when asked', () => {
    const g = (min: Brush['min'], max: Brush['max']): Brush => ({ ...box(min, max), ghost: true });
    const [a, b] = [box([0, 0, 0], [4, 4, 4]), g([3.5, 1, 1], [8, 4, 4])];
    expect(overlaps([a, b], 'solid')).toEqual([]);
    expect(overlaps([a, b])).toHaveLength(1);
    const [ga, gb] = [g([0, 0, 0], [4, 4, 4]), g([4.3, 0, 0], [8, 4, 4])];
    expect(cracks([ga, gb], 'solid')).toEqual([]);
    expect(cracks([ga, gb], 'ghost')).toHaveLength(1);
    expect(cracks([a, gb], 'solid')).toHaveLength(1);
    expect(cracks([a, gb], 'ghost')).toEqual([]);
    expect(cracks([a, box([4.002, 0, 0], [8, 4, 4])], 'solid', 0.01)).toEqual([]);
  });

  it('measures how far each brush and point is from the mirror image of the other half', () => {
    expect(
      mirrorLine({
        teams: [
          { base: [0, 0, 10], spawns: [] },
          { base: [0, 0, 30], spawns: [] },
        ],
      }),
    ).toBe(20);
    const near = box([0, 0, 2], [1, 1, 3]);
    expect(brushGaps([near, box([0, 0, 37], [1, 1, 38])], 40)).toEqual([0, 0]);
    expect(brushGaps([near, box([0, 0, 37.25], [1, 1, 38])], 40)).toEqual([0.25, 0.25]);
    expect(pointGap([[1, 0, 5]], [[1, 0, 35]], 40)).toBe(0);
    expect(pointGap([[1, 0, 5]], [[4, 0, 39]], 40)).toBe(5);
    expect(pointGap([], [], 40)).toBe(0);
    expect(pointGap([[1, 0, 5]], [], 40)).toBe(Infinity);
  });

  it("gives a body's room to the nearest wall in its height, the floor under it left out", () => {
    const floor = box([-10, -1, -10], [10, 0, 10]);
    expect(room([floor], [0, 0, 0])).toBe(Infinity);
    expect(room([floor, box([2, 0, -1], [3, 3, 1])], [0, 0, 0])).toBeCloseTo(2 - PLAYER_R, 9);
    expect(room([floor, box([-1, 0, -1], [3, 3, 1])], [0, 0, 0])).toBeCloseTo(-1 - PLAYER_R, 9);
    // Above the head: no wall.
    expect(room([floor, box([-1, 5, -1], [3, 6, 1])], [0, 0, 0])).toBe(Infinity);
  });

  it('names the racks a team lacks', () => {
    const team = { base: [0, 0, 0] as [number, number, number], spawns: [] };
    const full = {
      ...team,
      rack: [0, 0, 0],
      blade: [0, 0, 0],
      rail: [0, 0, 0],
      rifle: [0, 0, 0],
      flak: [0, 0, 0],
      rocket: [0, 0, 0],
    } as const;
    expect(missingRacks({ teams: [full as never, { ...full, flak: undefined } as never] })).toEqual(
      ['team 1: flak'],
    );
  });
});
