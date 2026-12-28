import { describe, expect, it } from 'vitest';
import { PROPS } from '../../../../shared/fort/data';
import { FORT } from '../../../../shared/fort/level';
import { TEX } from '../../../../shared/types';
import { build } from '../../../../shared/world';
import { ROLE } from '../../../../shared/kit';
import { flats, relief } from '../../../emblem/relief';
import { STRIDE } from '../../../mesh';
import { palette } from '../../../render/level';
import { stuffOf } from '../../stuff';
import { pieceOf } from '../piece';
import { doorsOf, truck } from './lorry';

const LORRIES = PROPS.filter(({ kind }) => kind === 'truck');
const pal = palette(build(FORT));
const drawn = LORRIES.map(p => {
  const v: number[] = [];
  truck(v, stuffOf(v, pal), pieceOf(p));
  return { p, v };
});

describe('lorry', () => {
  it('stays on the box shots and players meet, but for a hook', () => {
    expect(drawn).toHaveLength(6);
    for (const { p, v } of drawn) {
      for (let i = 0; i < v.length; i += STRIDE) {
        for (const d of [0, 1, 2]) {
          expect(v[i + d]).toBeGreaterThan(p.box[2 * d] - 0.06);
          expect(v[i + d]).toBeLessThan(p.box[2 * d + 1] + 0.06);
        }
      }
    }
  });

  // The user, 2026-12-28: "a lorry made of stone bricks": the joints of TEX.PAINT and TEX.CONCRETE.
  it('has no jointed panel in its textures', () => {
    const tex = new Set(drawn[0].v.filter((_, i) => i % STRIDE === 8));
    expect([...tex].sort((a, b) => a - b)).toEqual(
      [TEX.WOOD, TEX.GLASS, TEX.STEEL, TEX.FABRIC, TEX.WALL].sort((a, b) => a - b),
    );
  });

  it('has a door for its emblem on each side, facing out', () => {
    for (const { p } of drawn) {
      const [a, b] = doorsOf(p);
      const across = a.out.map((n, d) => n * (a.at[d] - b.at[d]));
      expect(across[0] + across[1] + across[2]).toBeGreaterThan(2.2);
    }
  });

  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])('paints the emblem %i whole', role => {
    const span = (q: readonly { at: readonly (readonly number[])[] }[]) =>
      [0, 1].flatMap(d => {
        const c = q.flatMap(({ at }) => at.map(p => p[d]));
        return [Math.min(...c), Math.max(...c)];
      });
    const [flat, full] = [span(flats(role)), span(relief(role))];
    flat.forEach((x, i) => expect(Math.abs(x - full[i])).toBeLessThan(0.06));
  });
});
