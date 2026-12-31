// The crossbow's magazine: a long box curved as an AK-47's, yellow between two blue bands, its bolts
// glowing through a slit in each flank.
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { quad, vertex } from '../../shape/emit';
import { AMBER, BANDS_DOWN, BLUE, DARK, FLANK, FLOOR, MAG, SLIT, YELLOW } from './data';
import { at, forged, matt, solidOf } from './kit';

const INKS = [forged(DARK), matt(BLUE), matt(YELLOW)];

/** The point `down` the arc, `ahead` of its middle line and `x` to the right. */
export const inMag = (x: number, down: number, ahead: number): Vec3 => {
  const [f, y, r] = MAG;
  const [s, c] = [Math.sin(down / r), Math.cos(down / r)];
  return at(x, y - (r - ahead) * s, f + r - (r - ahead) * c);
};

/** How far out the flank is, `ahead` of the middle line. */
const outAt = (ahead: number) => {
  const i = FLANK.findIndex(p => p[1] >= ahead);
  const [[a, d], [b, e]] = [FLANK[i - 1], FLANK[i]];
  return a + ((b - a) * (ahead - d)) / (e - d);
};

export const magazine = (out: number[], lod: Lod) => {
  // Fluted in hand, its edges cut near, a plain box far.
  const side = [[FLANK[1], FLANK[5]], [FLANK[0], FLANK[1], FLANK[5], FLANK[6]], FLANK][lod].map(
    ([x, d]) => [x, lod ? d : Math.sign(d) * FLANK[6][1]],
  );
  const section = [...side, ...side.map(([x, d]) => [-x, d]).reverse()];
  const ring = (down: number, more = 0) =>
    section.map(([x, d]) => inMag(x + Math.sign(x) * more, down, d + Math.sign(d) * more));
  for (const [from, to, ...rest] of BANDS_DOWN) {
    const n = rest[lod];
    solidOf(
      out,
      Array.from({ length: n + 1 }, (_, i) => ring(from + ((to - from) * i) / n)),
      INKS[rest[3]],
      // Far, there is no floor plate: the last band is shut.
      !lod && to == FLOOR[0],
    );
  }
  if (!lod) {
    return;
  }
  const [from, to, proud] = FLOOR;
  solidOf(out, [ring(from, proud), ring(to, proud)], INKS[0]);
  const [first, step, high, count, back, front] = SLIT;
  const long = count * step;
  for (const s of [-1, 1]) {
    const n: Vec3 = [s, 0, 0];
    /** A patch of the flank from `top` to `foot` down the arc, `more` past the slit's edges and `lift` out of it. */
    const patch = (
      top: number,
      foot: number,
      more: number,
      lift: number,
      ink: number[],
      l: number,
    ) => {
      const q = [
        [top, back - more],
        [top, front + more],
        [foot, front + more],
        [foot, back - more],
      ].map(([down, d]) => inMag(s * ((lod > 1 ? outAt(d) : FLANK[1][0]) + lift), down, d));
      quad(
        q,
        () => n,
        j => vertex(out, q[j], n, ink, l),
      );
    };
    // The bed in two halves, to follow the arc.
    for (const half of [0, 1]) {
      const from = first - (step - high) + (long * half) / 2;
      patch(from, from + (long + step - high) / 2 + 0.0005, 0.003, 0.0003, DARK, -1);
    }
    for (let i = 0; i < count; i++) {
      patch(first + i * step, first + i * step + high, 0, 0.0007, AMBER, -2);
    }
  }
};
