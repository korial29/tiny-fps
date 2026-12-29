// A class's tile (cast-art.ts) painted into a canvas: the character screen's, and the radio's face
// of a player who came once the match ran.

/** The side of a tile's pixel art, in its own pixels. */
export const ART_SIZE = 128;

/** Paints `picture` of cast-art.ts, its letters read in `keys`, into the ART_SIZE square canvas of `g`. */
export const paintTile = (
  g: CanvasRenderingContext2D,
  [palette, pixels]: readonly [palette: string, pixels: string],
  keys: string,
) => {
  const img = g.createImageData(ART_SIZE, ART_SIZE);
  for (let k = 0; k < pixels.length; k++) {
    const at = keys.indexOf(pixels[k]) * 6;
    if (at >= 0) {
      const n = parseInt(palette.slice(at, at + 6), 16);
      img.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], k * 4);
    }
  }
  g.putImageData(img, 0, 0);
};
