// The radio screen's face as pixels, read once per face, never in the frame of a line.
import { COMM } from './format';

/**
 * Each face's pixels, as the radio's screen shows them: drawn on a cleared COMM × COMM canvas and
 * read back. Reading a canvas back (getImageData) waits for the GPU to finish what it was given:
 * done in the frame a line began, behind the match's frame, it took 18 to 20 ms of it on
 * Seraphfall's monkey run (seed 1, 2026-12-18). The radio reads each face when it is drawn
 * (play/radio.ts), at load or in a frame where no line begins.
 */
const read = new WeakMap<CanvasImageSource, Uint8ClampedArray>();
/** The screen with no face: cleared, all zero. */
let blank: Uint8ClampedArray | undefined;

/** The pixels of `face` on the radio's screen (COMM × COMM, RGBA), read once and kept. */
export const pixelsOf = (face?: CanvasImageSource): Uint8ClampedArray => {
  if (!face) {
    return (blank ??= new Uint8ClampedArray(COMM * COMM * 4));
  }
  let px = read.get(face);
  if (!px) {
    // The same canvas and the same draw as the screen's: the same pixels.
    const c = document.createElement('canvas');
    c.width = c.height = COMM;
    // Kept in memory (willReadFrequently): read back from the GPU, its getImageData waited on all
    // the GPU process had in hand: 1.2 s of it at a tactics match's load (Chromium, 2026-12-23).
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) {
      return pixelsOf();
    }
    // A class's tile (cast/tile.ts, 128 px) is blown up one and a half times: smoothed, as square blocks
    // would be of uneven sizes. A face drawn at load has the screen's size and stays as it is.
    g.drawImage(face, 0, 0, COMM, COMM);
    px = g.getImageData(0, 0, COMM, COMM).data;
    read.set(face, px);
  }
  return px;
};
