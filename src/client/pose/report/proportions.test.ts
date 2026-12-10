import { describe, expect, it } from 'vitest';
import { JOINTS, PARENT, REST } from '../../rig';
import type { Quat } from '../../rig';
import type { Solved } from './angles';
import { HEAD, check, lines, proportions } from './proportions';

/** The rest pose solved with no rotation: each joint at the sum of its ancestors' offsets. */
const rest = (): Solved => {
  const pos: [number, number, number][] = [];
  for (let j = 0; j < JOINTS; j++) {
    const p = PARENT[j] < 0 ? [0, 0, 0] : pos[PARENT[j]];
    pos.push([p[0] + REST[j][0], p[1] + REST[j][1], p[2] + REST[j][2]]);
  }
  return { pos, rot: pos.map((): Quat => [0, 0, 0, 1]) };
};

describe('proportions', () => {
  const m = proportions(rest(), 0, HEAD.human);
  it("reads the man's rest pose: crown at 1.803 m, thigh 0.44, shin 0.43", () => {
    expect(m.height).toBeCloseTo(1.803, 3);
    expect(m.thigh).toBeCloseTo(0.44, 6);
    expect(m.shin).toBeCloseTo(0.43, 6);
    expect(m.neck_angle).toBeCloseTo(0, 6);
    expect(m.height_head).toBeCloseTo(m.height / m.head, 9);
    expect(m.shoulder_w).toBeCloseTo(0.38, 6);
  });
  it("puts the man's shoulders over the chest's mid-depth, the arms down the sides", () => {
    expect(m.shoulder_fore).toBeCloseTo(0, 6);
    expect(m.shoulder_h).toBeCloseTo(81.53, 2);
    expect(m.arm_fore).toBeCloseTo(0, 6);
    expect(m.arm_tilt).toBeCloseTo(5.91, 2); // the arm splays out, not forward
  });
  it('measures from the ground it is given', () => {
    expect(proportions(rest(), 0.5, HEAD.human).height).toBeCloseTo(1.303, 3);
  });
  it('holds a measure to targets and says FAIL past the tolerance', () => {
    const c = check(m, { thigh: [0.44, 0.01], shin: [0.5, 0.01] });
    expect(c.map(x => x.ok)).toEqual([true, false]);
    expect(lines(m, c).filter(l => l.includes('FAIL'))).toHaveLength(1);
    expect(() => check(m, { nope: [1, 1] })).toThrow(/unknown measure/);
  });
});
