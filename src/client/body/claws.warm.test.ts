import { expect, it, vi } from 'vitest';
import { EYE, TICK_HZ } from '../../shared/constants/core';
import { STILL } from '../../shared/physics';
import { through, warmSteps } from '../render/shots';
import { setLook } from '../survival/look';
import { arms } from '../weapons/kit';
import { createBody } from './create';
import type * as Shape from './hand-shape';

/** Hands built so far (body/hand-shape.ts): 14 for the xeno's own claws. */
let built = 0;
vi.mock('./hand-shape', async importOriginal => {
  const m = await importOriginal<typeof Shape>();
  return {
    ...m,
    shape: (...a: Parameters<typeof Shape.shape>) => {
      built++;
      return m.shape(...a);
    },
  };
});

// 2026-12-22: the hands the own claws are blended from take some 60 ms to build, once a page.
it('the own claws are built at load where one can be the xeno, none as he joins late or changes class', () => {
  const warm = vi.spyOn(arms, 'warmClaws');
  // Survival's people are all men: none there.
  setLook('survival');
  warmSteps().forEach(through);
  expect(warm).not.toHaveBeenCalled();
  setLook('ctf');
  const before = built;
  warmSteps().forEach(through);
  expect(warm).toHaveBeenCalledTimes(1);
  expect(built).toBeGreaterThan(before);

  const DT = 1 / TICK_HZ;
  const p = { ...STILL, id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true };
  const see = (body: ReturnType<typeof createBody>, frames: number) => {
    for (let i = 0; i < frames; i++) {
      body.update(p, DT);
      body.pose([0, EYE, 0], 0, 0);
      const out: number[] = [];
      body.draw(out, [0, EYE, 0], 0, 0, 0, [1, 0, 0]);
      expect(out.length).toBeGreaterThan(0);
    }
  };
  // Joins as the xeno.
  const late = createBody();
  late.wear(0, undefined, false, true);
  let ready = built;
  see(late, 5);
  expect(built).toBe(ready);
  // A marine who changes class in the match.
  const turned = createBody();
  turned.wear(0);
  see(turned, 5);
  turned.wear(0, undefined, false, true);
  ready = built;
  see(turned, 5);
  expect(built).toBe(ready);
}, 120_000);
