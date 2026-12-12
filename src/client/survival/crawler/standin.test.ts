import { describe, expect, it } from 'vitest';
import { STILL } from '../../../shared/physics';
import { EYE } from '../../../shared/constants/core';
import { KIND } from '../../../shared/survival/crawler/data';
import type { PlayerState } from '../../../shared/types';
import { STRIDE } from '../../mesh';
import { kindOf, setKin, zombieOf } from './kin';
import { crawler } from './standin';

const at = (x: number, z: number, yaw = 0): PlayerState =>
  ({ ...STILL, id: 0, vy: 0, pitch: 0, ground: true, x, y: 0, z, yaw }) as PlayerState;
/** The highest and the mean place of the vertices drawn. */
const span = (v: number[]) => {
  const n = v.length / STRIDE;
  const ys = Array.from({ length: n }, (_, i) => v[i * STRIDE + 1]);
  const xs = Array.from({ length: n }, (_, i) => v[i * STRIDE]);
  const zs = Array.from({ length: n }, (_, i) => v[i * STRIDE + 2]);
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  return { top: Math.max(...ys), low: Math.min(...ys), x: mean(xs), z: mean(zs) };
};

describe('the crawler stand-in', () => {
  it('stands small on its legs, its feet on the ground', () => {
    const v: number[] = [];
    crawler(v, at(0, 0), 0, 1);
    const s = span(v);
    expect(v.length / STRIDE).toBeGreaterThan(100);
    expect(s.top).toBeLessThan(0.75);
    expect(s.low).toBeGreaterThan(-0.05);
  });

  it('sits on the face of the man it latched', () => {
    const v: number[] = [];
    const man = at(5, 2);
    crawler(v, at(5, 1.5), 0, 1, man);
    const s = span(v);
    expect(Math.hypot(s.x - 5, s.z - 2)).toBeLessThan(0.3);
    expect(s.top).toBeGreaterThan(EYE);
  });
});

describe('the crawlers and zombies of the roster', () => {
  it('tells a crawler, a zombie and its victim', () => {
    setKin([
      { id: 1, name: 'a', team: 0, color: '#fff' },
      { id: 4, name: 'Xeno', team: 1, color: '#f00', kind: KIND.CRAWLER },
      { id: 5, name: 'a (zombie)', team: 1, color: '#fff', kind: KIND.ZOMBIE, of: 1 },
    ]);
    expect([1, 4, 5].map(kindOf)).toEqual([0, KIND.CRAWLER, KIND.ZOMBIE]);
    expect(zombieOf(1)).toBe(5);
    expect(zombieOf(4)).toBeUndefined();
  });
});
