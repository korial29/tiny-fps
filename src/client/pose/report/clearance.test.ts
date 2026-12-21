import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec3 } from '../../mesh';
import { cross, dot, sub, unit } from '../../mesh';
import { JOINT as J, JOINT, axis, mul, turn } from '../../rig';
import type { Solved } from './angles';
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
    expect(side).toMatchObject({ a: 'chest', b: 'arm_l', frame: 0, ok: true });
    expect(side.least).toBeCloseTo(0.1057, 3);
  });

  // The xenomorph's arm and chest are both tied to the collarbone: the arm's root under the
  // shoulder's cap, blended through it, read 4.3 cm deep at idle's frame 70 (hidden on the
  // picture) until the skin blended through a third joint was left out (bridges()).
  it('leaves out the skin two parts blend through a third joint', () => {
    const [left, right] = clearance(
      { role: 'xeno', move: 'idle', frames: 71, plain: true },
      pairsOf('chest:arm_l,chest:arm_r', 0, partsOf(skinOf('xeno', 1))),
    );
    // The deltoid's ball sits in the trunk as in a socket: that hidden root is left out too
    // (rooted(), 2026-12-13). The 0.0057 pinned before was on the socket's rim, the flank's row
    // under the ball; what is left in the open is farther.
    expect(left.ok).toBe(true);
    expect(left.least).toBeCloseTo(0.0124, 3);
    expect(right.ok).toBe(true);
    // 0.0246 before 2026-12-13: the obliques (xeno/abs.ts) are the trunk's skin's now.
    expect(right.least).toBeCloseTo(0.0206, 3);
  });

  // The left upper arm swung in across the chest, its elbow 12 cm in front of the chest joint,
  // the forearm and the hand carried with it: the biceps sinks into the left pec. The check must
  // fail it on both skins, whatever the shoulder's blend leaves out.
  const across = (pose: Solved): Solved => {
    const [pos, rot] = [pose.pos.slice(), pose.rot.slice()];
    const shoulder = pos[J.ARM_L];
    const ahead = turn(rot[J.CHEST], [0, 0, -1]);
    const target = pos[J.CHEST].map((v, i) => v + ahead[i] * 0.12) as Vec3;
    const [from, to] = [unit(sub(pos[J.FOREARM_L], shoulder)), unit(sub(target, shoulder))];
    const q = axis(unit(cross(from, to)), Math.acos(Math.min(1, dot(from, to))));
    for (const j of [J.ARM_L, J.FOREARM_L, J.HAND_L]) {
      const d = turn(q, sub(pos[j], shoulder));
      pos[j] = [shoulder[0] + d[0], shoulder[1] + d[1], shoulder[2] + d[2]];
      rot[j] = mul(q, rot[j]);
    }
    return { pos, rot };
  };

  it.each([
    ['marine', 'crouch'],
    ['xeno', 'idle'],
  ])("fails the %s's upper arm forced into its pec", (role, move) => {
    const [pec] = clearance(
      { role, move, frames: 2 },
      pairsOf('chest:arm_l', 0.005, partsOf(skinOf(role, 1))),
      1,
      across,
    );
    expect(pec.ok).toBe(false);
  });
});
