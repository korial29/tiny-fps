// Walking up Highline's stairs with the flak shotgun (the user, 2026-12-04): the camera eases over
// each step, and the gun used to aim from it, so its nose jumped at every stair.
import { expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { STILL, eyeHeight, move, spawn } from '../../shared/physics';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { sight } from '../combat';
import { createEffects } from '../play/effects';
import { createBody } from './create';

const world = build(MAPS.highline);
const DT = 1 / 60;
const YAW = Math.PI / 2;
const PITCH = -0.3;

it('keeps the flak muzzle within 1 cm a frame going up the stairs', () => {
  const body = createBody(world);
  const fx = createEffects();
  body.wear(0, [0.8, 0.6, 0.5] as never, false, false, false);
  let me = {
    ...STILL,
    ...spawn(1, world, 0, 0),
    id: 1,
    x: 77.5,
    y: 14.5,
    z: 229,
    yaw: YAW,
    pitch: PITCH,
    ground: true,
    flaked: true,
    mag: 2,
  } as PlayerState;
  const y0 = me.y;
  let prev: number[] | undefined;
  let worst = 0;
  for (let f = 0; f < 190; f++) {
    me = { ...me, flaked: true, mag: 2 };
    me = move(me, { seq: f, keys: KEY.FORWARD, yaw: YAW, pitch: PITCH } as never, world) ?? me;
    fx.update(me, KEY.FORWARD, DT);
    body.update(me, DT, 0);
    const eye: [number, number, number] = [me.x, me.y + eyeHeight(me), me.z];
    const cam: [number, number, number] = [eye[0], eye[1] + fx.dy, eye[2]];
    body.aim(sight(world, eye, YAW, PITCH, PITCH + fx.pitch).local, DT);
    body.pose(cam, YAW, PITCH);
    const m = body.muzzle();
    if (m && prev && f > 60) {
      worst = Math.max(worst, Math.hypot(...m.map((v, q) => v - prev![q])));
    }
    prev = m ? [...m] : undefined;
  }
  expect(me.y - y0).toBeGreaterThan(1);
  expect(worst).toBeLessThan(0.01);
});
