// Draws the game modes' pictures (mode-art.ts, pixel art made by scripts/art/modes.py), shown scaled
// up with no smoothing (`image-rendering: pixelated`).
import { ART_H, ART_W, MODE_KEYS } from './mode-art';
import type { ModePicture } from './mode-art';

/** The picture's pixels, four bytes each (RGBA). */
export const decode = ([palette, pixels]: ModePicture) => {
  const data = new Uint8ClampedArray(ART_W * ART_H * 4);
  for (let k = 0; k < pixels.length; k++) {
    const at = MODE_KEYS.indexOf(pixels[k]) * 6;
    const n = parseInt(palette.slice(at, at + 6), 16);
    data.set([n >> 16, (n >> 8) & 255, n & 255, 255], k * 4);
  }
  return data;
};

/** Draw a picture on a canvas of its size. */
export const paint = (g: CanvasRenderingContext2D, picture: ModePicture) => {
  const img = g.createImageData(ART_W, ART_H);
  img.data.set(decode(picture));
  g.putImageData(img, 0, 0);
};
