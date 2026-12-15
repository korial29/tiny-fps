// First person: the marine's own arms and rifle as the game draws them (body/, the renderer's
// `own`) and the Highline map round him (its scenery's vertices), seen through a perspective
// camera at his eye. Optionally the yaw and pitch snapped to whole low-res pixels (`snap=1`).
import { sceneryOf } from '../../src/client/render';
import type { Decor } from '../../src/client/render/scene';
import { arms } from '../../src/client/weapons/kit';
import { createSway } from '../../src/client/play/sway/sway';
import { STRIDE, basis as camBasis } from '../../src/client/mesh';
import { Verts } from '../../src/client/verts';
import { STILL, eyeHeight, spawn } from '../../src/shared/physics';
import { KITS, ROLE } from '../../src/shared/kit';
import { MODE } from '../../src/shared/types';
import type { PlayerState } from '../../src/shared/types';
import type { World } from '../../src/shared/world';
import * as D from './data';
import { IDENTITY } from './pipeline';
import type { Cam, Pipeline } from './pipeline';

/** Float32 vertices of `src` relative to `o` (float32 far from the origin loses millimetres). */
const relative = (src: ArrayLike<number>, n: number, o: number[], into?: Float32Array) => {
  const a = into && into.length >= n ? into : new Float32Array(n * 1.5);
  for (let i = 0; i < n; i += STRIDE) {
    for (let j = 0; j < STRIDE; j++) {
      a[i + j] = src[i + j] - (j < 3 ? o[j] : 0);
    }
  }
  return a;
};

export const createFirst = (world: World, decor: Decor, color: number[], aspect: number) => {
  const me: PlayerState = {
    ...STILL,
    ...spawn(2, world, 0, 0, KITS[ROLE.MARINE]),
    id: 2,
    yaw: D.FP_YAW,
    pitch: 0,
    ...{ vx: 0, vy: 0, vz: 0, ammo: 10, rifled: true, wield: false, railed: false, blade: false },
    ground: true,
    mode: MODE.GROUND,
  } as PlayerState;
  const body = arms.createBody(world);
  body.wear(0, undefined, false, false, false);
  const sway = createSway();
  const eye = [me.x, me.y + eyeHeight(me), me.z];
  // The map, once, relative to his eye.
  const v = sceneryOf(world, decor).v;
  const mapVerts = relative(v, v.length, eye);
  const out = new Verts();
  let f32: Float32Array | undefined;
  const state = { look: D.FP_YAW, pitch: D.FP_PITCH, hand: [0, 0, 0] as number[] };

  return {
    me,
    body,
    eye: eye as [number, number, number],
    state,
    /** Advances `dt` seconds, the look turned to `look`, `pitch`: his arms and their sway. */
    step(dt: number, look: number, pitch: number) {
      me.yaw = look;
      me.pitch = pitch;
      body.update(me, dt, 0, aspect);
      sway.update(dt, look, pitch);
      Object.assign(state, { look, pitch, hand: sway.hand });
    },
    /** A drawer of this view through `pipe` (one per scale), the look snapped with `snap`. */
    view(pipe: Pipeline, snap: boolean) {
      const map = pipe.mesh();
      map.upload(mapVerts, v.length / STRIDE);
      const arm = pipe.mesh();
      /** Radians a low-res pixel spans at the centre of the view. */
      const step = (2 * Math.tan((D.FP_FOV * Math.PI) / 360)) / pipe.H;
      return () => {
        const { hand } = state;
        let { look, pitch } = state;
        if (snap) {
          // The view turns by whole low-res pixels: the map's texels step instead of swimming.
          [look, pitch] = [Math.round(look / step) * step, Math.round(pitch / step) * step];
        }
        out.length = 0;
        // At the snapped look too: his arms stay still on the screen while the map steps.
        body.draw(out, eye as never, look + hand[0], pitch + hand[1], hand[2], color);
        f32 = relative(out.a, out.length, eye, f32);
        arm.upload(f32, out.length / STRIDE);
        // mesh.ts basis(): right, up, forward of the game's camera.
        const [r, u, f] = camBasis(look, pitch);
        const cam: Cam = {
          r: r as never,
          u: u as never,
          f: f as never,
          persp: { fov: (D.FP_FOV * Math.PI) / 180, near: 0.03, far: 400 },
          shift: [0, 0],
          sun: world.def.sun.dir,
          sunAt: [f[0] * D.FP_BOX * 0.8, 0, f[2] * D.FP_BOX * 0.8],
          box: D.FP_BOX,
          bias: D.FP_BIAS,
          depthRel: D.FP_DEPTH_REL,
          fog: D.FP_FOG,
        };
        pipe.render(cam, [
          { va: map, model: IDENTITY, offset: [0, 0, 0], kind: 0.8, casts: true },
          // His own arms cast nothing: the map's shadow box is too coarse for them.
          { va: arm, model: IDENTITY, offset: [0, 0, 0], kind: 1, casts: false },
        ]);
      };
    },
  };
};
