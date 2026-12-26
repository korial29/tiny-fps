import { describe, expect, it } from 'vitest';
import { axes } from '../gun/reload';
import { JOINT as J, axis, rest, solve } from '../rig';
import { fallen, letFall } from './loose';

describe('a gun out of a dying hand', () => {
  const s = solve(rest([3, 0, 2]));
  s.rot[J.HAND_R] = axis([1, 0, 0], 1.3);

  it('leaves from the hand and lies on its side on the floor', () => {
    const l = letFall(s);
    const from = fallen(s, l, 0);
    from.pos[J.HAND_R].forEach((x, i) => expect(x).toBeCloseTo(s.pos[J.HAND_R][i], 6));
    const lying = fallen(s, { ...l, t: 2 }, 0);
    expect(lying.pos[J.HAND_R][1]).toBeLessThan(0.25);
    expect(axes(lying.rot[J.HAND_R])[0][1]).toBeCloseTo(1, 5);
    // The body keeps its own hand.
    expect(s.pos[J.HAND_R]).toBe(l.pos);
  });

  it('never jumps', () => {
    const l = letFall(s);
    let was = fallen(s, l, 0).pos[J.HAND_R];
    for (let t = 1 / 60; t < 1.5; t += 1 / 60) {
      const at = fallen(s, { ...l, t }, 0).pos[J.HAND_R];
      expect(Math.hypot(...at.map((x, i) => x - was[i]))).toBeLessThan(0.12);
      was = at;
    }
  });
});
