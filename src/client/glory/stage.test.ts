import { beforeAll, describe, expect, it } from 'vitest';
import { EXEC, GLORY_DASH } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { load } from '../pose/report/run';
import { rest, solve } from '../rig';
import type { Pose } from '../rig';
import { createGlory } from './glory';
import { force, MOVES } from './moves';
import { played, seen } from './played';
import type { Played } from './played';
import { stageOn } from './stage';

const player = (o: Partial<PlayerState>) =>
  ({ x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, pitch: 0, hits: 0, ...o }) as PlayerState;

/** Ticks the foe is still drawn running for once the lock is told: the others are drawn late. */
const LATE = 8;

/**
 * The two at the tick `e`, the foe ending at the middle, the killer `near` from him: `run` metres
 * short of it at the lock's start, across, up and along.
 */
const two = (e: number, near: number, wield: boolean, run: readonly number[]) => {
  const left = Math.max(1 - e / LATE, 0);
  const lock = EXEC.TICKS - e;
  const z = 2.1 + (near - 2.1) * Math.min(e / GLORY_DASH, 1);
  return {
    me: player({ id: 1, z, lock, foe: 2, exec: EXEC.KILLER, wield }),
    foe: player({
      ...{ id: 2, yaw: Math.PI, lock, foe: 1, exec: EXEC.VICTIM },
      ...{ x: run[0] * left, y: run[1] * left, z: run[2] * left },
    }),
  };
};
const body = (p: PlayerState): Pose => rest([p.x, p.y, p.z], p.yaw);

beforeAll(load);

describe.each(MOVES.map(m => [m.name, m] as const))(
  'the %s on a foe caught at a run',
  (_, move) => {
    const wield = !!move.with;
    const near = wield ? EXEC.REACH : EXEC.FIST;
    const hunter = !!move.with && !move.with.includes('katana');
    /** The killer's joints from outside, and his eye and his own joints, at the lock's tick `to`. */
    const at = (to: number, run: readonly number[]) => {
      force(move.name);
      try {
        const own = createGlory(() => hunter);
        let k: Played | undefined;
        let last = two(0, near, wield, run);
        for (let e = 0; e <= to; e++) {
          last = two(e, near, wield, run);
          const { me, foe } = last;
          k = played(
            ...([k, me, (id: number) => (id === 2 ? foe : me), 1 / 60] as const),
            ...([undefined, undefined, undefined, () => hunter] as const),
          );
          own.frame(me, [foe], 1 / 60);
          own.pins().forEach(([, pose]) => pose?.(body(foe)));
        }
        const { me } = last;
        const view = own.view({ at: [me.x, 1.6, me.z], yaw: 0, pitch: 0, roll: 0, fov: 75 });
        return [
          ...solve(seen(body(me), k!)).pos,
          ...solve(own.laid()!.pose(body(me))).pos,
          view.at,
        ].flat();
      } finally {
        force();
      }
    };
    it.each([
      ['across', [1.4, 0, 0]],
      ['away', [0.3, 0, 1]],
      ['in the air', [0.5, 1.2, 0.3]],
    ] as const)('meets him where he stops, running %s', (_way, run) => {
      for (const e of [30, 60, EXEC.TICKS - 1]) {
        const [still, moved] = [at(e, [0, 0, 0]), at(e, run)];
        const off = Math.max(...moved.map((c, i) => Math.abs(c - still[i])));
        expect(off).toBeLessThan(0.01);
      }
    });
  },
);

describe('the stage of a glory kill', () => {
  it('is the same object while nothing moves, and keeps its way with the two on one spot', () => {
    const was = stageOn({ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 0 });
    expect(stageOn({ x: 0, y: 0, z: 0.8 }, { x: 0, y: 0, z: 0 }, was)).toBe(was);
    expect(stageOn({ x: 0.1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, was)).toBe(was);
    expect(stageOn({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, was).yaw).toBeCloseTo(Math.PI / 2);
  });
});
