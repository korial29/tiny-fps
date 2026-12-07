import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { Verts } from '../verts';
import type { Pieces } from '../render/store';
import { animate } from './animate';
import { soldier } from './draw';
import type { Runner } from './types';

const DT = 1 / 60;
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A Hunter down `frames` frames, drawn close up: the pieces he puts on the GPU and whether any is a marine's skinned flesh. */
const drawn = (o: Partial<PlayerState> = {}, frames = 30) => {
  const book = new Map<number, Runner>();
  const looks = new Map([[1, { role: ROLE.HUNTER }]]);
  const alive: PlayerState = {
    ...STILL,
    ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1 },
  };
  const p = { ...alive, ...o };
  let list: Pieces = [];
  for (let i = 0; i < frames; i++) {
    animate(book, [p], DT, undefined, undefined, [], undefined, looks);
    list = [];
    soldier(new Verts(), book.get(1)!, [1, 1, 1], 3, false, true, list);
  }
  return { list, flesh: list.some(d => d.f), r: book.get(1)! };
};

describe('a Hunter maimed', () => {
  const living = drawn({ hp: 100 }, 2).list;
  const down = (o: Partial<PlayerState>) => drawn({ hp: 0, down: 120, ...o });

  it('is not turned into a marine by a lost limb', () => {
    for (const lost of [LIMB.HEAD, LIMB.BURST, LIMB.EATEN]) {
      const { list, flesh } = down({ lost });
      expect(list.length).toBeGreaterThan(0);
      expect(flesh).toBe(false);
    }
  });

  it('keeps his own pieces, less those of a burst or eaten body', () => {
    expect(living.length).toBeGreaterThan(0);
    for (const lost of [LIMB.BURST, LIMB.EATEN]) {
      const { list } = down({ lost });
      expect(list.length).toBeGreaterThan(0);
      expect(list.length).toBeLessThan(living.length + 4);
    }
    expect(down({ lost: LIMB.EATEN }).list.length).toBeLessThan(living.length);
  });

  it('is not turned into a marine by a shred', () => {
    const { list, flesh } = down({ lost: LIMB.ARM_L, shred: true });
    expect(list.length).toBeGreaterThan(0);
    expect(flesh).toBe(false);
  });

  it('keeps his head piece, away from the body, when it is cut off', () => {
    const { list, r } = down({ lost: LIMB.HEAD });
    const whole = down({}).list;
    // Not one piece is missing for good: the head is drawn, where it fell, not where it was.
    expect(list.length).toBeGreaterThanOrEqual(whole.length - 3);
    const moved = list.filter(d => !whole.some(w => w.m === d.m && dist(w.t, d.t) < 0.05));
    expect(moved.length).toBeGreaterThan(0);
    expect(r.cut?.limb).toBe(LIMB.HEAD);
  });
});
