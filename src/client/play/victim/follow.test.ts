import { describe, expect, it } from 'vitest';
import { box, land } from '../../../../test/slope';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { FOLLOW } from './data';
import { createFollowCam } from './follow';

const DT = 1 / 60;
const at = (id: number, o: Partial<PlayerState> = {}) =>
  ({ ...STILL, id, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, ...o }) as PlayerState;
const DOWN = at(1, { down: 1 });
const AFTER = Math.ceil(FOLLOW.AFTER / DT) + 1;

const run = (world = land()) => {
  const cam = createFollowCam(world);
  return (n: number, me: PlayerState, killer: number | undefined, others: PlayerState[]) => {
    let last;
    for (let k = 0; k < n; k++) {
      last = cam.frame(me, killer, others, DT);
    }
    return last;
  };
};

describe('the killer watched while waiting (the user, 2026-12-23)', () => {
  it('shows the own fall first, then the killer from behind, and gives the eye back at the return', () => {
    const go = run();
    const foe = at(2, { x: 20, z: -30 });
    expect(go(AFTER - 5, DOWN, 2, [foe])).toBeUndefined();
    const s = go(10, DOWN, 2, [foe])!;
    // Yaw 0 looks toward -z: behind him is +z, and the view looks his way, a little down.
    expect(s.at[0]).toBeCloseTo(20);
    expect(s.at[2]).toBeCloseTo(-30 + FOLLOW.BACK);
    expect([s.yaw, s.k]).toEqual([0, 1]);
    expect(s.pitch).toBeLessThan(0);
    expect(go(1, at(1), 2, [foe])).toBeUndefined();
    // The next fall starts again from his own body.
    expect(go(1, DOWN, 2, [foe])).toBeUndefined();
  });

  it('goes with him, and holds where he was when he leaves', () => {
    const go = run();
    go(AFTER, DOWN, 2, [at(2)]);
    for (let k = 1; k <= 120; k++) {
      go(1, DOWN, 2, [at(2, { x: k * 0.1 })]);
    }
    const s = go(60, DOWN, 2, [at(2, { x: 12 })])!;
    expect(s.at[0]).toBeCloseTo(12, 1);
    expect(go(30, DOWN, 2, [])!.at).toEqual(s.at);
  });

  it('stays short of a wall behind him', () => {
    const go = run(land(() => 0, [box([-5, 0, 1.5], [5, 6, 2])]));
    expect(go(AFTER + 1, DOWN, 2, [at(2)])!.at[2]).toBeLessThan(1.5);
  });

  it('leaves a death with no killer alone', () => {
    expect(run()(600, DOWN, undefined, [at(2)])).toBeUndefined();
  });
});
