// The landing's own TEX.STONE, the cliffs' rock (the user, 2026-12-22 and 2027-01-01: neither the granite's
// 6 cm crystals, "like pebbles", nor bare grey stone, "uniform grey"): a bedded sandstone, fine uneven
// laminae along u, hairline cracks across them, pits worn by the spray. The map's shader lays the
// layer twice and blends it (render/shader/frag.ts), so that its tile does not show. Colour and height.
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { fbm, noise } from '../../../shared/maths/noise';
import { TEX } from '../../../shared/types';
import { mix } from '../../mesh';
import { SIZE } from '../../render/textures';

const [PALE, WARM, DARK, CRACK]: [number, number, number][] = [
  [186, 181, 170],
  [164, 151, 130],
  [112, 110, 106],
  [56, 53, 50],
];

/** The same rock worn pale by hands and boots, the climbs' tops (column.ts), in a layer nothing else here wears: how much lighter. */
const WORN = 1.24;

/** Paints the two layers over `px`, every layer of the landing's textures. */
export const sandstone = (px: Uint8ClampedArray): Uint8ClampedArray => {
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const [u, v] = [i / SIZE, j / SIZE];
      const broad = fbm(u * 4, v * 4, 311, 4, 4);
      // The laminae wander with the broad tones.
      const bed = noise(u * 4, ((v + 0.16 * (broad - 0.5) + 1) % 1) * 24, 313, 24);
      const fine = noise(u * 48, v * 48, 315, 48);
      const ridge = Math.abs(fbm(u * 3, v * 3, 317, 4, 3) - 0.5);
      const crack = clamp(1 - ridge * 60) * clamp((noise(u * 4, v * 4, 319, 4) - 0.55) * 5);
      const [a, b] = [Math.floor(u * 32), Math.floor(v * 32)];
      const r = hash(a, b, 321);
      const pit =
        r < 0.12
          ? clamp(1.3 - Math.hypot(((u * 32) % 1) - 0.5, ((v * 32) % 1) - 0.5) / (0.12 + 2 * r))
          : 0;
      let c = mix(PALE, WARM, clamp(1.7 * broad - 0.35));
      c = mix(c, DARK, clamp(0.75 * clamp((0.4 - bed) * 1.5) + 0.5 * clamp(0.48 - broad) * 3.4));
      c = mix(c, CRACK, clamp(0.6 * crack + 0.5 * pit));
      const grain = 0.86 + 0.16 * fine + 0.12 * hash(i, j, 323);
      const h = 0.2 + 0.18 * bed + 0.55 * broad + 0.1 * fine - 0.15 * crack - 0.25 * pit;
      for (const [layer, k] of [
        [TEX.STONE, 1],
        [TEX.TILE, WORN],
      ]) {
        px.set(
          [...c.map(w => w * grain * k), 255 * clamp(h)],
          (layer * SIZE * SIZE + j * SIZE + i) * 4,
        );
      }
    }
  }
  return px;
};
