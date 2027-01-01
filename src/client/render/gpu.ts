import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { createPrints } from './prints';
import type { Prints } from './prints';
import { MAX_SHADOWS } from './lights';
import { NEAR_LAYER, SOFT_LAYER } from './cascade/data';
import { LAYERS, PLATES, PLATE_TEXELS, SIZE, plates, textures } from './textures';
import type { Buffers } from './buffers';
import { MAX_TINTS, SHADOW, STILL } from './constants';
import type { Programs } from './programs';
import { daylight, fogOf, fogRef } from './scene';
import { starry } from './scenery/registry';
import { palette } from './level';
import type { City, Decor } from './scene';
import { MIRROR_STEP, mirrorBoxes, mirrors } from './shader';
import type { Offscreen } from './targets';

/** The GL state of the scene beside the programs, buffers and targets: its maps and textures. */
export interface Gpu {
  /** The sun's depth layer and one per shadowed light, and the framebuffer that draws into them. */
  shadows: WebGLTexture;
  depth: WebGLFramebuffer;
  /** Makes the maps again with the sun's near window's layer (cascade/), or without: kept on a restored context. */
  near: (on: boolean) => void;
  /** Footprints in the sand or the regolith, on unit 6; none on other maps. */
  prints: Prints | undefined;
  /** Chooses the mirrors' boxes (MIRROR) again once the eye at (x, z) has gone MIRROR_STEP from where they were chosen. */
  mirror: (x: number, z: number) => void;
  /** Everything GL owns goes with a lost context: set it all up again on restore. */
  setup: () => void;
}

export const createGpu = (
  gl: WebGL2RenderingContext,
  world: World,
  size: () => [number, number],
  sunDir: Vec3,
  P: Programs,
  B: Buffers,
  T: Offscreen,
  copies: { setup: (layout: () => void) => void } | undefined,
  grain: Uint8Array | undefined,
  town: City | undefined,
  d: Decor,
): Gpu => {
  const { uni, use } = P;
  const def = d.air ? { ...world.def, ...d.air } : world.def;
  const { sun, sky } = def;
  const pixels = d.layers ?? textures();
  const X = {} as Gpu;
  // The mirrors' boxes (MIRROR): the texture, where the eye was when they were chosen, and whether the map has any.
  let mirrorTex: WebGLTexture | null = null;
  let mirrorAt: [number, number] | undefined;
  const mirrored = mirrors(world.def.brushes);
  /** Sends the boxes near (x, z) as three RGBA32F texels a row: min, max, albedo. */
  const mirrorUpload = (x: number, z: number) => {
    const boxes = mirrorBoxes(world.def.brushes, x, z, d.mirrored);
    const rows = Math.max(1, boxes.length);
    const bd = new Float32Array(rows * 12);
    boxes.forEach((b, i) =>
      bd.set([...b.min, 0, ...b.max, 0, ...(b.tint ?? [0.72, 0.72, 0.7]), 0], i * 12),
    );
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, mirrorTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 3, rows, 0, gl.RGBA, gl.FLOAT, bd);
    gl.activeTexture(gl.TEXTURE0);
    uni('uniform1i', 'Bn', boxes.length);
    mirrorAt = [x, z];
  };
  X.mirror = (x, z) => {
    if (mirrored && (!mirrorAt || Math.hypot(x - mirrorAt[0], z - mirrorAt[1]) > MIRROR_STEP)) {
      mirrorUpload(x, z);
    }
  };
  /** Whether the shadow maps have the near window's layer. */
  let close = false;
  /** Unit 1: the sun's depth layer, then one per shadowed light, compared in the shader (linear: a 2x2 PCF per tap). */
  const maps = () => {
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, (X.shadows = gl.createTexture()));
    const layers = close ? (copies ? SOFT_LAYER : NEAR_LAYER) + 1 : MAX_SHADOWS + 1;
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, layers);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    ]) {
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, value);
    }
  };
  X.near = on => {
    if (on !== close) {
      close = on;
      gl.deleteTexture(X.shadows);
      maps();
      gl.activeTexture(gl.TEXTURE0);
    }
  };
  // Everything GL owns goes with a lost context: set it all up again on restore.
  const setup = () => {
    T.reset();
    P.build();
    use(P.land);
    uni('uniform1i', 'D', 1);
    uni('uniform1i', 'Og', 2);
    uni('uniform1i', 'Pl', 5);
    uni('uniform1i', 'Fp', 6);
    // Unit 6: the footprints' map (prints.ts), bound for good.
    gl.activeTexture(gl.TEXTURE6);
    X.prints = createPrints(gl, world);
    uni('uniform1i', 'Bx', 7);
    // Unit 7: the boxes the glass and the steel mirror (mirrorUpload()), read by texelFetch. Empty until the first frame knows the eye.
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, (mirrorTex = gl.createTexture()));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE0);
    uni('uniform1i', 'Bn', 0);
    mirrorAt = undefined;
    // Unit 5: the chitin's plates (plates()), read in the skin's rest space; it repeats (REPEAT, the default).
    const pn = PLATES * PLATE_TEXELS;
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, pn, pn, pn, 0, gl.RED, gl.UNSIGNED_BYTE, plates());
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    if (grain) {
      // Unit 8: the grain of the map's own materials (Decor.grain); it repeats too.
      const side = Math.cbrt(grain.length / 4);
      uni('uniform1i', 'Gr', 8);
      gl.activeTexture(gl.TEXTURE8);
      gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
      gl.texImage3D(
        gl.TEXTURE_3D,
        0,
        gl.RGBA8,
        side,
        side,
        side,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        grain,
      );
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.activeTexture(gl.TEXTURE0);
    }
    if (d.ink) {
      // Unit 10 (9 is the rocket trails' pass's, rocket/pass.ts): the strokes of the map's own
      // materials (Decor.ink); it repeats, mipmapped so no stroke shimmers.
      const side = Math.sqrt(d.ink.length / 4);
      uni('uniform1i', 'Ik', 10);
      gl.activeTexture(gl.TEXTURE10);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, side, side, 0, gl.RGBA, gl.UNSIGNED_BYTE, d.ink);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.activeTexture(gl.TEXTURE0);
    }
    uni('uniform4fv', 'R', STILL);
    // The crater's bound: its centre and one over its half axes, for the relief's edge fading into the globe.
    const b = world.relief?.bound ?? [0, 0, 1, 1];
    uni('uniform4f', 'Cb', b[0], b[1], 1 / b[2], 1 / b[3]);
    // The moon's stars and craters, drawn by the shader.
    uni('uniform1f', 'Sn', +starry(world.def, d));
    uni('uniform1i', 'Sg', 4);
    B.setup(copies);
    maps();
    // No colour attachment: the depth passes write nothing but depth.
    gl.bindFramebuffer(gl.FRAMEBUFFER, (X.depth = gl.createFramebuffer()));
    gl.drawBuffers([gl.NONE]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.polygonOffset(2, 4);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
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
      pixels,
    );
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) {
      gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    town?.upload(gl, uni, aniso);
    gl.enable(gl.DEPTH_TEST);
    // The sky sits at depth 1, the clear value.
    gl.depthFunc(gl.LEQUAL);
    climate();
    const [w, h] = size();
    if (w && h) {
      T.build(w, h);
    }
  };

  /** The world's fog, daylight, sun and tint palette, and the clear colour (the horizon's), into the program. */
  const climate = () => {
    // The city's (Decor.city) as it is drawn, skyline included; any other map's own: the drawn
    // city's tints start with the map's, so a vertex of the map's brushes reads the same either way.
    const tints = palette(town ? town.drawn(world) : { def });
    uni('uniform4fv', 'F', fogOf(def));
    uni('uniform1f', 'U', fogRef(def));
    uni('uniform3fv', 'H', daylight(def).flat());
    uni('uniform3fv', 'O', sunDir);
    uni('uniform3fv', 'X', sun.color);
    uni(
      'uniform3fv',
      'G',
      Float32Array.from({ length: MAX_TINTS * 3 }, (_, i) => tints[(i / 3) | 0]?.[i % 3] ?? 1),
    );
    gl.clearColor(...sky[1], 1);
  };
  X.setup = setup;
  return X;
};
