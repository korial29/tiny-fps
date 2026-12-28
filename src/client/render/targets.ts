import type { World } from '../../shared/world';
import { samplesOf } from './aa/data';
import type { Aa } from './aa/data';
import { orbed } from './scenery/registry';
import type { Decor } from './scene';
import { POST_FRAG, POST_VERT } from './shader';
import { linkProgram } from './program';
import type { Resolve, Smooth, Target, Targets } from './types';

/** The classic bloom (the post program's Bl): its whole weight, no steps, its grey kept. */
const SMOOTH = new Float32Array([1, 0, 0]);

/** The offscreen targets the scene draws into, and the post program that turns them into the picture. */
export interface Offscreen extends Targets {
  /**
   * A picture's own targets (portrait()), one set for each size of picture: built at its card's
   * size, it costs a sixth of the screen's pixels. Swapped in for the frame's while it draws.
   */
  asides: Map<string, Targets>;
  /** Sets up the formats, the post program and forgets the targets: on creation, and on a restored context. */
  reset: () => void;
  /**
   * How many times reset() ran: a program linked under an older count belongs to a lost context
   * (program.ts keptProgram), told without asking the GPU each frame.
   */
  resets: number;
  /** (Re)builds the offscreen targets for a w x h frame. */
  build: (w: number, h: number) => void;
  /**
   * Puts the targets `to` in place of the frame's, and returns the frame's: a new set has none
   * built, and draws at the canvas's size (no `low`).
   */
  swap: (to?: Targets) => Targets;
  /** Resolves the scene, blooms it and draws the picture on the canvas: plain() unless post() put another step in its place. */
  resolve: Resolve;
  /** The default resolve: the MSAA resolved, bloomed, the picture drawn by the post program. */
  plain: Resolve;
  /** Puts `to` in place of the resolve and returns the one it replaces: none puts plain() back. */
  post: (to?: Resolve) => Resolve;
  /**
   * What a set drawn below the canvas's size (`low`) builds besides, after the rest of a w x h set:
   * the pixel mode's G-buffer (render/pixel/), which sets `layers`. A set of the canvas's size has
   * none.
   */
  more: ((w: number, h: number) => void) | undefined;
  /**
   * The pixel mode's take on a picture (portrait()) of w x h CSS pixels: the size it draws at (an
   * art pixel to ART CSS pixels, as the frame's; the card is `px` device pixels wide) and its set's `low` and `art`. Undefined with the
   * mode off: a picture draws at its card's size.
   */
  picture:
    | ((
        w: number,
        h: number,
        px: number,
      ) => Pick<Targets, 'low' | 'art'> & { size: [number, number] })
    | undefined;
  /**
   * The canvas's size for w x h CSS pixels where it is not backing()'s (render/shots.ts): the
   * screen's own in the pixel mode's Ultra quality. None, or undefined, elsewhere.
   */
  full: ((w: number, h: number) => [number, number] | undefined) | undefined;
  /** The anti-aliasing mode (render/aa/data.ts): undefined, the default from before the option. */
  aa: Aa | undefined;
  /** FXAA's or SMAA's pass when the mode is one (render/aa/, its chunk), else undefined. */
  smooth: Smooth | undefined;
  /**
   * Sets the mode and its pass: the frame's targets and the pictures' built again at the next
   * frame, with its samples and the pass's targets.
   */
  antialias: (mode: Aa | undefined, smooth: Smooth | undefined) => void;
}

export const createOffscreen = (gl: WebGL2RenderingContext, world: World, d: Decor): Offscreen => {
  let post: WebGLProgram;
  let pu: Record<string, WebGLUniformLocation> = {};
  /** The format of the scene's targets, and of the small ones: the globe's, whose alpha is read, and the bloom's blurs. */
  let fmt: number;
  let wide: number;
  /** A w x h texture with a framebuffer to draw into it, in `format` (the scene's by default). */
  const target = (w: number, h: number, format = fmt): Target => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    T.owned.push(
      () => gl.deleteTexture(t),
      () => gl.deleteFramebuffer(f),
    );
    return { t, f, w, h };
  };

  /**
   * One pass of the post program: mode z and tap step (x, y), reading the sources on units 0 up and
   * drawing into `to` (the canvas when undefined).
   */
  const pass = (to: Target | undefined, z: number, x: number, y: number, ...from: Target[]) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null);
    gl.viewport(0, 0, to?.w ?? T.made[0], to?.h ?? T.made[1]);
    from.forEach((src, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, src.t);
    });
    gl.uniform4f(pu.Y, x, y, z, performance.now() % 1e4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const T = {
    made: [0, 0],
    layers: 1,
    low: undefined,
    out: undefined,
    art: undefined,
    at: undefined,
    samples: 0,
    soft: undefined,
    scratch: [],
    full: undefined,
    aa: undefined,
    smooth: undefined,
    /** Deletes what build() made. */
    owned: [],
    asides: new Map<string, Targets>(),
    resets: 0,
    reset: () => {
      T.resets++;
      // Without it the scene can only be 8-bit: lights above 1 clip instead of reaching the post pass.
      // Three floats of 11, 11 and 10 bits, no alpha: half the bytes of RGBA16F for each of the 4
      // samples a pixel the scene writes, resolves and blurs. Nothing reads the scene's alpha back.
      const linear = !!gl.getExtension('EXT_color_buffer_float');
      fmt = linear ? gl.R11F_G11F_B10F : gl.RGBA8;
      wide = linear ? gl.RGBA16F : gl.RGBA8;
      T.owned.length = 0;
      T.made = [0, 0];
      T.asides.clear();
      [post, pu] = linkProgram(gl, POST_VERT, POST_FRAG, ['S', 'Y', 'L', 'Dp', 'Bl']);
      gl.uniform1iv(pu.S, [0, 1, 2, 3]);
    },
    build: (w: number, h: number) => {
      T.owned.splice(0).forEach(free => free());
      T.made = [w, h];
      T.hdr = target(w, h);
      // The globe keeps its alpha: the crater fades into it by that share (Og in FRAG).
      T.orb = !orbed(world.def, d) ? undefined : target((w + 1) >> 1, (h + 1) >> 1, wide);
      // The blurs keep 16-bit floats: at 11 and 10 bits their sums moved the halos by up to 15 levels.
      // Halved from High's size in the pixel mode's Ultra (Art.fine): the halos as wide on the screen.
      const n = T.art?.fine ?? 1;
      T.bloom = [1, 2, 3].map(i =>
        [0, 1].map(() => target((w / n) >> i || 1, (h / n) >> i || 1, wide)),
      ) as Targets['bloom'];
      // A set drawn below the canvas's size (`low`) has its picture drawn into a target of its own
      // size, in the canvas's 8-bit format, which its resolve scales up; so has one under an
      // anti-aliasing pass, which reads it (into the canvas, or `soft` for a `low` set).
      T.out = T.low || T.smooth ? target(w, h, gl.RGBA8) : undefined;
      T.soft = T.low && T.smooth ? target(w, h, gl.RGBA8) : undefined;
      T.scratch = T.smooth?.scratch(w, h, target) ?? [];
      // At most 4, which WebGL2 guarantees (MAX_SAMPLES): no need to ask the GPU.
      T.samples = samplesOf(T.aa, !!T.low);
      const rb = (format: number) => {
        const r = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, r);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, T.samples, format, w, h);
        T.owned.push(() => gl.deleteRenderbuffer(r));
        return r;
      };
      gl.bindFramebuffer(gl.FRAMEBUFFER, (T.msaa = gl.createFramebuffer()));
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb(fmt));
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT,
        gl.RENDERBUFFER,
        rb(gl.DEPTH_COMPONENT24),
      );
      T.owned.push(() => gl.deleteFramebuffer(T.msaa));
      T.layers = 1;
      if (T.low) {
        T.more?.(w, h);
      }
    },
    swap: (to?: Targets): Targets => {
      const { made, hdr, orb, bloom, msaa, layers, low, out, art, at, owned } = T;
      const { samples, soft, scratch } = T;
      const was = {
        ...{ made, hdr, orb, bloom, msaa, layers, low, out, art, at, owned },
        ...{ samples, soft, scratch },
      };
      // A new set draws at the canvas's size: a picture's (portrait()), which gives it the pixel
      // mode's `low` and `art` when the mode is on (Offscreen.picture).
      ({
        made: T.made,
        hdr: T.hdr,
        orb: T.orb,
        bloom: T.bloom,
        msaa: T.msaa,
        layers: T.layers,
        low: T.low,
        out: T.out,
        art: T.art,
        at: T.at,
        owned: T.owned,
        samples: T.samples,
        soft: T.soft,
        scratch: T.scratch,
      } = to ?? {
        ...was,
        made: [0, 0],
        low: undefined,
        out: undefined,
        art: undefined,
        at: undefined,
        owned: [],
        soft: undefined,
        scratch: [],
      });
      return was;
    },
    post: (to?: Resolve): Resolve => {
      const was = T.resolve;
      T.resolve = to ?? T.plain;
      return was;
    },
    plain: (w: number, h: number, lines: number, under: number) => {
      const { hdr, bloom, msaa } = T;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msaa);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, hdr.f);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.useProgram(post);
      // The bright parts at half size, then each level blurred along x into its scratch and back
      // along y; the next level reads the last one, so each is blurrier and half the size.
      const n = T.art?.fine ?? 1;
      pass(bloom[0][0], 0, n / w, n / h, hdr);
      bloom.forEach(([a, b], i) => {
        pass(b, 1, 1 / b.w, 0, bloom[i && i - 1][0]);
        pass(a, 1, 0, 1 / a.h, b);
      });
      gl.uniform1f(pu.L, lines);
      // The bloom's weight, steps and grey taken out: the pixel mode's (Art.bloom), else whole and smooth.
      gl.uniform3fv(pu.Bl, T.art?.bloom ?? SMOOTH);
      // Under the sea's surface: tinted and a little blurred (the step between pixels is Y.xy).
      gl.uniform1f(pu.Dp, under);
      pass(T.out, 2, n / w, n / h, hdr, ...bloom.map(l => l[0]));
      // Units 1 to 3 hold the blurs, which the next frame draws into.
      for (let i = 3; i > 0; i--) {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, null);
      }
      gl.activeTexture(gl.TEXTURE0);
      // The anti-aliasing pass over the picture: into the canvas, or a `low` set's `soft`.
      if (T.smooth && T.out) {
        T.smooth.draw(T.out, T.soft, T.scratch);
      }
    },
    antialias: (mode: Aa | undefined, smooth: Smooth | undefined) => {
      if (mode === T.aa && smooth === T.smooth) {
        return;
      }
      [T.aa, T.smooth] = [mode, smooth];
      // Built again at the next frame (render.ts compares `made`), the pictures' sets on their next draw.
      T.made = [0, 0];
      T.asides.forEach(set => set.owned.forEach(free => free()));
      T.asides.clear();
    },
  } as unknown as Offscreen;
  T.resolve = T.plain;
  return T;
};
