// The hill's short grass (the user, 2027-01-02: it read as green paint), in a layer of the landing's textures nothing else
// there draws: blades in tufts, each tuft leaning its own way, green ones and dry ones, over dark soil that shows between them.
// Colour, and height, by which the grass thins out at its edge (trench/glsl.ts).
import { hash } from '../../../shared/maths/hash';
import { noise } from '../../../shared/maths/noise';
import { mix } from '../../mesh';
import { SIZE } from '../../render/textures';
import { layered } from '../layers';
import { TURF_TEX } from './data';

type Rgb = [number, number, number];
const SOIL: Rgb[] = [
  [58, 46, 34],
  [108, 88, 64],
];
/** A blade's root and tip: green, yellowed, dead. */
const BLADES: [Rgb, Rgb][] = [
  [
    [58, 74, 34],
    [138, 160, 84],
  ],
  [
    [84, 86, 44],
    [176, 170, 98],
  ],
  [
    [104, 88, 54],
    [206, 184, 124],
  ],
];
/** Tufts a tile, blades a tuft; a blade's length, texels. */
const [TUFTS, EACH, LONG] = [150, 15, [6, 9]];

/** Paints the layer over `px`, every layer of the landing's textures. */
export const mow = (px: Uint8ClampedArray): Uint8ClampedArray => {
  const rgb: number[][] = [];
  const high = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const [u, v] = [(i % SIZE) / SIZE, Math.floor(i / SIZE) / SIZE];
    const n = 0.6 * noise(u * 9, v * 9, 541, 9) + 0.4 * noise(u * 40, v * 40, 543, 40);
    rgb.push(mix(SOIL[0], SOIL[1], n));
    high[i] = 0.2 * n;
  }
  for (let t = 0; t < TUFTS; t++) {
    const q = (k: number) => hash(t, k, 545);
    const [x, y, way, tall] = [SIZE * q(0), SIZE * q(1), 2 * Math.PI * q(2), 0.55 + 0.45 * q(3)];
    for (let b = 0; b < EACH; b++) {
      const h = (k: number) => hash(t * 32 + b, k, 547);
      const a = way + 2.6 * (h(0) - 0.5);
      const r = 5 * Math.sqrt(h(1));
      const [bx, by] = [x + r * Math.cos(6.28 * h(2)), y + r * Math.sin(6.28 * h(2))];
      const long = LONG[0] + LONG[1] * h(3);
      const [root, tip] = BLADES[h(4) < 0.62 ? 0 : h(4) < 0.86 ? 1 : 2];
      const bend = 0.9 * (h(5) - 0.5);
      for (let s = 0; s < long; s += 0.5) {
        const f = s / long;
        const w = a + bend * f;
        const [px0, py0] = [bx + s * Math.cos(w), by + s * Math.sin(w)];
        const at = (Math.floor(py0) & (SIZE - 1)) * SIZE + (Math.floor(px0) & (SIZE - 1));
        const up = tall * (0.3 + 0.7 * f) * (0.8 + 0.2 * h(6));
        if (up > high[at]) {
          high[at] = up;
          rgb[at] = mix(root, tip, f * (0.7 + 0.3 * h(7)));
        }
      }
    }
  }
  layered(px, [[TURF_TEX.layer, 1]], (u, v) => {
    const i = Math.round(v * SIZE) * SIZE + Math.round(u * SIZE);
    return [rgb[i], high[i]];
  });
  return px;
};
