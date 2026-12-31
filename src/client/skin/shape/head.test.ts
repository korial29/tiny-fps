import { expect, it } from 'vitest';
import { LIMB } from '../../../shared/types';
import { EYE } from '../../face/features';
import { SHADE } from '../head';
import { body } from '../pose';

it.each([1, 3])("the eyes' sockets do not show on the back of the man's skull, level %i", lod => {
  const { v, t, c, c2, cm, l } = body(lod);
  const shaded = { front: 0, back: 0 };
  for (let k = 0; k < t.length; k++) {
    const [y, z] = [v[6 * t[k] + 1], v[6 * t[k] + 2]];
    if (
      l?.[Math.floor(k / 3)] === LIMB.HEAD &&
      Math.abs(y - EYE[1]) < 0.02 &&
      (c[k] === SHADE || (c2[k] === SHADE && cm[k] > 0))
    ) {
      shaded[z > 0.04 ? 'back' : 'front']++;
    }
  }
  expect(shaded.front).toBeGreaterThan(0);
  expect(shaded.back).toBe(0);
});
