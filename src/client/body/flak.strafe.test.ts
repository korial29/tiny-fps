// A sidestep with the flak shotgun, first person (the user, 2026-12-02: stepping left, the right
// shoulder and the gun twisted): the gun hand stays on its grip, as when standing still.
import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { STILL, spawn } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { createBody } from './create';
import { JOINT as J } from '../rig';

const world = build(MAPS.highline);
const DT = 1 / 60;

/** The right hand over the eye after 60 frames moving at `vx`. */
const hand = (vx: number): number[] => {
  const body = createBody(world);
  body.wear(0, [0.8, 0.6, 0.5] as never, false, false, false);
  const me = {
    ...STILL,
    ...spawn(1, world, 0, 0),
    id: 1,
    flaked: true,
    ammo: -1,
    mag: 2,
    yaw: 0,
    vx,
  } as PlayerState;
  for (let i = 0; i < 60; i++) {
    me.x += vx * DT;
    body.update({ ...me, pitch: -0.1 }, DT, 0);
  }
  const eye: [number, number, number] = [me.x, me.y + 1.6, me.z];
  const s = body.pose(eye, me.yaw, -0.1)!;
  return [0, 1, 2].map(i => s.pos[J.HAND_R][i] - eye[i]);
};

describe('the flak shotgun on a sidestep, first person', () => {
  it('keeps the right hand on its grip, left or right, within 5 mm of standing still', () => {
    const still = hand(0);
    for (const vx of [-4, 4]) {
      const h = hand(vx);
      for (let i = 0; i < 3; i++) {
        expect(Math.abs(h[i] - still[i])).toBeLessThan(0.005);
      }
    }
  });

  it('does not jump when the direction changes, the look a little down: under 2 cm a frame', () => {
    // The gun was pushed out of the striding trunk, whose hips turn at each change: 20 cm a frame.
    const body = createBody(world);
    body.wear(0, [0.8, 0.6, 0.5] as never, false, false, false);
    const me = {
      ...STILL,
      ...spawn(1, world, 0, 0),
      id: 1,
      flaked: true,
      ammo: -1,
      mag: 2,
      yaw: 0,
    } as PlayerState;
    let [frame, worst] = [0, 0];
    let prev: number[] | undefined;
    for (const hold of [60, 40, 50]) {
      for (const [a, b] of [
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, 0],
      ]) {
        for (let i = 0; i < hold; i++) {
          const k = 1 - Math.exp(-10 * DT);
          me.vx += (a * 7 - me.vx) * k;
          me.vz += (b * 7 - me.vz) * k;
          me.x += me.vx * DT;
          me.z += me.vz * DT;
          if (Math.abs(me.x) > 3 || Math.abs(me.z) > 3) {
            me.x = me.z = 0;
          }
          body.update({ ...me, pitch: -0.3 }, DT, 0);
          const eye: [number, number, number] = [me.x, me.y + 1.6, me.z];
          const s = body.pose(eye, 0, -0.3);
          if (++frame < 60 || !s) {
            continue;
          }
          const h = [0, 1, 2].map(q => s.pos[J.HAND_R][q] - eye[q]);
          if (prev) {
            worst = Math.max(worst, Math.hypot(...h.map((v, q) => v - prev![q])));
          }
          prev = h;
        }
      }
    }
    expect(prev).toBeDefined();
    expect(worst).toBeLessThan(0.02);
  });
});
