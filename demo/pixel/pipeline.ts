// The pixel pipeline: the sun's shadow map, a low-res G-buffer seen by an orthographic camera
// snapped to the texel grid, the post pass at low res and the nearest-neighbour upscale.
import * as D from './data';
import { depthTexture, framebuffer, program, texture, vertexArray } from './gl';
import { BLIT_FS, EMPTY_FS, GBUF_FS, GBUF_VS, POST_FS, QUAD_VS, SHADOW_VS } from './shaders';

type V3 = [number, number, number];
const norm = (v: number[]): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Right, up and forward of a camera looking along `f` (y up). */
const basis = (f: V3): [V3, V3, V3] => {
  const r = norm(cross(f, [0, 1, 0]));
  return [r, cross(r, f), f];
};

export interface Settings {
  scale: number;
  bands: number;
  outline: boolean;
  palette: boolean;
  ppm: number;
  /** 0 the picture, 1 the view normals, 2 the edges. */
  debug: number;
}

export const createPipeline = (canvas: HTMLCanvasElement, o: Settings) => {
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true })!;
  if (!gl.getExtension('EXT_color_buffer_float')) {
    throw new Error('EXT_color_buffer_float missing');
  }
  const [W, H] = [Math.floor(canvas.width / o.scale), Math.floor(canvas.height / o.scale)];
  const shadowP = program(gl, SHADOW_VS, EMPTY_FS);
  const gbufP = program(gl, GBUF_VS, GBUF_FS);
  const postP = program(gl, QUAD_VS, POST_FS);
  const blitP = program(gl, QUAD_VS, BLIT_FS);

  const shadowTex = depthTexture(gl, D.SHADOW_SIZE, D.SHADOW_SIZE, true);
  const shadowFb = framebuffer(gl, [], shadowTex);
  const albedo = texture(gl, W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
  const normal = texture(gl, W, H, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
  const depth = texture(gl, W, H, gl.RGBA32F, gl.RGBA, gl.FLOAT);
  const zbuf = depthTexture(gl, W, H, false);
  const gbufFb = framebuffer(gl, [albedo, normal, depth], zbuf);
  const image = texture(gl, W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
  const postFb = framebuffer(gl, [image]);

  const body = vertexArray(gl);
  // The ground: a flat disc of 48 sides under his feet, in the same vertex format.
  const ground = vertexArray(gl);
  const disc: number[] = [];
  const g = D.GROUND;
  const rim = (k: number) => [Math.cos((k / 48) * Math.PI * 2), Math.sin((k / 48) * Math.PI * 2)];
  for (let i = 0; i < 48; i++) {
    for (const [x, z] of [[0, 0], rim(i), rim(i + 1)]) {
      disc.push(x * D.GROUND_R, 0, z * D.GROUND_R, 0, 1, 0, g[0], g[1], -1, g[2]);
    }
  }
  ground.upload(new Float32Array(disc), disc.length / 10);

  const sun = norm(D.SUN_DIR);
  const sunBasis = basis([-sun[0], -sun[1], -sun[2]]);
  const sunAt: V3 = [0, 0.9, 0];

  /** Shared uniforms of the shadow and G-buffer passes. */
  const place = (u: (n: string) => WebGLUniformLocation | null, model: Float32Array) => {
    gl.uniformMatrix3fv(u('uModel'), false, model);
    gl.uniformMatrix3fv(u('uSun'), false, sunBasis.flat());
    gl.uniform3fv(u('uSunAt'), sunAt);
    gl.uniform1f(u('uBox'), D.SHADOW_BOX);
  };

  return {
    W,
    H,
    upload: (a: Float32Array, n: number) => body.upload(a, n),
    /**
     * Draws him with his feet at `feet` (world), turned `spin` radians, seen from `yaw` (radians
     * round from his front) and `pitch` down, the camera's centre on `target`.
     */
    render(feet: V3, target: V3, spin: number, yaw: number, pitch: number) {
      const [c, s] = [Math.cos(spin), Math.sin(spin)];
      const model = new Float32Array([c, 0, -s, 0, 1, 0, s, 0, c]);
      // The camera looks at him from `yaw` round his front (-z), from above by `pitch`.
      const f = norm([
        Math.sin(yaw) * Math.cos(pitch),
        -Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      ]);
      const [r, up] = basis(f);
      // Snapped: the centre's place across the view moves by whole texels only, so a point fixed
      // in the world stays on the same texel while the camera follows; the remainder shifts the
      // upscaled picture by whole screen pixels.
      const [tx, ty] = [dot(target, r) * o.ppm, dot(target, up) * o.ppm];
      const [sx, sy] = [Math.round(tx), Math.round(ty)];
      const centre = [0, 1, 2].map(i => target[i] + (r[i] * (sx - tx) + up[i] * (sy - ty)) / o.ppm);
      const shift = [Math.round((tx - sx) * o.scale), Math.round((ty - sy) * o.scale)];
      const offset = feet.map((v, i) => v - centre[i]);

      // 1. The sun's shadow map: his body only.
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb);
      gl.viewport(0, 0, D.SHADOW_SIZE, D.SHADOW_SIZE);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadowP.p);
      place(shadowP.u, model);
      gl.bindVertexArray(body.vao);
      gl.drawArrays(gl.TRIANGLES, 0, body.n);

      // 2. The G-buffer at low res.
      gl.bindFramebuffer(gl.FRAMEBUFFER, gbufFb);
      gl.viewport(0, 0, W, H);
      gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
      gl.clearBufferfv(gl.COLOR, 1, [0, 0, 1, 1]);
      gl.clearBufferfv(gl.COLOR, 2, [1e4, 0, 0, 1]);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const u = gbufP.u;
      gl.useProgram(gbufP.p);
      place(u, model);
      gl.uniform3fv(u('uOffset'), offset);
      gl.uniformMatrix3fv(u('uView'), false, [...r, ...up, -f[0], -f[1], -f[2]]);
      gl.uniform2f(u('uHalf'), W / 2 / o.ppm, H / 2 / o.ppm);
      gl.uniform1f(u('uBias'), D.SHADOW_BIAS);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, shadowTex);
      gl.uniform1i(u('uShadow'), 0);
      gl.uniform1f(u('uKind'), 1);
      gl.drawArrays(gl.TRIANGLES, 0, body.n);
      // The ground does not turn with him.
      gl.uniformMatrix3fv(u('uModel'), false, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
      gl.uniform1f(u('uKind'), 0.5);
      gl.bindVertexArray(ground.vao);
      gl.drawArrays(gl.TRIANGLES, 0, ground.n);
      gl.disable(gl.DEPTH_TEST);

      // 3. The post pass at low res.
      gl.bindFramebuffer(gl.FRAMEBUFFER, postFb);
      gl.useProgram(postP.p);
      const pu = postP.u;
      [albedo, normal, depth].forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
      gl.uniform1i(pu('uAlbedo'), 0);
      gl.uniform1i(pu('uNormal'), 1);
      gl.uniform1i(pu('uDepth'), 2);
      gl.uniform3f(pu('uSunDir'), dot(sun, r), dot(sun, up), -dot(sun, f));
      for (const [k, v] of [
        ['uSunCol', D.SUN],
        ['uSky', D.SKY],
        ['uBounce', D.BOUNCE],
        ['uShade', D.SHADE],
        ['uLight', D.LIGHT],
        ['uBack', D.BACK],
        ['uBias3', D.CREASE_BIAS],
      ] as const) {
        gl.uniform3fv(pu(k), v);
      }
      for (const [k, v] of [
        ['uBands', o.bands],
        ['uLift', D.BAND_LIFT],
        ['uOutline', +o.outline],
        ['uDepthStep', D.OUTLINE_DEPTH],
        ['uDark', D.OUTLINE_DARK],
        ['uSat', D.OUTLINE_SAT],
        ['uCreaseMin', D.CREASE_MIN],
        ['uCreaseLight', D.CREASE_LIGHT],
        ['uPalette', +o.palette],
        ['uHues', D.HUES],
        ['uSats', D.SATS],
        ['uValues', D.VALUES],
        ['uDebug', o.debug],
        ['uFacing', D.CREASE_FACING],
      ] as const) {
        gl.uniform1f(pu(k), v);
      }
      gl.bindVertexArray(null);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 4. Nearest-neighbour upscale to the canvas.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(blitP.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, image);
      gl.uniform1i(blitP.u('uImage'), 0);
      gl.uniform2fv(blitP.u('uShift'), shift);
      gl.uniform1f(blitP.u('uScale'), o.scale);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
};
