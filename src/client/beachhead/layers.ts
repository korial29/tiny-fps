// How the landing paints its own texture layers over the shared ones, once when its chunk loads.
import { SIZE } from '../render/textures';

/** Paints each layer of `layers` in `px`, lighter by its factor, with `texel`: its colour (sRGB, 0 to 255) and its height (0 to 1) at u, v of the tile. */
export const layered = (
  px: Uint8ClampedArray,
  layers: readonly (readonly [layer: number, light: number])[],
  texel: (u: number, v: number) => [rgb: number[], high: number],
) => {
  for (let i = 0; i < SIZE * SIZE; i++) {
    const [c, h] = texel((i % SIZE) / SIZE, Math.floor(i / SIZE) / SIZE);
    for (const [layer, k] of layers) {
      px.set([...c.map(w => w * k), 255 * h], (layer * SIZE * SIZE + i) * 4);
    }
  }
};
