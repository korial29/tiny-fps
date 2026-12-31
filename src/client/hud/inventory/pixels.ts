// Pixel art kept as text (the armour's and the weapons' icons, scripts/art/), read into pixels and
// painted on a canvas.

/** A picture: its palette (rrggbb colours end to end) and its rows, a letter a pixel, | between rows. */
export type Art = readonly [palette: string, rows: string];

type Rgb = number[];

export const rgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** A picture's pixels, row by row: a colour, or undefined where empty. */
export type Pixels = (Rgb | undefined)[][];

/** The art as pixels, each row `width` long. */
export const pixelsOf = ([palette, rows]: Art, width: number): Pixels => {
  const colours = palette.match(/.{6}/g)!.map(c => rgb(`#${c}`));
  return rows
    .split('|')
    .map(row => Array.from({ length: width }, (_, x) => colours[row.charCodeAt(x) - 97]));
};

/** The pixels on a canvas of their size; undefined without a 2D context. */
export const painted = (pixels: Pixels): HTMLCanvasElement | undefined => {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  if (!g) {
    return undefined;
  }
  [c.width, c.height] = [pixels[0].length, pixels.length];
  const image = g.createImageData(c.width, c.height);
  pixels.forEach((row, y) =>
    row.forEach((colour, x) => {
      if (colour) {
        image.data.set([...colour.map(Math.round), 255], (y * c.width + x) * 4);
      }
    }),
  );
  g.putImageData(image, 0, 0);
  return c;
};
