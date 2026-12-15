// The pixel-art mode's targets and resolve (Renderer.pixel(), its own chunk): the scene drawn at one
// pixel to ART CSS pixels without MSAA, bloomed and graded there by the post program as the classic
// picture is, then scaled up to the canvas unfiltered, each art pixel a square block.
import type { Offscreen } from '../targets';
import type { Resolve } from '../types';
import { artSize } from './size';

/** The classic resolve, then the picture of the scene's size blown up onto the canvas, nearest. */
const upscale =
  (gl: WebGL2RenderingContext, T: Offscreen): Resolve =>
  (w, h, lines, under) => {
    T.plain(w, h, lines, under);
    // A picture's set (portrait()) is the canvas's size: it drew into the canvas already.
    const { out } = T;
    if (out) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, out.f);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      const [cw, ch] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
      gl.blitFramebuffer(0, 0, out.w, out.h, 0, 0, cw, ch, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  };

/**
 * Turns the mode on or off: the frame's targets freed and a new set put in their place, which the
 * next frame builds at the scene's size (`low`, no MSAA) or the canvas's; the resolve swapped to
 * match. A restored context keeps the mode: its reset leaves `low` and the resolve as they are.
 */
export const pixel = (gl: WebGL2RenderingContext, T: Offscreen, on: boolean) => {
  if (on === !!T.low) {
    return;
  }
  T.swap().owned.forEach(free => free());
  T.low = on ? artSize : undefined;
  T.post(on ? upscale(gl, T) : undefined);
};
