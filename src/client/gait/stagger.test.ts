// A bump's stagger on his feet (stagger.ts), played by the real physics and runner (pose-report's
// replay): the trunk thrown along the push, hips first, and the pose back to the unbumped one by
// the stumble's end.
import { beforeAll, describe, expect, it } from 'vitest';
import { JOINT as J, PARENT, mul, turn } from '../rig';
import { inv } from '../body/constants';
import type { Quat } from '../rig';
import { load, replay } from '../pose/report/run';
import type { Solved } from '../pose/report/angles';

const D = 180 / Math.PI;
const TRUNK: number[] = [J.SPINE, J.CHEST, J.NECK, J.HEAD];
const UPPER: number[] = [
  ...TRUNK,
  J.CLAVICLE_L,
  J.CLAVICLE_R,
  J.ARM_L,
  J.ARM_R,
  J.FOREARM_L,
  J.FOREARM_R,
  J.HAND_L,
  J.HAND_R,
];
/** The tick the moves bump him at (moves.ts) and the frame (60 fps) that sees it. */
const HIT = 90;

/** Every frame's solved pose of the move. */
const frames = (role: string, move: string): Solved[] => {
  const out: Solved[] = [];
  replay({ role, move, frames: 150 }, ({ s }) =>
    out.push({ pos: s.pos.map(p => [...p]), rot: s.rot.map(q => [...q] as Quat) } as Solved),
  );
  return out;
};

/** Degrees between two rotations. */
const apart = (a: Quat, b: Quat) =>
  2 * D * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));

/** How far joint `j`'s up leans from `still`'s along the world way (x, z), degrees. */
const leanAlong = (s: Solved, still: Solved, j: number, [x, z]: [number, number]) => {
  const [u, v] = [turn(s.rot[j], [0, 1, 0]), turn(still.rot[j], [0, 1, 0])];
  return D * Math.asin(Math.max(-1, Math.min(1, (u[0] - v[0]) * x + (u[2] - v[2]) * z)));
};

describe('a bump staggers him on his feet', () => {
  beforeAll(load);

  it.each([
    ['marine', 'bump', [1, 0]],
    ['marine', 'bumpback', [0, -1]],
    ['ninja', 'bump', [1, 0]],
    ['hunter', 'bumpback', [0, -1]],
  ] as const)(
    '%s %s: the trunk leans 20-35 degrees along the push, hips first',
    (role, move, way) => {
      const [bumped, still] = [frames(role, move), frames(role, 'idle')];
      const lean = (j: number) =>
        bumped.map((s, i) => leanAlong(s, still[i], j, way as [number, number]));
      const [hips, chest, head] = [lean(J.PELVIS), lean(J.CHEST), lean(J.HEAD)];
      const top = (a: number[]) => a.indexOf(Math.max(...a));
      /**
       * The first frame a joint leans 2 degrees more than the one under it (the hips: than standing):
       * the hips start first, then the spine and the chest.
       */
      const onset = (a: number[], under?: number[]) =>
        a.findIndex((v, i) => v - (under?.[i] ?? 0) > 2);
      expect(Math.max(...chest)).toBeGreaterThan(20);
      expect(Math.max(...chest)).toBeLessThan(35);
      // At its most within 0.15 s of the hit.
      expect(top(chest) - HIT).toBeLessThanOrEqual(9);
      expect(onset(hips)).toBeLessThan(onset(chest, hips));
      // The head lags the chest: at its most after it.
      expect(top(head)).toBeGreaterThan(top(chest));
      // Back past where it stood by a little on the way back: not a fall, and not a fall the other way.
      const after = Math.min(...chest.slice(top(chest), HIT + 48));
      expect(after).toBeLessThan(0);
      expect(after).toBeGreaterThan(-8);
    },
  );

  // The ninja's arms hold the katana's guard from where his feet stand, which his catching steps
  // moved: only his trunk and head are compared.
  it.each([
    ['marine', 'bump', true],
    ['marine', 'bumpback', true],
    ['ninja', 'bumpback', false],
    // The Hunter's loose arms settle on their own springs (hunter/motion.ts) after any steps.
    ['hunter', 'bump', false],
  ] as const)('%s %s: back to the unbumped pose by the stumble end', (role, move, arms) => {
    const [bumped, still] = [frames(role, move), frames(role, 'idle')];
    const end = HIT + 48;
    // Each joint of the trunk, the head and the arms on its parent; the legs and the hips stand
    // where his catching steps left his feet.
    const local = (s: Solved, j: number) => mul(inv(s.rot[PARENT[j]]), s.rot[j]);
    const worst = (arms ? UPPER : TRUNK).map(j =>
      apart(local(bumped[end], j), local(still[end], j)),
    );
    expect(Math.max(...worst)).toBeLessThan(2);
  });
});
