// The Tesla gun's ring: lightning that runs out all round the shooter, off the floor and at the
// height of a man's waist, so that he sees it go by his foes.
import { TESLA, ZAP } from '../beams/constants';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { LOOPS, SPOKES, TONGUE, TONGUES } from './constants';
import { strand } from './strand';

const STEPS = 40;

/** Appends the ring round `p` (the shooter's feet), `size` metres at its widest, `age` seconds old: a new shape each frame. */
export const discharged = (
  out: Out,
  p: Vec3,
  size: number,
  age: number,
  eye: Vec3,
  rnd: () => number,
) => {
  // Out to its radius in a third of its time.
  const k = age / TESLA;
  const [r, fade] = [size * Math.min(1, Math.sqrt(3 * k)), 1 - k];
  const at = (a: number, q: number, h: number): Vec3 => [
    p[0] + Math.cos(a) * q,
    p[1] + h,
    p[2] + Math.sin(a) * q,
  ];
  const zig = (line: Vec3[], w: number, tip = w) =>
    strand(out, line, ZAP, i => (w + ((tip - w) * i) / (line.length - 1)) * fade, eye, 0.35);
  LOOPS.forEach((h, n) => {
    const loop = Array.from({ length: STEPS + 1 }, (_, i) =>
      at((i * 2 * Math.PI) / STEPS, r * (1 + 0.04 * rnd()), h + 0.12 * (1 + n) * rnd()),
    );
    loop[STEPS] = loop[0];
    zig(loop, 1.6 - 0.6 * n);
  });
  // Bolts standing on it, then those out to it from the chest.
  for (let j = 0; j < TONGUES; j++) {
    const a = ((j + rnd() * 0.5) * 2 * Math.PI) / TONGUES;
    const h = TONGUE * (0.75 + 0.25 * rnd());
    zig(
      [0, 1, 2, 3, 4, 5].map(i => at(a + 0.05 * rnd(), r * (1 + 0.05 * rnd()), (h * i) / 5)),
      1,
      0.2,
    );
  }
  for (let j = 0; j < SPOKES; j++) {
    const a = rnd() * Math.PI;
    zig(
      [0, 1, 2, 3, 4].map(i => at(a + (i % 4 && rnd() * 0.2), (r * i) / 4, 1 - 0.2 * i)),
      0.8,
    );
  }
};
