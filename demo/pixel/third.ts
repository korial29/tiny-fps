// Third person: the marine on a ground disc, an orthographic camera snapped to the texel grid.
import * as D from './data';
import type { Model } from './model';
import { IDENTITY, basis, dot } from './pipeline';
import type { Cam, Draw, Pipeline, V3 } from './pipeline';

export const createThird = (pipe: Pipeline, model: Model, scale: number) => {
  // Game pixels per metre: the marine keeps his size on screen whatever the scale.
  const ppm = (D.PPM * D.SCALE) / scale;
  const body = pipe.mesh();
  // The ground: a flat disc of 48 sides under his feet, in the game's vertex format.
  const ground = pipe.mesh();
  const disc: number[] = [];
  const g = D.GROUND;
  const rim = (k: number) => [Math.cos((k / 48) * Math.PI * 2), Math.sin((k / 48) * Math.PI * 2)];
  for (let i = 0; i < 48; i++) {
    for (const [x, z] of [[0, 0], rim(i), rim(i + 1)]) {
      disc.push(x * D.GROUND_R, 0, z * D.GROUND_R, 0, 1, 0, g[0], g[1], -1, g[2]);
    }
  }
  ground.upload(new Float32Array(disc), disc.length / 10);

  /** Draws him turned `spin` radians, seen from `yaw` round his front and `pitch` down. */
  return (spin: number, yaw: number, pitch: number) => {
    const { p } = model;
    const feet: V3 = [p.x, p.y, p.z];
    const target: V3 = [p.x, p.y + D.LOOK_AT, p.z];
    const { a, n } = model.verts();
    body.upload(a, n);
    const [c, s] = [Math.cos(spin), Math.sin(spin)];
    const turn = [c, 0, -s, 0, 1, 0, s, 0, c];
    // The camera looks at him from `yaw` round his front (-z), from above by `pitch`.
    const [r, u, f] = basis([
      Math.sin(yaw) * Math.cos(pitch),
      -Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    ]);
    // Snapped: the centre's place across the view moves by whole texels only, so a point fixed
    // in the world stays on the same texel while the camera follows; the remainder shifts the
    // upscaled picture by whole screen pixels.
    const [tx, ty] = [dot(target, r) * ppm, dot(target, u) * ppm];
    const [sx, sy] = [Math.round(tx), Math.round(ty)];
    const centre = [0, 1, 2].map(i => target[i] + (r[i] * (sx - tx) + u[i] * (sy - ty)) / ppm);
    const offset = feet.map((v, i) => v - centre[i]);
    const cam: Cam = {
      r,
      u,
      f,
      half: [pipe.W / 2 / ppm, pipe.H / 2 / ppm],
      shift: [Math.round((tx - sx) * scale), Math.round((ty - sy) * scale)],
      sun: D.SUN_DIR,
      sunAt: [offset[0], offset[1] + 0.9, offset[2]],
      box: D.SHADOW_BOX,
      bias: D.SHADOW_BIAS,
      depthRel: 0,
      fog: 0,
    };
    const draws: Draw[] = [
      { va: body, model: turn, offset, kind: 1, casts: true },
      // The ground does not turn with him.
      { va: ground, model: IDENTITY, offset, kind: 0.5, casts: false },
    ];
    pipe.render(cam, draws);
  };
};
