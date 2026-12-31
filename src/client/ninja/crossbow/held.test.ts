import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CROSSBOW_COOL, CROSSBOW_RELOAD } from '../../../shared/crossbow/constants';
import { ID } from '../../render/store';
import type { Pieces } from '../../render/store';
import { kindOf } from '../../gun/kinds';
import { handOf, stepsOf, swapOf } from '../../gun/reload';
import { scratch } from '../../verts';
import type { Vec3 } from '../../mesh';
import type * as Held from './held';
import type { Drawn } from './held';
import { marked } from './marked';

/** Whether the crossbow's model has anything in it: each piece the yumi's here, whatever the sculptor makes of them. */
const shape = vi.hoisted(() => ({ on: true }));
vi.mock('./model', async original => {
  const { yumi } = await import('../bow');
  const box = () => (shape.on ? yumi(1) : []);
  return {
    ...(await original<object>()),
    crossbow: box,
    crossbowMag: box,
    quarrel: box,
    NOCK: [0, 0.05, -0.1],
    MUZZLE: [0, 0.05, -0.5],
  };
});

let { cockedOf, crossbowMouth, heldCrossbow } = {} as typeof Held;
// The classes are loaded before every file (test/classes.ts), with the model itself: read again, on this one.
beforeAll(async () => {
  vi.resetModules();
  ({ cockedOf, crossbowMouth, heldCrossbow } = await import('./held'));
});

const HAND: Vec3 = [0, 1, 0];
const ready = { tubes: 6, cool: 0, reload: 0 };
const drawn = (p: typeof ready, more?: Drawn) =>
  scratch(v => {
    heldCrossbow(v, HAND, ID, 1, p, 1, more);
    return v.length;
  });

describe('the crossbow in the ninja’s hands', () => {
  beforeEach(() => {
    shape.on = true;
  });

  it('is marked for a ninja alone, held as the rifle and swapped on its own time', () => {
    const p = { rocketed: true, reload: CROSSBOW_RELOAD / 2, ammo: 1 };
    expect(marked(p, false)).toBe(p);
    expect([kindOf(p), swapOf(p)]).toEqual([5, -1]);
    const his = marked(p, true);
    expect([kindOf(his), swapOf(his)]).toEqual([3, 0.5]);
    // Its place on the keys stays the launcher's.
    expect(handOf(his as never)).toBe(5);
    expect(marked({ rocketed: false }, true)).toEqual({ rocketed: false });
  });

  it('has its string back, a bolt on it, only loaded and past half the wait', () => {
    expect(cockedOf(ready)).toBe(true);
    expect(cockedOf({ ...ready, cool: CROSSBOW_COOL })).toBe(false);
    expect(cockedOf({ ...ready, cool: CROSSBOW_COOL / 2 })).toBe(true);
    expect(cockedOf({ ...ready, tubes: 0 })).toBe(false);
    expect(cockedOf({ ...ready, reload: 5 })).toBe(false);
    const box = drawn({ ...ready, tubes: 0 }) / 2;
    expect(box).toBeGreaterThan(0);
    // The body, the magazine and the bolt; the body and the magazine.
    expect(drawn(ready)).toBe(3 * box);
    expect(drawn({ ...ready, cool: CROSSBOW_COOL })).toBe(2 * box);
  });

  it('has no magazine through the middle of a reload but in the hand that brings it', () => {
    const p = { ...ready, tubes: 0, reload: 45 };
    const box = drawn(p) / 2;
    const { pulled = 0, brought } = stepsOf(3);
    const swap = (pulled + brought) / 2;
    expect(drawn(p, { swap })).toBe(box);
    const carry: [Vec3, Vec3[]] = [
      [0, 0.5, 0],
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    ];
    expect(drawn(p, { swap, carry })).toBe(2 * box);
  });

  it('keeps its body and its magazine on the GPU where there is a store', () => {
    const list: Pieces = [];
    heldCrossbow([] as never, HAND, ID, 1, { ...ready, tubes: 0 }, 1, { list });
    expect(list).toHaveLength(2);
  });

  it('draws nothing, and throws nothing, with an empty model', () => {
    shape.on = false;
    const list: Pieces = [];
    expect(drawn(ready)).toBe(0);
    expect(drawn(ready, { swap: 0.2, list })).toBe(0);
    expect(list).toHaveLength(0);
  });

  it('shoots from its muzzle, ahead of the grip', () => {
    const ax: Vec3[] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, -1],
    ];
    expect(crossbowMouth(HAND, ax)).toEqual([0, 1.05, -0.5]);
  });
});
