// The pixel-art mode's targets and resolve (Renderer.pixel(), its own chunk): the scene drawn at one
// pixel to ART CSS pixels, with MSAA only by the anti-aliasing mode (render/aa/), bloomed and graded there by the post program as the classic
// picture is, its lines found on it from the G-buffer (gbuffer.ts, edges.ts), then scaled up to
// the canvas (upscale.ts), which draws the lines' ink at its own resolution. Its light, haze and sky are cut into bands
// in the programs' twins (bands.ts).
import { PIXEL } from '../programs';
import type { Programs } from '../programs';
import type { Offscreen } from '../targets';
import type { Resolve, Target } from '../types';
import { createEdges } from './edges';
import { createMarks } from './marks';
import type { Marks } from './marks';
import { BAND_NAMES, bands } from './bands';
import { NAMES, twin } from './gbuffer';
import { artSize, drawnSize } from './size';
import { createUpscale } from './upscale';
import { createTurn, shown as onCanvas } from './turn';
import type { Turn } from './turn';
import {
  ART,
  BLOOM,
  BLOOM_GREY,
  BLOOM_STEPS,
  PUFF_STEPS,
  SMOKE_BODY,
  TRACE,
  UPSCALE,
} from './data';
import type { Art } from '../types';

/** The mode's effects (Targets.art, data.ts). */
const ART_FX: Art = {
  trace: TRACE,
  bloom: [BLOOM, BLOOM_STEPS, BLOOM_GREY],
  puffs: [PUFF_STEPS, SMOKE_BODY],
};

/**
 * The G-buffer of a set, and the target its lines are drawn into: built with the set (Offscreen.more).
 * Under MSAA (Targets.samples) the scene writes it into a multisampled renderbuffer, resolved into
 * `gb` through `ms` before the lines are found.
 */
interface Lines {
  gb: WebGLTexture;
  to: Target;
  ms: WebGLFramebuffer | undefined;
}

/**
 * The G-buffer's texture on the scene's target as its second attachment, which the opaque draws
 * write besides the colour (Targets.layers 2), and a target for the lined picture. None without
 * float targets (EXT_color_buffer_float): the picture then has no lines. Under MSAA the attachment
 * is a renderbuffer of the same samples (a framebuffer's attachments share their count), none
 * either where the GPU cannot sample RGBA16F so. Its resolve averages a pixel's samples: on a
 * silhouette the distance and the kind come out between the two sides', which the lines take as
 * they are (the user accepts softer edges with the mode, 2026-12-19).
 */
const build = (
  gl: WebGL2RenderingContext,
  T: Offscreen,
  w: number,
  h: number,
): Lines | undefined => {
  const n = T.samples;
  if (
    !gl.getExtension('EXT_color_buffer_float') ||
    (n &&
      !Array.from(
        (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array) ??
          [],
      ).some(s => s >= n))
  ) {
    return undefined;
  }
  const texture = (format: number) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    T.owned.push(() => gl.deleteTexture(t));
    return t;
  };
  const gb = texture(gl.RGBA16F);
  let ms: WebGLFramebuffer | undefined;
  if (n) {
    ms = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gb, 0);
    const r = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, r);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, w, h);
    T.owned.push(
      () => gl.deleteFramebuffer(ms!),
      () => gl.deleteRenderbuffer(r),
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.msaa);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.RENDERBUFFER, r);
  } else {
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.msaa);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, gb, 0);
  }
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  T.layers = 2;
  const t = texture(gl.RGBA8);
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  T.owned.push(() => gl.deleteFramebuffer(f));
  gl.bindTexture(gl.TEXTURE_2D, null);
  return { gb, to: { t, f, w, h }, ms };
};

/**
 * The classic resolve, the lines over its picture where the set has a G-buffer (`lines`, by its
 * MSAA framebuffer: the frame's set or a picture's), then the picture of the scene's size blown up
 * onto the canvas, nearest: a picture's into its corner (Targets.at), the frame's past the canvas's
 * edges by its margins and shifted back by what the snapped look left over (turn.ts).
 */
const upscale = (
  gl: WebGL2RenderingContext,
  T: Offscreen,
  lines: WeakMap<WebGLFramebuffer, Lines>,
  marks: ReturnType<typeof createMarks>,
  turn: Turn,
): Resolve => {
  // Each pass links its program again after a restored context (T.reset()).
  const epoch = () => T.resets;
  const edges = createEdges(gl, epoch);
  const pass = createUpscale(gl, epoch);
  return (w, h, fx, under) => {
    T.plain(w, h, fx, under);
    // A classic picture's set (portrait() with the mode off) has no `out`, or no `low`: it drew
    // into the canvas already. The picture after the anti-aliasing pass (`soft`) where there is one.
    const out = T.low ? (T.soft ?? T.out) : undefined;
    const L = out && T.layers > 1 ? lines.get(T.msaa) : undefined;
    if (L?.ms) {
      // The G-buffer's samples resolved into its texture, read from the scene's second attachment.
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.msaa);
      gl.readBuffer(gl.COLOR_ATTACHMENT1);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, L.ms);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.readBuffer(gl.COLOR_ATTACHMENT0);
    }
    if (out && L) {
      edges(out, L.gb, L.to, marks.teams, marks.axes, marks.view);
    }
    const shown = L?.to ?? out;
    if (shown) {
      const [x0, y0, x1, y1] =
        T.at ?? onCanvas(shown.w, shown.h, gl.drawingBufferWidth, gl.drawingBufferHeight, turn.off);
      if ((UPSCALE && !T.at) || L) {
        // A picture's (Targets.at) too when it has lines: the pass draws their ink, its art pixels
        // kept square (way 0).
        pass(shown, [x0, y0, x1, y1], T.at ? 0 : UPSCALE, !!L);
      } else {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, shown.f);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
        gl.blitFramebuffer(0, 0, shown.w, shown.h, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  };
};

/**
 * A picture's take on the mode (Offscreen.picture): drawn at its art size, with no margins (its
 * camera is still: no snapped look, no lens), its effects the frame's.
 */
export const picture = (w: number, h: number, art = ART) => {
  const size = artSize(w, h, art);
  return { size, low: () => size, art: ART_FX };
};

/** Each renderer's frame marks and camera (its Offscreen's), made on the mode's first use. */
const made = new WeakMap<Offscreen, [ReturnType<typeof createMarks>, Turn]>();

/**
 * Turns the mode on or off: the
 * frame's targets freed and a new set put in their place, which the
 * next frame builds at the scene's size (`low`, no MSAA, with a G-buffer) or the canvas's; the
 * resolve swapped to match, and the programs' PIXEL twins (the G-buffer's writes) used or not. A
 * restored context keeps the mode: its reset leaves `low`, `more`, the resolve and the PIXEL flag
 * as they are. Returns what takes the frame's marks while the mode is on (marks.ts).
 */
export const pixel = (
  gl: WebGL2RenderingContext,
  T: Offscreen,
  P: Programs,
  on: boolean,
): Marks | undefined => {
  let mine = made.get(T);
  if (!mine) {
    made.set(T, (mine = [createMarks(), createTurn()]));
  }
  const [marks, turn] = mine;
  if (on !== !!T.low) {
    T.swap().owned.forEach(free => free());
    // The pictures' sets too: drawn again in the new mode, at its sizes.
    T.asides.forEach(set => set.owned.forEach(free => free()));
    T.asides.clear();
    T.low = on ? (w, h) => drawnSize(w, h) : undefined;
    T.art = on ? { ...ART_FX, lens: turn.lens } : undefined;
    // Each set's lines, the frame's and the pictures' (T.asides), found by its MSAA framebuffer.
    const lines = new WeakMap<WebGLFramebuffer, Lines>();
    T.more = on
      ? (w, h) => {
          const L = build(gl, T, w, h);
          if (L) {
            lines.set(T.msaa, L);
          }
        }
      : undefined;
    T.picture = on ? (w, h) => picture(w, h, ART) : undefined;
    T.post(on ? upscale(gl, T, lines, marks, turn) : undefined);
    P.pix ??= [(frag, def) => twin(bands(frag, def)), [...NAMES, ...BAND_NAMES]];
    P.flag(PIXEL, on && !!gl.getExtension('EXT_color_buffer_float'));
  }
  return on ? marks.mark : undefined;
};
