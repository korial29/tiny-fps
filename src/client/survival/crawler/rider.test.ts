import { describe, expect, it } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import * as store from '../../render/store';
import type { Quat } from '../../rig';
import { HUNTER_FIT, RIDE_BEAT, RIDE_STEPS } from './data';
import { grip } from './grip';
import { fitOf, rider, warmRider } from './rider';

const AT: Vec3 = [3, 1.6, -2];
const Q: Quat = [0.1, 0.3, -0.2, Math.sqrt(1 - 0.14)];

// 2026-12-13: built anew each frame, the riders of eight zombies took 8.6 ms a frame.
describe('the rider kept on the GPU', () => {
  it('builds nothing once warm, whatever the time, the place and the turn', () => {
    warmRider(HUNTER_FIT);
    const { filled } = store;
    const seen = new Set<number>();
    for (let i = 0; i < 600; i++) {
      const at: Vec3 = [i * 0.1, 1.6, 0];
      for (let lod = 0; lod < 3; lod++) {
        seen.add(rider(lod, at, i % 2 ? Q : store.ID, HUNTER_FIT, i / 60).m.first);
      }
    }
    expect(store.filled).toBe(filled);
    // It breathes: every step is shown in turn.
    expect(seen.size).toBe(RIDE_STEPS.reduce((a, b) => a + b));
  });

  // Not turned: the legs' few sides are rolled by the world's up, so on a tilted head a kept rider's lie
  // a little otherwise on the same legs.
  it('stands where the grip laid on the head would, at every step', () => {
    for (const fit of [fitOf(ROLE.MARINE, true), fitOf(ROLE.NINJA, true), HUNTER_FIT]) {
      for (let i = 0; i < RIDE_STEPS[1]; i++) {
        const now = i / RIDE_STEPS[1] / RIDE_BEAT;
        const want: number[] = [];
        const head = { eye: AT, yaw: 0, pitch: 0, joint: [AT, store.ID] as [Vec3, Quat], fit };
        grip(want, 1, head, 1, now, true);
        const got: number[] = [];
        store.expand(got, rider(1, AT, store.ID, fit, now));
        expect(got.length).toBe(want.length);
        const off = want.reduce(
          (m, x, k) => (k % STRIDE < 6 ? Math.max(m, Math.abs(x - got[k])) : m),
          0,
        );
        expect(off).toBeLessThan(1e-5);
      }
    }
  });
});
