import { beforeAll, describe, expect, it } from 'vitest';
import { JOINT } from '../../rig';
import { clearance, nearest, pairsOf, partsOf, skinOf } from './clearance';
import { load } from './run';

describe('pose-report --clearance', () => {
  beforeAll(load);

  it("names the parts after the skin's joints and swings", () => {
    const parts = partsOf(skinOf('marine', 1));
    expect(parts.slice(0, Object.keys(JOINT).length)).toEqual(
      Object.keys(JOINT).map(k => k.toLowerCase()),
    );
    expect(parts.slice(-2)).toEqual(['swing_r', 'swing_l']);
    expect(() => pairsOf('chest:wing', 0, parts)).toThrow(/unknown part wing/);
  });

  // Frozen on master (2026-12-10): the marine crouched with his rifle bends his left elbow far
  // enough that the forearm's inner side sinks into the upper arm (the skinning's elbow fold),
  // while the upper arm hangs clear of the chest.
  it('fails a pair that interpenetrates and passes one that clears', () => {
    const parts = partsOf(skinOf('marine', 1));
    const [fold, side] = clearance(
      { role: 'marine', move: 'crouch', frames: 3 },
      pairsOf('forearm_l:arm_l,chest:arm_l', 0.005, parts),
    );
    expect(fold).toMatchObject({ a: 'forearm_l', b: 'arm_l', frame: 0, ok: false });
    expect(fold.least).toBeCloseTo(-0.0245, 3);
    expect(side).toMatchObject({ a: 'chest', b: 'arm_l', frame: 2, ok: true });
    expect(side.least).toBeCloseTo(0.0384, 3);
  });

  it("finds the nearest point's weights on a triangle, inside it, on an edge and at a corner", () => {
    // The triangle (0,0,0) (1,0,0) (0,1,0), then the point, three floats each.
    const P = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0.25, 0.25, 0.5];
    const w = new Float64Array(3);
    const at = (x: number, y: number, z: number) => {
      P.splice(9, 3, x, y, z);
      return [...nearest(P, 9, 0, 3, 6, w)].map(v => +v.toFixed(6));
    };
    expect(at(0.25, 0.25, 0.5)).toEqual([0.5, 0.25, 0.25]);
    expect(at(0.5, -1, 0)).toEqual([0.5, 0.5, 0]);
    expect(at(-1, -1, 3)).toEqual([1, 0, 0]);
    expect(at(2, 2, 0)).toEqual([0, 0.5, 0.5]);
  });
});
