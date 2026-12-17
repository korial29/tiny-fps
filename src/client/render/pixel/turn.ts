// The pixel mode's stable turns (after t3ssel8r): the world is drawn at the look snapped to whole
// art pixels, so the map's pixels stay on the same spots of the world while the player turns, and
// the low picture is shifted on the canvas by what the snap left over (the resolve in pixel.ts), so
// the view still glides. Rendering alone: the inputs, the prediction and the aim keep the true look,
// and the own arms are posed on it (fill.ts): shifted with the picture, they stay where it puts them.
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { MARGIN, PITCH_COS } from './data';

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The look [yaw, pitch] snapped to whole steps of `step`, a pixel's angle at the view's centre: the
 * pitch to whole steps, the yaw to steps that move the centre one pixel at that pitch.
 */
export const snapLook = (yaw: number, pitch: number, step: number): [number, number] => {
  const p = Math.round(pitch / step) * step;
  const s = step / Math.max(Math.cos(p), PITCH_COS);
  return [Math.round(yaw / s) * s, p];
};

/**
 * Where the true look's centre (yaw, pitch) falls in a view drawn at (dy, dp, roll), in pixels of
 * `step` right and up from that view's centre: the picture is moved back by as much.
 */
export const remainder = (
  yaw: number,
  pitch: number,
  dy: number,
  dp: number,
  roll: number,
  step: number,
): [number, number] => {
  const f = basis(yaw, pitch)[2];
  const [r, u, g] = basis(dy, dp, roll);
  const z = dot(f, g) * step;
  return [dot(f, r) / z, dot(f, u) / z];
};

/** The frame's camera in the mode (Art.lens), and the shift it leaves the resolve. */
export interface Turn {
  /**
   * For the true look and the tangent of half the field of view, on a target `h` pixels high its
   * margins in: the look to draw at and the tangent widened to the margins. Sets `off` and `pan`.
   */
  lens: (yaw: number, pitch: number, roll: number, tan: number, h: number) => Vec3;
  /** The last frame's shift: where its true centre fell, in art pixels right and up of the drawn one. */
  off: [number, number];
  /**
   * The comic look (comic.ts; the user, 2026-12-17): the look drawn as it is, not snapped, the
   * camera moving continuously; `off` stays 0.
   */
  smooth: boolean;
  /**
   * In the comic look, how far the view's centre has turned, summed frame to frame in art pixels
   * right and up (remainder() against the last frame's look): the dots and the hatches, drawn on
   * the screen's grid, are carried by as much, so they turn with the world rather than stay on the
   * glass ("shower door"); only moving the eye slides them, and slowly.
   */
  pan: [number, number];
}

export const createTurn = (): Turn => {
  const off: [number, number] = [0, 0];
  const pan: [number, number] = [0, 0];
  let last: number[] | undefined;
  const turn: Turn = {
    off,
    pan,
    smooth: false,
    lens: (yaw, pitch, roll, tan, h) => {
      const seen = h - 2 * MARGIN;
      const step = (2 * tan) / seen;
      if (turn.smooth) {
        [off[0], off[1]] = [0, 0];
        if (last) {
          const [x, y] = remainder(yaw, pitch, last[0], last[1], roll, step);
          // A cut (a respawn, a new camera) moves the pattern by no more than a screen.
          if (Math.abs(x) < seen && Math.abs(y) < seen) {
            [pan[0], pan[1]] = [pan[0] + x, pan[1] + y];
          }
        }
        last = [yaw, pitch];
        return [yaw, pitch, (tan * h) / seen];
      }
      last = undefined;
      const [dy, dp] = snapLook(yaw, pitch, step);
      [off[0], off[1]] = remainder(yaw, pitch, dy, dp, roll, step);
      return [dy, dp, (tan * h) / seen];
    },
  };
  return turn;
};

/**
 * The canvas rectangle [x0, y0, x1, y1] (device pixels, from the bottom left) a w x h target with
 * its margins is blown up onto for a cw x ch canvas, shifted back by `off` art pixels: whole device
 * pixels, its size the same whatever the shift so every art pixel keeps its width.
 */
export const shown = (
  w: number,
  h: number,
  cw: number,
  ch: number,
  off: readonly number[],
): [number, number, number, number] => {
  const [sx, sy] = [cw / (w - 2 * MARGIN), ch / (h - 2 * MARGIN)];
  const x = Math.round(-(MARGIN + off[0]) * sx);
  const y = Math.round(-(MARGIN + off[1]) * sy);
  return [x, y, x + Math.round(w * sx), y + Math.round(h * sy)];
};
