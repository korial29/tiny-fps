// Draws the pixel art of the pages: the game modes' pictures (mode-art.ts, made by
// scripts/art/modes.py) and the conquest's story pictures (conquest/story/, made by
// scripts/art/conquest), shown scaled up with no smoothing (`image-rendering: pixelated`).
import { ART_H, ART_W, MODE_KEYS } from './mode-art';
import type { ModePicture } from './mode-art';

/** The picture's pixels, four bytes each (RGBA); `keys` give each character's place in the palette. */
export const decode = ([palette, pixels]: ModePicture, keys = MODE_KEYS) => {
  const data = new Uint8ClampedArray(pixels.length * 4);
  // Each character's colour read once: a picture 1920 wide has 1.4 million pixels.
  const colours = new Map<string, number>();
  for (let k = 0; k * 6 < palette.length; k++) {
    colours.set(keys[k], parseInt(palette.slice(k * 6, k * 6 + 6), 16));
  }
  for (let k = 0; k < pixels.length; k++) {
    const n = colours.get(pixels[k])!;
    data[k * 4] = n >> 16;
    data[k * 4 + 1] = (n >> 8) & 255;
    data[k * 4 + 2] = n & 255;
    data[k * 4 + 3] = 255;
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
