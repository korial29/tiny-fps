// @vitest-environment jsdom
// The guards of `threat` as drawn (docs/CAVES.md "Scenes"): the room's own bodies, on their places from before it to after it,
// whom they look at, and what its shots have in them.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BLAST, GUARD, SCENE_TICKS } from '../../../shared/caves/data';
import { CAVES } from '../../../shared/caves/level';
import type { CavesWire } from '../../../shared/caves/state';
import { TICK_HZ } from '../../../shared/constants/core';
import { eyeHeight } from '../../../shared/physics';
import { KIND } from '../../../shared/survival/crawler/data';
import type { PlayerState } from '../../../shared/types';
import { build, ray } from '../../../shared/world';
import { STAND } from '../../guards/data/carry';
import { STAMP } from '../../guards/data/threat';
import { flat } from '../../guards/keys';
import { partOf, setParts } from '../../guards/stage';
import type { Vec3 } from '../../mesh';
import { load } from '../../pose/report/run';
import { yard } from '../../pose/report/yard';
import { JOINT as J, turn } from '../../rig';
import type { Runner } from '../../soldier/types';
import { castKin, setKin } from '../../survival/crawler/kin';
import { arms } from '../../weapons/kit';
import { loadCavesKit } from '../kit';
import { cavesOf } from '../../../shared/caves/state';
import { createStage } from '../scene';
import type { Eye } from '../scene';
import { GUARDS, HOST_LOOK, KIN, UP } from './host';
import { PLACES, createThreat, seenAt, standIns, threaten } from './threat';
import { CLOSE_UP, FACED } from './threat.data';

const DT = 1 / 60;
/** The guards' own part, without the blast before it (blast.test.ts). */
const END = (SCENE_TICKS.threat - BLAST) / TICK_HZ;

describe('the guards who bar his way', () => {
  beforeAll(async () => {
    await load();
    await loadCavesKit();
    castKin(KIN);
  }, 60000);
  afterAll(() => (castKin([]), setParts()));

  // The user, 2026-12-30: "the guard speaks looking aside, he must look at us". He had his eyes on one of his men.
  it('have their chief look into the camera as he speaks', () => {
    const book = new Map<number, Runner>();
    let off = 0;
    for (let t = 0; t < FACED - DT; t += DT) {
      const eye = seenAt(t).at;
      threaten(book, t, DT, yard, eye);
      const r = book.get(GUARDS[0])!;
      arms.soldier([], r, [1, 1, 1], 1, false, false);
      if (t > CLOSE_UP) {
        const face = turn(r.s!.rot[J.HEAD], [0, 0, -1]);
        const to = eye.map((v, i) => v - r.s!.pos[J.HEAD][i]) as Vec3;
        const cos = face.reduce((a, v, i) => a + v * to[i], 0) / Math.hypot(...to);
        off = Math.max(off, (Math.acos(Math.min(1, cos)) * 180) / Math.PI);
      }
    }
    expect(off).toBeLessThan(8);
  }, 60000);

  // The opening is nine metres wide: the shots follow where he was stopped in it.
  it.each([49, 53.5, 58])(
    'have him in the first shot and the last, face to face with the chief, from z %s',
    z => {
      const me = { ...UP, id: 1, x: 69.6, y: 35, z, yaw: 3 };
      const act = createThreat(yard);
      const world = build(CAVES);
      const off = (view: { at: Vec3; yaw: number }, [x, , y]: Vec3) => {
        const a = Math.atan2(view.at[0] - x, view.at[2] - y) - view.yaw;
        return Math.atan2(Math.sin(a), Math.cos(a));
      };
      const him: Vec3 = [me.x, me.y, z];
      for (let t = 0; t <= END; t += 0.1) {
        const view = act.view!(t, me);
        const his = act.self!(t, me);
        const shut = t >= CLOSE_UP && t < FACED;
        expect(!his).toBe(shut);
        // Well inside a frame that is 0.47 or more to a side there; nothing between it and the chief, but a man.
        expect(Math.abs(off(view, PLACES[0].at))).toBeLessThan(0.4);
        if (t < CLOSE_UP) {
          // All six, and he hides none of them; the camera is in the same open air as he is.
          const his = off(view, him);
          PLACES.forEach(({ at }) => {
            expect(Math.abs(off(view, at))).toBeLessThan(0.31);
            expect(Math.abs(off(view, at) - his)).toBeGreaterThan(0.09);
            // Nor does a rock (they are tall since 2026-12-31).
            const way = at.map((v, i) => v + (i === 1 ? 1.4 : 0) - view.at[i]) as Vec3;
            const d = Math.hypot(...way);
            expect(ray(world, view.at, way.map(v => v / d) as Vec3, d)).toBeGreaterThan(d - 0.6);
          });
          const back = [view.at[0] - me.x, view.at[1] - 36.6, view.at[2] - z] as Vec3;
          const gap = Math.hypot(...back);
          expect(
            ray(world, [me.x, 36.6, z], back.map(v => v / gap) as Vec3, gap + 0.4),
          ).toBeGreaterThan(gap + 0.3);
        }
        const to = PLACES[0].at.map((v, i) => v + (i === 1 ? 1.6 : 0) - view.at[i]) as Vec3;
        const far = Math.hypot(...to);
        expect(ray(world, view.at, to.map(v => v / far) as Vec3, far)).toBeGreaterThan(far - 0.6);
        if (his) {
          expect(Math.abs(off(view, him))).toBeLessThan(0.58);
          expect(off({ at: him, yaw: his.yaw }, PLACES[0].at)).toBeCloseTo(0, 5);
        }
      }
    },
  );
});

describe('the scene on the page', () => {
  beforeAll(async () => {
    await load();
    await loadCavesKit();
  }, 60000);
  afterAll(() => (setKin([]), setParts()));

  // The user, 2026-12-30: "the boss and the guards are not there when you arrive, they appear all at once in the cinematic".
  it('has the room’s own six play it, on their places and in their poses from the frame before it to the one after', () => {
    const world = build(CAVES);
    const stage = createStage(cavesOf(CAVES)!);
    const ids = GUARDS.map((_, i) => 20 + i);
    setKin(ids.map((id, i) => ({ id, kind: KIND.GUARD, ...(i ? {} : { chief: true }) })) as never);
    const men = standIns().map((p, i) => ({ ...p, id: ids[i] }));
    const me = { ...UP, id: 3, x: 69.6, y: 35, z: 53, yaw: -1.5 } as PlayerState;
    const book = new Map<number, Runner>();
    const looks = new Map(ids.map(id => [id, { role: 0, body: 0 }]));
    const { scenes } = CAVES.caves!;
    const on = scenes.findIndex(s => s.kind === 'threat');
    const { part } = scenes[on];
    const frame = (scene: number, t: number) => {
      const fr = {
        ...{ dt: DT, me, pov: [me.x, me.y + eyeHeight(me), me.z], view: 0, pitch: 0, k: 0 },
        ...{ lens: { fov: 0, roll: 0 }, visible: men },
      } as unknown as Eye;
      stage.look(fr, { scene, t, part } as CavesWire, world);
      expect(fr.visible).toBe(men);
      const v: number[] = [];
      stage.draw({ v, pieces: [], eye: fr.pov, dt: DT, others: men } as never);
      // No doubles: nothing but the rockfall's dust, on the painted layer.
      expect(v.filter((c, i) => i % 10 === 8 && c !== -2)).toHaveLength(0);
      arms.animate(book, men, DT, world, undefined, [], undefined, looks);
      return ids.map(id => {
        const r = book.get(id)!;
        arms.soldier([], r, [1, 1, 1], 1, false, false);
        return {
          pos: r.s!.pos.map(p => [...p]),
          row: [...r.bearing!.v],
          head: [...r.s!.rot[J.HEAD]],
        };
      });
    };
    let last = Array.from({ length: 90 }, () => frame(-1, 0)).at(-1)!;
    ids.forEach(id => expect(partOf(id)!.power).toBe(0));
    let most = 0;
    const step = (now: typeof last) => {
      now.forEach(({ pos, row }, i) => {
        most = Math.max(
          most,
          ...pos.map((p, j) => Math.hypot(...p.map((c, k) => c - last[i].pos[j][k]))),
        );
        // His feet are where the room has him.
        expect(Math.hypot(pos[J.PELVIS][0] - men[i].x, pos[J.PELVIS][2] - men[i].z)).toBeLessThan(
          0.45,
        );
        expect(row).toHaveLength(flat(STAND).length);
      });
      last = now;
    };
    for (let k = 1; k < SCENE_TICKS.threat; k++) {
      step(frame(on, k));
    }
    ids.forEach(id => expect(partOf(id)!.power).toBe(1));
    for (let k = 0; k < 30; k++) {
      step(frame(-1, 0));
      ids.forEach(id => expect(partOf(id)).toBeUndefined());
    }
    // The fastest hand, as a point comes down.
    expect(most).toBeLessThan(0.16);
    // On guard, as the fight has them.
    const stood = flat(STAND);
    last.forEach(({ row }) =>
      row.forEach((v, j) => expect(Math.abs(v - stood[j])).toBeLessThan(j < 3 ? 0.06 : 9)),
    );
    stage.destroy();
  }, 120000);

  it('has them back in their guard in a moment when it is skipped, their blades lit', () => {
    castKin(KIN);
    const book = new Map<number, Runner>();
    for (let t = 0; t < STAMP + 1; t += DT) {
      threaten(book, t, DT, yard, seenAt(t).at);
    }
    const men = standIns();
    const looks = new Map(GUARDS.map(id => [id, { ...HOST_LOOK, role: GUARD.role }]));
    setParts();
    let was = GUARDS.map(id => [...book.get(id)!.bearing!.v]);
    for (let k = 0; k < 30; k++) {
      arms.animate(book, men, DT, yard, undefined, [], undefined, looks);
      const now = GUARDS.map(id => [...book.get(id)!.bearing!.v]);
      // Degrees and metres a frame: no jump.
      now.forEach((row, i) =>
        row.forEach((v, j) => expect(Math.abs(v - was[i][j])).toBeLessThan(16)),
      );
      was = now;
    }
    castKin([]);
  });
});
