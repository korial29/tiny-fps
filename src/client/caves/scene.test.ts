// @vitest-environment jsdom
// A cinematic of the caves on the page (docs/CAVES.md "Scenes"): his look is held, only a new press of any
// key or button goes to the host, and he has his view back after it.
import { afterEach, describe, expect, it } from 'vitest';
import { cavesWorld } from '../../../test/caves';
import { cavesOf } from '../../shared/caves/state';
import type { CavesWire } from '../../shared/caves/state';
import { SCENE_TICKS } from '../../shared/caves/data';
import { TICK_HZ } from '../../shared/constants/core';
import { PART } from '../../shared/caves/types';
import type { SceneDef } from '../../shared/caves/types';
import { floorAt } from '../../shared/physics/collision';
import { KEY, MODE } from '../../shared/types';
import { build } from '../../shared/world';
import { UP } from './cast/host';
import { createStage } from './scene';
import type { Eye, Stage } from './scene';

const zone = { min: [0, 0, 0], max: [1, 1, 1] } satisfies SceneDef['on'];
const scenes: SceneDef[] = [
  { kind: 'latched', part: PART.TUNNELS, on: zone, path: [] },
  {
    kind: 'ceiling',
    part: PART.CRYSTALS,
    on: zone,
    path: [],
    camera: { at: [0, 2, 0], to: [0, 5, 5] },
  },
];
const press = (repeat = false) =>
  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', repeat }));

describe('a scene of the caves', () => {
  let stage: Stage | undefined;
  afterEach(() => stage?.destroy());
  const setUp = () => {
    const caves = cavesOf(cavesWorld({ scenes }))!;
    return { caves, stage: (stage = createStage(caves)) };
  };

  it('leaves his hands and his eyes alone without a camera', () => {
    const { caves, stage } = setUp();
    caves.scene = 0;
    const look = { yaw: 1, pitch: 0.5 };
    expect(stage.keys(KEY.FIRE, look)).toBe(KEY.FIRE);
    expect(look).toEqual({ yaw: 1, pitch: 0.5 });
  });

  it('holds his look in a cinematic, sends one press a key pressed, and gives the view back', () => {
    const { caves, stage } = setUp();
    const look = { yaw: 1, pitch: 0.5 };
    press();
    caves.scene = 1;
    // What he held or pressed before it does not skip it.
    expect(stage.keys(KEY.FORWARD | KEY.USE, look)).toBe(0);
    look.yaw = 3;
    press(true);
    expect(stage.keys(KEY.FORWARD, look)).toBe(0);
    expect(look.yaw).toBe(1);
    press();
    expect(stage.keys(0, look)).toBe(KEY.USE);
    expect(stage.keys(0, look)).toBe(0);
    document.dispatchEvent(new MouseEvent('mousedown'));
    expect(stage.keys(0, look)).toBe(KEY.USE);
    look.yaw = 2;
    caves.scene = -1;
    expect(stage.keys(KEY.FORWARD, look)).toBe(KEY.FORWARD);
    expect(look.yaw).toBe(1);
    look.yaw = 2;
    stage.keys(0, look);
    expect(look.yaw).toBe(2);
  });

  it('takes the view to the cinematic’s camera between its bars, on a clock with no jerk, and hands it back', () => {
    const def = cavesWorld({ scenes });
    const world = build(def);
    const caves = cavesOf(def)!;
    stage = createStage(caves);
    const own = () => ({ pov: [0, 2, 0], view: 1, pitch: 0.5, lens: { fov: 0, roll: 0 }, k: 0 });
    const frame = () => ({ ...own(), dt: 1 / 60, third: false }) as unknown as Eye;
    const now = (scene: number, t: number) => ({ scene, t }) as CavesWire;
    const bars = () => [...document.body.children].map(e => (e as HTMLElement).style.transform);
    expect(stage.look(frame(), now(-1, 0), world)).toBe(false);
    expect(bars()).toEqual([]);
    const seen: number[] = [];
    for (let i = 0; i < 60; i++) {
      const fr = frame();
      // The snapshots come one frame in three.
      expect(stage.look(fr, now(1, i - (i % 3)), world)).toBe(true);
      expect(fr.third).toBe(true);
      seen.push(fr.pov[0]);
    }
    expect(bars()).toEqual(['scaleY(1)', 'scaleY(1)']);
    const steps = seen.slice(1).map((x, i) => Math.abs(x - seen[i]));
    expect(Math.max(...steps)).toBeLessThan(0.02);
    const fr = frame();
    expect(stage.look(fr, now(-1, 0), world)).toBe(false);
    expect(fr).toMatchObject(own());
    expect(bars()).toEqual(['scaleY(0)', 'scaleY(0)']);
    stage.destroy();
    expect(bars()).toEqual([]);
  });

  it('stands him still in a cinematic that stopped him at a run or in the air', () => {
    const def = cavesWorld({ scenes });
    const world = build(def);
    stage = createStage(cavesOf(def)!);
    const running = { ...UP, id: 3, x: 0, y: 0, z: 0, vx: 5, vz: -4, dash: 6, rifled: true };
    const seen = (me: object) => {
      const fr = { dt: 1 / 60, me, lens: { fov: 0, roll: 0 }, k: 0 } as unknown as Eye;
      expect(stage!.look(fr, { scene: 1, t: 0 } as CavesWire, world)).toBe(true);
      return fr.me!;
    };
    expect(seen(running)).toMatchObject({ vx: 0, vz: 0, dash: 0, ground: true, rifled: true });
    const leapt = { ...running, y: 40, vy: 3, ground: false, mode: MODE.AIR };
    const me = seen(leapt);
    expect(me).toMatchObject({ vy: 0, ground: true, mode: MODE.GROUND });
    expect(me.y).toBe(floorAt(world, 0, 0, 40));
  });

  it('shows him going aboard till the ramp is shut, and lets the ship fly on under the end screen', () => {
    const def = {
      ...cavesWorld({
        scenes: [
          {
            kind: 'leave',
            part: PART.ASCENT,
            on: zone,
            path: [],
            camera: { at: [0, 2, 0], to: [0, 5, 5] },
          },
        ],
      }),
    };
    const world = build(def);
    stage = createStage(cavesOf(def)!);
    const me = { ...UP, id: 3 };
    const at = (t: number) => {
      const fr = { dt: 1 / 60, me, lens: { fov: 0, roll: 0 }, k: 0 } as unknown as Eye;
      expect(stage!.look(fr, { scene: 0, t } as CavesWire, world)).toBe(true);
      return fr;
    };
    const early = at(0);
    expect([early.k, early.me!.id, early.me === me]).toEqual([1, 3, false]);
    const late = at(2 * TICK_HZ);
    expect([late.k, late.me]).toEqual([0, me]);
    const end = SCENE_TICKS.leave;
    const yaws = [at(end), at(end), at(end)].map(fr => fr.view);
    expect(new Set(yaws).size).toBe(3);
  });
});
