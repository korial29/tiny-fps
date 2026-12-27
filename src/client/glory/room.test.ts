import { describe, expect, it } from 'vitest';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { ROOM } from './data';
import { roomIn, thrown } from './room';
import { KICK } from './kick/kick';
import { SKEWER } from './skewer/skewer';

/** A roof 20 m by 20 whose top is at 0, and what stands on it. */
const world = (...brushes: [number, number, number, number, number, number][]) =>
  build({
    brushes: [[-10, -1, -10, 10, 0, 10], ...brushes].map(([a, b, c, d, e, f]) => ({
      min: [a, b, c],
      max: [d, e, f],
    })),
  } as unknown as WorldDef);
/** From the middle of the roof toward -z. */
const g = { o: [0, 0, 0] as [number, number, number], yaw: 0 };

describe('the room a glory kill has to throw its foe', () => {
  it('is all of it on an open roof', () => {
    expect(roomIn(world())(g, 2.6)).toBe(1);
  });

  it('stops his whole length short of a wall', () => {
    const share = roomIn(world([-3, 0, -3.2, 3, 3, -3]))(g, 2.6);
    expect(share * 2.6).toBeCloseTo(3 - ROOM.length, 1);
  });

  it('stops short of the roof’s edge, of a step down and of a step up', () => {
    const near = { ...g, o: [0, 0, -8] as [number, number, number] };
    expect(roomIn(world())(near, 2.6) * 2.6).toBeLessThan(2 - ROOM.length + 0.01);
    expect(roomIn(world([-3, 0, -5, 3, 0.25, -2]))(g, 2.6) * 2.6).toBeLessThan(1.01);
  });

  it('is none against a wall, and never asked of a move that throws no one', () => {
    expect(roomIn(world([-3, 0, -0.9, 3, 3, -0.6]))(g, 2.6)).toBe(0);
    expect(thrown(KICK, g, () => 0)).toBe(1);
    expect(thrown(SKEWER, g, () => 0.4)).toBe(0.4);
  });
});
