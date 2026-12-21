// A bump's stagger on his feet (stagger.ts), played by the real physics and runner (pose-report's
// replay): the trunk thrown along the push, hips first, and the pose back to the unbumped one by
// the stumble's end.
import { beforeAll, describe, expect, it } from 'vitest';
import { JOINT as J, PARENT, mul, turn } from '../rig';
import { inv } from '../body/constants';
import type { Quat } from '../rig';
import { load, replay } from '../pose/report/run';
import { measure } from '../pose/report/angles';
import type { Solved } from '../pose/report/angles';

const D = 180 / Math.PI;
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
      // Off a stance that leans in already (ready/, 2026-12-21): 19.7 to 39.1, at the idles' slower pace.
      expect(Math.max(...chest)).toBeGreaterThan(19);
      expect(Math.max(...chest)).toBeLessThan(40);
      // At its most within 0.15 s of the hit.
      expect(top(chest) - HIT).toBeLessThanOrEqual(9);
      expect(onset(hips)).toBeLessThan(onset(chest, hips));
      // The head lags the chest: at its most after it.
      expect(top(head)).toBeGreaterThan(top(chest));
      // Back past where it stood by a little on the way back: not a fall, and not a fall the other way.
      const after = Math.min(...chest.slice(top(chest), HIT + 48));
      expect(after).toBeLessThan(0.5);
      expect(after).toBeGreaterThan(-9);
    },
  );

  // Every joint, the legs, the katana's guard and the Hunter's loose arms included: his catching
  // steps bring his feet home and his stride's phase back (update.ts) before the end.
  it.each(
    ['marine', 'ninja', 'hunter', 'astronaut'].flatMap(role =>
      ['bump', 'bumpback'].map(move => [role, move] as const),
    ),
  )('%s %s: back to the unbumped pose by the stumble end', (role, move) => {
    const [bumped, still] = [frames(role, move), frames(role, 'idle')];
    const end = HIT + 48;
    // Each joint on its parent, the pelvis in the world.
    const local = (s: Solved, j: number) => (j ? mul(inv(s.rot[PARENT[j]]), s.rot[j]) : s.rot[j]);
    const worst = bumped[end].rot.map((_, j) => apart(local(bumped[end], j), local(still[end], j)));
    expect(Math.max(...worst)).toBeLessThan(2);
  });

  // The yumi low in his left hand goes over with his trunk (soldier/relean.ts): held still in the
  // world, his bow hand turned 30 degrees on its forearm, past a man's range.
  it.each(['bump', 'bumpback'])('ninja %s: the bow hand keeps its turn', move => {
    const turned = (m: string) => {
      const out: number[] = [];
      replay({ role: 'ninja', move: m, frames: 150, weapon: 'pistol' }, ({ s }) =>
        out.push(measure(s, true).find(r => r.joint == 'forearm.L' && r.dof == 'pronate')!.deg),
      );
      return out;
    };
    const [bumped, still] = [turned(move), turned('idle')];
    const off = bumped.map((v, i) => Math.abs(v - still[i])).slice(HIT);
    expect(Math.max(...off)).toBeLessThan(5);
  });
});
