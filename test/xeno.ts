// Test helper: the xenomorph tests' pit, its walk on the ground and the player placed in it.
import { KITS, ROLE } from '../src/shared/kit';
import { STILL, move } from '../src/shared/physics';
import { TEX } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import { build } from '../src/shared/world';
import type { Brush } from '../src/shared/world';
import { duo } from './teams';

export const [MARINE, XENO] = [KITS[ROLE.MARINE], KITS[ROLE.XENO]];
type Vec3 = [number, number, number];
export const box = (min: Vec3, max: Vec3): Brush => ({ min, max, top: TEX.TILE, side: TEX.BRICK });
/** A ground at y = 0, a block 5 m high from x = 1 to 4 and z = -10 to 10, and far off a tower 30 m high. */
export const pit = build({
  brushes: [
    box([-100, -5, -100], [100, 0, 100]),
    box([1, 0, -10], [4, 5, 10]),
    box([-60, 0, -10], [-50, 30, 10]),
  ],
  teams: duo([[-20, 0, 50, 0]]),
  floor: -50,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
/** Yaws that look toward +x and -x. */
export const [EAST, WEST] = [(3 * Math.PI) / 2, Math.PI / 2];
export const at = (x: number, y: number, over: Partial<PlayerState> = {}): PlayerState => ({
  id: 0,
  x,
  y,
  z: 0,
  vy: 0,
  yaw: EAST,
  pitch: 0,
  ground: y == 0,
  ...STILL,
  ...over,
});
export const go = (p: PlayerState, keys: number, yaw = p.yaw, pitch = 0, kit = XENO) =>
  move(p, { seq: 0, keys, yaw, pitch }, pit, 0, [], kit);
