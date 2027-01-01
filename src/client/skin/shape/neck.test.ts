import { describe, expect, it } from 'vitest';
import { KIND } from '../../face/features';
import { JOINT as J } from '../../rig';
import { body } from '../pose';
import { JAW_END, faceOf, neckAt, on } from './neck.setup';

// The landing's leader turns his head 60 degrees from his chest as he speaks: on weights by height alone the
// jaw lagged 3 cm behind it and rolled over the neck (the user, 2027-01-01).
const TURNS = [
  [60, 0, 0],
  [-60, 0, 0],
  [60, 25, 0],
  [60, -25, 0],
  [60, 0, 15],
  [60, 0, -15],
];

describe.each([
  ['man', 0],
  ['woman', 1],
])('the head of the %s', (_, build) => {
  it.each([0, 1, 3])('has its face and jaw on the head joint alone, level %i', lod => {
    const s = body(lod, build);
    const face = [...s.w.keys()].filter(i => {
      const f = s.g[i] == KIND.HEAD && faceOf(s, i, build);
      return f && f.w >= 0.95 && f.aq < JAW_END;
    });
    expect(face.length).toBeGreaterThan(40);
    expect(Math.min(...face.map(i => on(s, i, J.HEAD)))).toBeGreaterThanOrEqual(0.98);
  });

  it.each([0, 1, 3])('turns with no fold nor roll at the jaw, level %i', lod => {
    for (const [yaw, up, tilt] of TURNS) {
      const m = neckAt(lod, build, yaw, up, tilt);
      const at = `${yaw} ${up} ${tilt}`;
      expect(m.flips, at).toBe(0);
      expect(m.least, at).toBeGreaterThan(0.3);
      expect(m.width, at).toBeGreaterThan(0.85);
      expect(m.past, at).toBeLessThan(0);
      expect(m.lag, at).toBeLessThan(0.001);
    }
  });
});
