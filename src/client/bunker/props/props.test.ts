import { describe, expect, it } from 'vitest';
import { BUNKER } from '../../../shared/beach';
import { MID } from '../../../shared/beach/constants';
import { STRIDE } from '../../mesh';
import { props } from './assembly';

describe('the bunker props', () => {
  it('lay no face on the concrete sides of the doorways (they z-fought: no culling, no depth bias)', () => {
    const { DOOR, W, SIDE, FLOOR } = BUNKER;
    const o: number[] = [];
    props(o);
    const flat: string[] = [];
    for (let i = 0; i + 3 * STRIDE <= o.length; i += 3 * STRIDE) {
      const v = [0, 1, 2].map(k => o.slice(i + k * STRIDE, i + k * STRIDE + 3));
      for (const x of DOOR) {
        if (!v.every(p => Math.abs(p[0] - x) < 1e-4)) {
          continue;
        }
        const inside = v.every(p => {
          const d = Math.abs(p[2] - MID);
          return (
            d >= W - 1e-4 && d <= SIDE[2] + 1e-4 && p[1] >= FLOOR - 1e-4 && p[1] <= FLOOR + 2.15
          );
        });
        if (inside) {
          flat.push(`x=${x} ${JSON.stringify(v)}`);
        }
      }
    }
    expect(flat).toEqual([]);
  });
});
