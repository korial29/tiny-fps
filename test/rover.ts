// Test helper: the rover tests' shared world, constants and input builder.
import { ROVER } from '../src/shared/rover/constants';
import { TEX } from '../src/shared/types';
import type { Input } from '../src/shared/types';
import { build } from '../src/shared/world';
import type { Spawn, World } from '../src/shared/world';
import { land } from './slope';
import { duo } from './teams';

export const { A, B, WR, L0, RB, BODY, BODY_H } = ROVER;
export const f32 = Math.fround;

/** A slab 200 m square with nothing round it, at full gravity: off its edge is the void. */
export const world = (rovers?: Spawn[]): World =>
  build({
    brushes: [{ min: [-100, -5, -100], max: [100, 0, 100], top: TEX.STONE, side: TEX.STONE }],
    teams: duo([[0, 0, 0, 0]]),
    floor: -20,
    sun: { dir: [0, 1, 0], color: [1, 1, 1] },
    sky: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    rovers,
  });
export const yard = world([
  [10, 0, 5, 0],
  [-30, 0, 40, Math.PI / 2],
]);
/** The moon's half gravity on flat ground. */
export const flat = land();
export const input = (keys: number, yaw = 0): Input => ({ seq: 0, keys, yaw, pitch: 0 });
/** The height the centre sits at on flat ground, on the moon: the springs give g / 4K under the load. */
export const REST = WR + L0 - 10 / (4 * ROVER.K);
