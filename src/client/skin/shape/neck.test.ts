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

// The man's jaw was too angular and prominent (the user, 2027-01-01): a box on the neck.
it('draws the lower face of the man in from his cheekbones to a jaw barely wider than the neck', () => {
  const s = body(3);
  /** From ahead, half his width at each height. */
  const rows = new Map<number, number>();
  for (let i = 0; i < s.w.length; i++) {
    const [x, y] = s.v.subarray(i * 6, i * 6 + 2);
    if (s.g[i] == KIND.HEAD && y > 1.585 && y < 1.69) {
      const k = Math.round(y * 1e4) / 1e4;
      rows.set(k, Math.max(rows.get(k) ?? 0, x));
    }
  }
  const line = [...rows].sort((a, b) => a[0] - b[0]);
  const wide = (from: number, to: number) =>
    Math.max(...line.filter(([y]) => y > from && y < to).map(([, x]) => x));
  // Square, it was 0.88 of them. Its line's rise is face.test.ts's.
  expect(wide(1.6, 1.612) / wide(1.66, 1.69)).toBeLessThan(0.86);
  expect(wide(1.6, 1.612)).toBeGreaterThan(wide(1.585, 1.598));
});
