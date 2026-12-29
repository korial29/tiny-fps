// The pixel-art mode's targets and resolve (Renderer.pixel(), its own chunk): the scene drawn at one
// pixel to ART CSS pixels, with MSAA only by the anti-aliasing mode (render/aa/), bloomed and graded there by the post program as the classic
// picture is, its lines found on it from the G-buffer (gbuffer.ts, edges.ts), then scaled up to
// the canvas (upscale.ts), which draws the lines' ink at its own resolution. Its light, haze and sky are cut into bands
// in the programs' twins (bands.ts).
import { FINE, PIXEL } from '../programs';
import type { Programs } from '../programs';
import type { Offscreen } from '../targets';
import type { Resolve, Target } from '../types';
import { createEdges } from './edges';
import { createMarks } from './marks';
import type { Marks } from './marks';
import { BAND_NAMES, bands } from './bands';
import { NAMES, twin } from './gbuffer';
import { lightName } from '../../options/light';
import { NATIVE, pixelSize } from '../../options/pixel';
import { LIGHT_STEPS } from './light';
import { artSize, drawnSize, fineness, grain, native } from './size';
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
/** They for a picture `n` times as fine as High's (size.ts fineness()): what glows as wide on the screen. */
const effects = (n: number): Art => (n > 1 ? { ...ART_FX, trace: TRACE * n, fine: n } : ART_FX);

/** The G-buffer of a set, and the target its lines are drawn into: built with the set (Offscreen.more). */
interface Lines {
  gb: WebGLTexture;
  to: Target;
}

/**
 * The G-buffer's texture on the scene's target as its second attachment, which the opaque draws
 * write besides the colour (Targets.layers 2), and a target for the lined picture. None without
 * float targets (EXT_color_buffer_float): the picture then has no lines. None under MSAA either
 * (Targets.samples, the MSAA modes of render/aa/): a framebuffer's attachments share their samples,
 * WebGL2 resolves a multisampled one only by averaging them, and an averaged G-buffer (the
 * distance, the kind, the bands in the normal's signs, mixed on every silhouette) drew dotted
 * lines along every edge and specks in the foliage (2026-12-19). The picture is smoothed by its
 * samples instead.
 */
const build = (
  gl: WebGL2RenderingContext,
  T: Offscreen,
  w: number,
  h: number,
): Lines | undefined => {
  if (!gl.getExtension('EXT_color_buffer_float') || T.samples) {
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
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.msaa);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, gb, 0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  T.layers = 2;
  const t = texture(gl.RGBA8);
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  T.owned.push(() => gl.deleteFramebuffer(f));
  gl.bindTexture(gl.TEXTURE_2D, null);
  return { gb, to: { t, f, w, h } };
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
  even: boolean,
  bare: boolean,
): Resolve => {
  // Each pass links its program again after a restored context (T.reset()).
  const epoch = () => T.resets;
  const edges = createEdges(gl, epoch, even, bare, LIGHT_STEPS[lightName()].ao);
  const pass = createUpscale(gl, epoch);
  // Both linked as the mode comes on: the lines where a set can have a G-buffer (build()).
  if (gl.getExtension('EXT_color_buffer_float')) {
    const { clientWidth: cw, clientHeight: ch } = gl.canvas as HTMLCanvasElement;
    edges.warm(fineness(native(cw, ch)?.[0] ?? 0, cw));
  }
  pass.warm();
  return (w, h, fx, under) => {
    T.plain(w, h, fx, under);
    // A classic picture's set (portrait() with the mode off) has no `out`, or no `low`: it drew
    // into the canvas already. The picture after the anti-aliasing pass (`soft`) where there is one.
    const out = T.low ? (T.soft ?? T.out) : undefined;
    const L = out && T.layers > 1 ? lines.get(T.msaa) : undefined;
    if (out && L) {
      edges(out, L.gb, L.to, marks.teams, marks.wides, marks.axes, marks.view, T.art?.fine);
    }
    const shown = L?.to ?? out;
    if (shown) {
      const [x0, y0, x1, y1] =
        T.at ?? onCanvas(shown.w, shown.h, gl.drawingBufferWidth, gl.drawingBufferHeight, turn.off);
      if (UPSCALE || L) {
        // A picture's (Targets.at) as the frame's: its diagonals' stairs cut as UPSCALE's way (the
        // user, 2026-12-20: the character screen's figure read as blocks, its art pixels square).
        // Ultra's art pixels are the canvas's own: no corner to cut, which would only blur them.
        const own = pixelSize() === NATIVE && devicePixelRatio > 1 && x1 - x0 === shown.w;
        pass(shown, [x0, y0, x1, y1], own ? 0 : UPSCALE, !!L);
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
  return { size, low: () => size, art: effects(fineness(size[0], w)) };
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
    made.set(T, (mine = [createMarks(() => T.art?.fine ?? 1), createTurn()]));
  }
  const [marks, turn] = mine;
  if (on !== !!T.low) {
    T.swap().owned.forEach(free => free());
    // The pictures' sets too: drawn again in the new mode, at its sizes.
    T.asides.forEach(set => set.owned.forEach(free => free()));
    T.asides.clear();
    // The effects follow the fineness of the size drawn, which a change of quality or screen moves.
    let n = 0;
    const deep = !!gl.getExtension('EXT_color_buffer_float');
    T.low = on
      ? (w, h) => {
          const was = n;
          n = fineness(native(w, h)?.[0] ?? 0, w);
          if (n !== was) {
            T.art = { ...effects(n), lens: turn.lens };
            P.flag(FINE, n > 1 && deep);
          }
          return drawnSize(w, h);
        }
      : undefined;
    T.art = on ? { ...ART_FX, lens: turn.lens } : undefined;
    // Ultra's canvas is the screen's own; the other qualities keep the renderer's (backing()).
    T.full = on ? native : undefined;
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
    // A picture at the match's grain (the Options tab's quality, High by default), read at each
    // draw: at ART (2 CSS pixels, Low) the character screen's figure read coarse beside the match
    // (the user, 2026-12-20: "assez laide en mode pixel").
    // In Ultra one art pixel to each of the card's own (`px` across).
    T.picture = on ? (w, h, px) => picture(w, h, native(w, h) ? w / px : grain()) : undefined;
    T.post(on ? upscale(gl, T, lines, marks, turn, P.even, P.bare) : undefined);
    P.pix ??= [
      (frag, def) => twin(bands(frag, def, LIGHT_STEPS[lightName()].cel)),
      [...NAMES, ...BAND_NAMES],
    ];
    // Both at once: the twins the first frame draws with are linked here, behind the loading bar.
    const { clientWidth: cw, clientHeight: ch } = gl.canvas as HTMLCanvasElement;
    const more = on && fineness(native(cw, ch)?.[0] ?? 0, cw) > 1;
    P.flag(on && !more ? PIXEL : PIXEL | FINE, on && deep);
    // The warmed passes (upscale()) left theirs in use: the scene's bound again, as P knows it.
    P.fresh();
  }
  return on ? marks.mark : undefined;
};
