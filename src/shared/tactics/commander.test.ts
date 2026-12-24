import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../nav';
import { buying, command, owed } from './commander';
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

  it('gives mirrored orders on a mirrored field, whatever the points’ order', () => {
    // Highline's way: the points listed from red's approach (z 160) to blue's (z 40), the field
    // mirrored about z 100. Each side holds its approach and the middle, an enemy in both, its one
    // squad up nearer the middle than its approach.
    const red = command(
      0,
      [pt(160, 0), pt(100, 0), pt(40)],
      [man(1, 160), man(1, 100), man(0, 100)],
      [[0, 0, 125], undefined],
    );
    const blue = command(
      1,
      [pt(160), pt(100, 1), pt(40, 1)],
      [man(0, 40), man(0, 100), man(1, 100)],
      [[0, 0, 75], undefined],
    );
    // Both send it to the middle, the nearer of the two.
    expect(red).toEqual([1, undefined]);
    expect(blue).toEqual([1, undefined]);
  });

  it('holds the nearest point once every point is its own', () => {
    const points = [pt(100, 1), pt(50, 1), pt(0, 1)];
    expect(command(1, points, [], [[0, 0, 60]])).toEqual([1]);
  });
});

describe('the commander’s buys', () => {
  const prices = [80, 60, 110];

  it('owes each kind lost, the first lost first, less the squads come since', () => {
    expect(owed([], [])).toEqual([]);
    expect(owed([2, 1], [])).toEqual([2, 1]);
    expect(owed([2, 1], [1])).toEqual([2]);
    // Another kind in its place (its last squad's hurry) pays for the first lost.
    expect(owed([2, 1], [0])).toEqual([1]);
    expect(owed([1], [1, 1])).toEqual([]);
  });

  it('saves up for the kind it lost while it has squads', () => {
    expect(buying([2], 3, prices, 109)).toBeUndefined();
    expect(buying([2], 3, prices, 110)).toBe(2);
    expect(buying([], 3, prices, 500)).toBeUndefined();
    // Loading already, or no slot.
    expect(buying([2], 3, [80, 60, Infinity], 500)).toBeUndefined();
  });

  it('takes the dearest it can pay for with one squad left or none', () => {
    expect(buying([2], 1, prices, 59)).toBeUndefined();
    expect(buying([2], 1, prices, 60)).toBe(1);
    expect(buying([1], 1, prices, 500)).toBe(2);
    expect(buying([1], 0, prices, 90)).toBe(0);
    // It replaces: it never outgrows what it deployed.
    expect(buying([], 1, prices, 500)).toBeUndefined();
  });
});
