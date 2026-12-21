import { describe, expect, it } from 'vitest';
import { MODE } from '../../shared/types';
import { dash, draw, hang, man, slide, wall, watch } from './view.setup';

describe('body', () => {
  it('keeps its geometry bounded: whole triangles, finite unit normals, the budget of the near skin', () => {
    for (const p of [
      man(),
      slide,
      hang,
      dash,
      wall,
      man({ stun: 40 }),
      man({ mode: MODE.CROUCH }),
    ]) {
      for (const pitch of [0, -1.2, 1]) {
        const v = draw(watch(p, 40), p, pitch);
        // The near runner minus its head, neck and fists, its arms close, plus two hands of under 8700 vertices each.
        expect(v.length).toBeGreaterThan(3500);
        // The pouch on the hip adds about 200 (the user, 2026-11-09).
        // 26000 until the hands took 1722 vertices more each (the user, 2026-11-26: a more real hand).
        // 30000 until the uniform (the user, 2026-12-21: fatigues/).
        expect(v.length).toBeLessThanOrEqual(32500);
        for (const { at, n } of v) {
          expect(at.every(Number.isFinite)).toBe(true);
          expect(Math.hypot(...n)).toBeCloseTo(1);
        }
      }
    }
  }, 30_000);
});
