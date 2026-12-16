// Draws the pixel art of the pages: the game modes' pictures (mode-art.ts, made by
// scripts/art/modes.py) and the conquest's story pictures (conquest/story-art.ts, made by
// scripts/art/conquest), shown scaled up with no smoothing (`image-rendering: pixelated`).
import { ART_H, ART_W, MODE_KEYS } from './mode-art';
import type { ModePicture } from './mode-art';

/** The picture's pixels, four bytes each (RGBA); `keys` give each character's place in the palette. */
export const decode = ([palette, pixels]: ModePicture, keys = MODE_KEYS) => {
  const data = new Uint8ClampedArray(pixels.length * 4);
  for (let k = 0; k < pixels.length; k++) {
    const at = keys.indexOf(pixels[k]) * 6;
    const n = parseInt(palette.slice(at, at + 6), 16);
    data.set([n >> 16, (n >> 8) & 255, n & 255, 255], k * 4);
  }
  return data;
};

/** Draw a picture of `w` x `h` pixels (a mode's by default) on a canvas of its size. */
export const paint = (
  g: CanvasRenderingContext2D,
  picture: ModePicture,
  w = ART_W,
  h = ART_H,
  keys = MODE_KEYS,
) => {
  const img = g.createImageData(w, h);
  img.data.set(decode(picture, keys));
  g.putImageData(img, 0, 0);
};
