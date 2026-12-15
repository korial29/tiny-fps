// The marine's vertices for the pixel pipeline: the game's own runner, animated by the game's
// animate() and drawn by soldier() on the CPU (no list of store pieces: every piece goes into the
// frame's vertices), in the renderer's vertex format (STRIDE floats: position, normal, c).
import { animate } from '../../src/client/soldier/animate';
import { soldier } from '../../src/client/soldier/draw';
import type { Runner } from '../../src/client/soldier/types';
import { Verts } from '../../src/client/verts';
import { STRIDE } from '../../src/client/mesh';
import { STILL, spawn } from '../../src/shared/physics';
import { KITS, ROLE } from '../../src/shared/kit';
import { MODE } from '../../src/shared/types';
import type { PlayerState } from '../../src/shared/types';
import type { World } from '../../src/shared/world';

export interface Model {
  /** The player as the game sees him: the game renderer of the split view draws the same one. */
  p: PlayerState;
  /** Advances his animation `dt` seconds. */
  step: (dt: number) => void;
  /** His vertices now, as float32, relative to his feet; `n` of them. */
  verts: () => { a: Float32Array; n: number };
}

export const ID = 2;

export const createModel = (
  world: World,
  color: number[],
  lod: number,
  run: number,
  overrides: Record<string, number | boolean>,
): Model => {
  // At a spawn point of the map, on its roof: the game's renderer looks for his floor there
  // (high over the map, as the turntable has him, its gait hangs his legs as in a fall).
  const p: PlayerState = {
    ...STILL,
    ...spawn(ID, world, 0, 0, KITS[ROLE.MARINE]),
    id: ID,
    yaw: 0,
    pitch: 0,
    // On his feet, his rifle in hand.
    ...{
      vx: 0,
      vy: 0,
      vz: -run,
      ammo: 10,
      rifled: true,
      wield: false,
      railed: false,
      blade: false,
    },
    ground: true,
    mode: MODE.GROUND,
    ...overrides,
  } as PlayerState;
  const book = new Map<number, Runner>();
  const looks = new Map([[ID, { role: ROLE.MARINE, body: 0 }]]);
  const builds = new Map([[ID, 0]]);
  const out = new Verts();
  let f32 = new Float32Array(0);
  const step = (dt: number) => {
    // He moves at his speed (on the spot, the gait's planted feet would fold his legs); the
    // camera follows him, snapped to the texel grid (pipeline.ts).
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    animate(book, [p], dt, world, undefined, [], builds, looks);
  };
  step(0);
  return {
    p,
    step,
    verts: () => {
      out.length = 0;
      soldier(out, book.get(ID)!, color, lod, !!world.def.helmets, !!world.def.armor);
      if (f32.length < out.length) {
        f32 = new Float32Array(out.length * 1.5);
      }
      // Relative to his feet: float32 far from the map's origin would lose a fraction of a millimetre.
      for (let i = 0; i < out.length; i += STRIDE) {
        f32[i] = out.a[i] - p.x;
        f32[i + 1] = out.a[i + 1] - p.y;
        f32[i + 2] = out.a[i + 2] - p.z;
        for (let j = 3; j < STRIDE; j++) {
          f32[i + j] = out.a[i + j];
        }
      }
      return { a: f32, n: out.length / STRIDE };
    },
  };
};
