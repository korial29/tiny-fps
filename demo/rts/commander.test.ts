import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../../src/shared/nav';
import { command, reinforcing } from './commander';
import type { Point, Runner } from './points';

const pt = (z: number, owner = -1): Point => ({ at: [0, 0, z], owner, bar: 0 });
const man = (team: number, z: number): Runner => ({ team, x: 0, y: 0, z, down: 0 });

describe('the enemy commander', () => {
  it('sends each squad to the nearest point it does not hold, one squad a point', () => {
    const points = [pt(100), pt(50), pt(0)];
    const centres: Vec3[] = [
      [0, 0, -10],
      [0, 0, -5],
      [0, 0, 10],
    ];
    expect(command(1, points, [], centres)).toEqual([2, 1, 0]);
  });

  it('sends the nearest squad back to a point of its own under attack', () => {
    const points = [pt(100), pt(50, 1), pt(0, 1)];
    const centres: (Vec3 | undefined)[] = [[0, 0, 90], [0, 0, 45], undefined];
    const out = command(1, points, [man(0, 50)], centres);
    expect(out).toEqual([0, 1, undefined]);
  });

  it('holds the nearest point once every point is its own', () => {
    const points = [pt(100, 1), pt(50, 1), pt(0, 1)];
    expect(command(1, points, [], [[0, 0, 60]])).toEqual([1]);
  });
});

describe('the commander’s reinforcements', () => {
  it('reinforces its weakest squad once it can pay, and saves up for it meanwhile', () => {
    const squads = [
      { up: 4, cost: Infinity },
      { up: 2, cost: 20 },
      { up: 0, cost: 40 },
    ];
    expect(reinforcing(squads, 39)).toBeUndefined();
    expect(reinforcing(squads, 40)).toBe(2);
    expect(reinforcing(squads.slice(0, 2), 20)).toBe(1);
    expect(reinforcing(squads.slice(0, 1), 100)).toBeUndefined();
  });
});
