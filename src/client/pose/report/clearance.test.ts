import { beforeAll, describe, expect, it } from 'vitest';
import { JOINT } from '../../rig';
import { clearance, pairsOf, partsOf, skinOf } from './clearance';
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
});
