// The pixel pipeline: the sun's shadow map, a low-res G-buffer (orthographic or perspective
// camera), the post pass at low res and the nearest-neighbour upscale. What it draws and from
// where come from third.ts (third person) and fp.ts (first person).
import { LAYERS, SIZE, textures } from '../../src/client/render/textures';
import * as D from './data';
import { depthTexture, framebuffer, program, texture, vertexArray } from './gl';
import { BLIT_FS, EMPTY_FS, GBUF_FS, GBUF_VS, POST_FS, QUAD_VS, SHADOW_VS } from './shaders';

export type V3 = [number, number, number];

export interface Settings {
  scale: number;
  bands: number;
  outline: boolean;
  palette: boolean;
  /** 0 the picture, 1 the view normals, 2 the edges. */
  debug: number;
  /** The crease threshold (data.ts CREASE_MIN, scaled with the pixel: creaseOf()). */
  crease: number;
}

/** Where the camera stands and how it sees; vertices are placed relative to it (Draw.offset). */
export interface Cam {
  /** Right, up and forward, world. */
  r: V3;
  u: V3;
  f: V3;
  /** Orthographic: the view's half width and height, metres. */
  half?: [number, number];
  /** Perspective: the vertical field of view (radians), near and far planes. */
  persp?: { fov: number; near: number; far: number };
  /** Whole screen pixels the upscale moves by (the snapped camera's remainder). */
  shift: [number, number];
  /** Towards the sun (world), the shadow box's centre relative to the camera and its half side. */
  sun: number[];
  sunAt: number[];
  box: number;
  bias: number;
  /** Outline depth step's share of the depth (perspective); the fog's density (per metre). */
  depthRel: number;
  fog: number;
}

export interface Draw {
  va: ReturnType<typeof vertexArray>;
  /** Column-major 3x3 turn of its vertices, then their origin relative to the camera. */
  model: ArrayLike<number>;
  offset: number[];
  /** What it is for the post pass: 1 a body (rounded corners), 0.8 the map, 0.5 the ground disc. */
  kind: number;
  /** In the shadow map. */
  casts: boolean;
}

export const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];

const norm = (v: number[]): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Right, up and forward of a camera looking along `f` (y up). */
export const basis = (f: number[]): [V3, V3, V3] => {
  const n = norm(f);
  const r = norm(cross(n, [0, 1, 0]));
  return [r, cross(r, n), n];
};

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
  // The game's map textures (render/textures.ts), mipmapped: the low-res target reads their
  // coarse levels, a soft variation of each material's colour.
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  const px = textures();
  gl.texImage3D(
    gl.TEXTURE_2D_ARRAY,
    0,
    gl.RGBA8,
    SIZE,
    SIZE,
    LAYERS,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    px,
  );
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  /** Shared uniforms of the shadow and G-buffer passes for one draw. */
  const place = (u: (n: string) => WebGLUniformLocation | null, c: Cam, d: Draw) => {
    gl.uniformMatrix3fv(u('uModel'), false, d.model as Float32List);
    gl.uniform3fv(u('uOffset'), d.offset);
    gl.uniformMatrix3fv(u('uSun'), false, basis(c.sun.map(v => -v)).flat());
    gl.uniform3fv(u('uSunAt'), c.sunAt);
    gl.uniform1f(u('uBox'), c.box);
  };

  return {
    W,
    H,
    mesh: () => vertexArray(gl),
    render(c: Cam, draws: Draw[]) {
      const sun = norm(c.sun);
      const { r, u: up, f } = c;
      // 1. The sun's shadow map.
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb);
      gl.viewport(0, 0, D.SHADOW_SIZE, D.SHADOW_SIZE);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadowP.p);
      for (const d of draws.filter(d => d.casts)) {
        place(shadowP.u, c, d);
        gl.bindVertexArray(d.va.vao);
        gl.drawArrays(gl.TRIANGLES, 0, d.va.n);
      }

      // 2. The G-buffer at low res.
      gl.bindFramebuffer(gl.FRAMEBUFFER, gbufFb);
      gl.viewport(0, 0, W, H);
      gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
      gl.clearBufferfv(gl.COLOR, 1, [0, 0, 1, 1]);
      gl.clearBufferfv(gl.COLOR, 2, [1e4, 0, 0, 1]);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const u = gbufP.u;
      gl.useProgram(gbufP.p);
      gl.uniformMatrix3fv(u('uView'), false, [...r, ...up, -f[0], -f[1], -f[2]]);
      gl.uniform2fv(u('uHalf'), c.half ?? [1, 1]);
      const p = c.persp;
      const fy = p ? 1 / Math.tan(p.fov / 2) : 0;
      gl.uniform4f(u('uPersp'), (fy * H) / W, fy, p?.near ?? 0, p?.far ?? 1);
      gl.uniform1f(u('uOrtho'), p ? 0 : 1);
      gl.uniform1f(u('uBias'), c.bias);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, shadowTex);
      gl.uniform1i(u('uShadow'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
      gl.uniform1i(u('uTex'), 1);
      for (const d of draws) {
        place(u, c, d);
        gl.uniform1f(u('uKind'), d.kind);
        gl.bindVertexArray(d.va.vao);
        gl.drawArrays(gl.TRIANGLES, 0, d.va.n);
      }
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
      gl.uniform3fv(pu('uR'), r);
      gl.uniform3fv(pu('uU'), up);
      gl.uniform3fv(pu('uF'), f);
      const tan = p ? Math.tan(p.fov / 2) : 0;
      gl.uniform2f(pu('uTan'), (tan * W) / H, tan);
      for (const [k, v] of [
        ['uSunCol', D.SUN],
        ['uSky', D.SKY],
        ['uBounce', D.BOUNCE],
        ['uShade', D.SHADE],
        ['uLight', D.LIGHT],
        ['uBack', D.BACK],
        ['uBias3', D.CREASE_BIAS],
        ['uZenith', D.ZENITH],
        ['uHorizon', D.HORIZON],
      ] as const) {
        gl.uniform3fv(pu(k), v);
      }
      for (const [k, v] of [
        ['uBands', o.bands],
        ['uLift', D.BAND_LIFT],
        ['uOutline', +o.outline],
        ['uDepthStep', D.OUTLINE_DEPTH],
        ['uDepthRel', c.depthRel],
        ['uFog', c.fog],
        ['uDark', D.OUTLINE_DARK],
        ['uSat', D.OUTLINE_SAT],
        ['uCreaseMin', o.crease],
        ['uCreaseLight', D.CREASE_LIGHT],
        ['uPalette', +o.palette],
        ['uHues', D.HUES],
        ['uSats', D.SATS],
        ['uValues', D.VALUES],
        ['uDebug', o.debug],
        ['uFacing', D.CREASE_FACING],
        ['uSkyBands', D.SKY_BANDS],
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
      gl.uniform2fv(blitP.u('uShift'), c.shift);
      gl.uniform1f(blitP.u('uScale'), o.scale);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
};

export type Pipeline = ReturnType<typeof createPipeline>;
