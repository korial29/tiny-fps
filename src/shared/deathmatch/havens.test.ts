// Nobody comes in on a bound of the play area (the user, 2026-12-07: on Landfall he came back 40 m
// over the forest, on the top of its ghost solid): neither a deathmatch player nor a xenomorph.
import { describe, expect, it } from 'vitest';
import { EDGE } from '../beach/frame';
import { walked } from '../beach/ground';
import { MAPS } from '../maps';
import { lairsOf } from '../survival/lairs';
import { build } from '../world';
import type { Brush } from '../world';
import { havensOf } from './havens';

type Vec3 = [number, number, number];

/** The brushes whose top the point stands on. */
const under = (brushes: Brush[], [x, y, z]: Vec3): Brush[] =>
  brushes.filter(
    b =>
      Math.abs(b.max[1] - y) < 0.05 &&
      x >= b.min[0] &&
      x <= b.max[0] &&
      z >= b.min[2] &&
      z <= b.max[2],
  );

/** A wall closing the play area: unseen, no chain holds on it, 10 m or taller. */
const bound = (b: Brush): boolean =>
  !!b.sheer || (!!b.ghost && !!b.slick && b.max[1] - b.min[1] >= 10);

describe('where a body comes in', () => {
  for (const [key, def] of Object.entries(MAPS)) {
    it(`${key}: on no bound's top`, () => {
      const w = build(def);
      const bad = [...havensOf(w), ...lairsOf(w)].filter(p => under(def.brushes, p).some(bound));
      expect(bad).toEqual([]);
    });
  }

  it('landfall: on the ground, or on the wreck, the rocks and the islets west of the forest', () => {
    const def = MAPS.landfall;
    const w = build(def);
    const high = [...havensOf(w), ...lairsOf(w)].filter(([x, y, z]) => y - walked(x, z) > 3);
    expect(high.length).toBeGreaterThan(0);
    for (const p of high) {
      expect(p[0], `${p}`).toBeLessThan(EDGE.east);
      expect(under(def.brushes, p).length, `${p}`).toBeGreaterThan(0);
    }
  });
});
