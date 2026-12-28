// @vitest-environment jsdom
// A cinematic of the caves on the page (docs/CAVES.md "Scenes"): his look is held, only a new press of any
// key or button goes to the host, and he has his view back after it.
import { afterEach, describe, expect, it } from 'vitest';
import { cavesWorld } from '../../../test/caves';
import { cavesOf } from '../../shared/caves/state';
import { PART } from '../../shared/caves/types';
import type { SceneDef } from '../../shared/caves/types';
import { KEY } from '../../shared/types';
import { createStage } from './scene';
import type { Stage } from './scene';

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
});
