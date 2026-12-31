import { describe, expect, it } from 'vitest';
import { KIND } from '../../../shared/survival/crawler/data';
import type { PlayerInfo, PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { setKin } from '../crawler/kin';
import { createBursts } from './burst';

const st = (id: number, over: Partial<PlayerState> = {}) =>
  ({ id, x: id, y: 0, z: 0, down: 0, lock: 0, mode: 0, ...over }) as PlayerState;

describe('crawler bursts', () => {
  // The user, 2026-12-12, round 5: a crawler bursts as it dies, the one on a zombie too.
  it('bursts a crawler shot down and the one on a zombie, once, not one gone into a body', () => {
    setKin([
      { id: 1, kind: KIND.CRAWLER },
      { id: 2, kind: KIND.ZOMBIE, of: 5 },
      { id: 3, kind: KIND.CRAWLER },
    ] as PlayerInfo[]);
    const b = createBursts();
    const at: Vec3[] = [];
    const heads = new Map([[2, [[2, 1.7, 0] as Vec3] as const]]);
    b.frame([st(1), st(2), st(3, { lock: 100 }), st(4)], heads, a => at.push(a));
    expect(at).toEqual([]);
    b.frame(
      [st(1, { down: 9 }), st(2, { down: 9 }), st(3, { down: 9 }), st(4, { down: 9 })],
      heads,
      a => at.push(a),
    );
    expect(at).toHaveLength(2);
    expect(at[0][0]).toBe(1);
    expect(at[1]).toEqual([2, 1.8, 0]);
    b.frame([st(1, { down: 8 }), st(2, { down: 8 })], heads, a => at.push(a));
    expect(at).toHaveLength(2);
    setKin([]);
  });

  it('bursts nothing off a guard of the caves put down', () => {
    setKin([{ id: 2, kind: KIND.GUARD } as PlayerInfo]);
    const b = createBursts();
    const at: Vec3[] = [];
    b.frame([st(2)], new Map(), a => at.push(a));
    b.frame([st(2, { down: 9 })], new Map(), a => at.push(a));
    expect(at).toEqual([]);
    setKin([]);
  });

  it('bursts the one on a zombie executed, whose lock is no latch', () => {
    setKin([{ id: 2, kind: KIND.ZOMBIE, of: 5 } as PlayerInfo]);
    const b = createBursts();
    const at: Vec3[] = [];
    b.frame([st(2, { lock: 1, exec: 2 })], new Map(), a => at.push(a));
    b.frame([st(2, { down: 9 })], new Map(), a => at.push(a));
    expect(at).toHaveLength(1);
    setKin([]);
  });
});
