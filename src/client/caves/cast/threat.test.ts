// The guards of `threat` as drawn (docs/CAVES.md "Scenes"): whom they look at.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { load } from '../../pose/report/run';
import { yard } from '../../pose/report/yard';
import { JOINT as J, turn } from '../../rig';
import { arms } from '../../weapons/kit';
import type { Vec3 } from '../../mesh';
import type { Runner } from '../../soldier/types';
import { castKin } from '../../survival/crawler/kin';
import { loadCavesKit } from '../kit';
import { GUARDS, KIN } from './host';
import { seenAt, threaten } from './threat';
import { FACED, STOPS, WAYS } from './threat.data';
import { createThreat } from './threat';
import { SCENE_TICKS } from '../../../shared/caves/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { UP } from './host';

const DT = 1 / 60;

describe('the guards who bar his way', () => {
  beforeAll(async () => {
    await load();
    await loadCavesKit();
    castKin(KIN);
  }, 60000);
  afterAll(() => castKin([]));

  // The user, 2026-12-30: "the guard speaks looking aside, he must look at us". He had his eyes on one of his men.
  it('have their chief look into the camera as he speaks', () => {
    const book = new Map<number, Runner>();
    let off = 0;
    for (let t = 0; t < FACED - DT; t += DT) {
      const eye = seenAt(t).at;
      threaten(book, t, DT, yard, eye);
      const r = book.get(GUARDS[0])!;
      arms.soldier([], r, [1, 1, 1], 1, false, false);
      if (t > STOPS[0] + 0.3) {
        const face = turn(r.s!.rot[J.HEAD], [0, 0, -1]);
        const to = eye.map((v, i) => v - r.s!.pos[J.HEAD][i]) as Vec3;
        const cos = face.reduce((a, v, i) => a + v * to[i], 0) / Math.hypot(...to);
        off = Math.max(off, (Math.acos(Math.min(1, cos)) * 180) / Math.PI);
      }
    }
    expect(off).toBeLessThan(8);
  }, 60000);

  // The opening is nine metres wide: the shot follows where he was stopped in it.
  it.each([49, 53.5, 58])('have him before them in the last shot, face to face, from z %s', z => {
    const me = { ...UP, id: 1, x: 69.6, y: 35, z, yaw: 3 };
    const act = createThreat(yard);
    const [, x, , cz] = WAYS[0].at(-1)!;
    const off = (view: { at: Vec3; yaw: number }, to: [number, number]) => {
      const a = Math.atan2(view.at[0] - to[0], view.at[2] - to[1]) - view.yaw;
      return Math.atan2(Math.sin(a), Math.cos(a));
    };
    expect(act.self!(FACED - 0.1, me)).toBeUndefined();
    for (let t = FACED; t <= SCENE_TICKS.threat / TICK_HZ; t += 0.1) {
      const view = act.view!(t, me);
      // He on the left of it, the chief's back on its right, both in the frame.
      expect(off(view, [69.6, z])).toBeCloseTo(0.1, 2);
      expect(off(view, [x, cz])).toBeLessThan(-0.08);
      expect(off(view, [x, cz])).toBeGreaterThan(-0.4);
      const his = act.self!(t, me)!;
      expect(off({ at: [his.x, 0, his.z], yaw: his.yaw }, [x, cz])).toBeCloseTo(0, 5);
    }
  });
});
