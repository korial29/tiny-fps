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
import { FACED, STOPS } from './threat.data';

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
});
