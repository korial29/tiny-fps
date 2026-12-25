import { describe, expect, it } from 'vitest';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { pads } from '../../ninja/pads';
import { expand } from '../../render/store';
import type { Pieces } from '../../render/store';
import { JOINT as J, mul, rest, solve } from '../../rig';
import type { Quat } from '../../rig';
import { bend } from './bend';
import type { Bend } from './bend';
import { bellAt } from './pose';
import { bell, bellN } from './shape';

const about = (x: number, y: number, z: number, a: number): Quat => {
  const s = Math.sin(a / 2) / Math.hypot(x, y, z);
  return [x * s, y * s, z * s, Math.cos(a / 2)];
};
/** The rest pose with the right arm raised forward by `a` (rad), as to a weapon. */
const raised = (a: number) => {
  const s = solve(rest());
  s.rot[J.ARM_R] = mul(about(1, 0, 0.3, a), s.rot[J.ARM_R]);
  return s;
};

describe("the marine's shoulder bell bent toward the arm", () => {
  it('lies as built with the arm down', () => {
    const { e } = bellAt(solve(rest()), 1);
    expect(e.angle).toBeCloseTo(0, 5);
    const [p, n] = bend([0.05, 0, 0.03], [1, 0, 0], e);
    [0.05, 0, 0.03, 1, 0, 0].forEach((v, i) => expect([...p, ...n][i]).toBeCloseTo(v, 4));
  });

  it.each([0, 0.024])('keeps its normals square to its bent face, pressed in by %s m', press => {
    const { e } = bellAt(raised(1), 1);
    const lag: Bend = { ...e, lag: [0.004, -0.01, 0.006], press };
    const at = (u: number, v: number) => bend(bell(u, v), bellN(u, v), lag);
    for (const u of [-0.8, -0.4, 0, 0.4]) {
      for (const v of [0.3, 0.5, 0.75]) {
        const [p, n] = at(u, v);
        for (const [q] of [at(u + 1e-4, v), at(u, v + 1e-4)]) {
          const d: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
          const cos = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / Math.hypot(...d);
          expect(Math.abs(cos)).toBeLessThan(0.02);
        }
      }
    }
  });

  it('is the same from the store as drawn whole', () => {
    for (const build of [0, 1]) {
      const [whole, stored]: number[][] = [[], []];
      const list: Pieces = [];
      const s = raised(1);
      pads(whole, s, build, [0.9, 0.2, 0.2], true);
      pads([], s, build, [0.9, 0.2, 0.2], true, undefined, false, list);
      list.forEach(d => expand(stored, d));
      expect(stored.length).toBe(whole.length);
      for (let i = 0; i < whole.length; i += STRIDE * 7) {
        for (let k = 0; k < 6; k++) {
          expect(stored[i + k]).toBeCloseTo(whole[i + k], 4);
        }
      }
    }
  });
});
