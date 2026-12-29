// The dropship's flanks: the sponsons and their doors.
import { paired } from '../caves/ship/kit';
import { BRIGHT, DARK, FRAME, IRON, PALE, PLATE, RIVETS, SPONSON } from './data';
import { box, drawn, plateOn, wedge } from './solid';
import type { Quad } from './solid';

export const flanks = (all: number[], lod: number, paint: number[]) =>
  paired(all, o => {
    const { at, x, doors, y } = SPONSON;
    const [inner, out] = x;
    // Its inner face is in the hull.
    drawn(o, at, 'x', inner, out, PLATE, { bevel: lod > 2 ? 0.06 : 0, but: lod ? [0] : [0, 3, 5] });
    box(o, [out + 0.02, 2.23, 0], [0.03, 0.06, SPONSON.strip], paint, { but: [2, 4, 5], foot: 1 });
    if (!lod) {
      return;
    }
    doors.forEach((z, k) => door(o, lod, [out, y, z], k));
    if (lod > 2) {
      details(o, out);
    }
  });

/** A door in its dark frame, latched and hinged; the front one breathes: louvres, looking down. */
const door = (o: number[], lod: number, [x, y, z]: [number, number, number], k: number) => {
  const [a, b] = SPONSON.door;
  const at = (e: number): Quad => [
    [x, y - b - e, z + a + e],
    [x, y - b - e, z - a - e],
    [x, y + b + e, z - a - e],
    [x, y + b + e, z + a + e],
  ];
  const from: [number, number, number] = [0, y, z];
  const fine = lod > 2;
  const louvred = k === 1;
  if (fine) {
    plateOn(o, at(0.035), DARK, { from, t: 0.008, lod: 2, seed: 0 });
  }
  const rivets = louvred ? 0 : RIVETS;
  plateOn(o, at(0), louvred ? PLATE : PALE, { from, t: 0.05, lod, seed: 31 + k, wear: 1, rivets });
  if (!fine) {
    return;
  }
  const face = x + 0.05;
  if (louvred) {
    for (let s = 0; s < 6; s++) {
      const h = y + 0.27 - 0.108 * s;
      const slat = (d: number, w: number): Quad => [
        [face, h + d, z + 0.3],
        [face + w, h + d, z + 0.3],
        [face + w, h + d, z - 0.3],
        [face, h + d, z - 0.3],
      ];
      wedge(o, slat(-0.03, 0.045), slat(0.035, 0.008), FRAME, { foot: 1 });
      box(o, [face, h - 0.045, z], [0.012, 0.016, 0.3], DARK, { foot: 1 });
    }
    return;
  }
  box(o, [face, y, z - 0.27], [0.012, 0.09, 0.055], DARK);
  box(o, [face + 0.012, y, z - 0.27], [0.018, 0.06, 0.018], BRIGHT);
  for (const h of [-0.24, 0.24]) {
    box(o, [face, y + h, z + 0.37], [0.03, 0.055, 0.05], IRON, { bevel: 0.012 });
  }
};

const details = (o: number[], out: number) => {
  // The step along its foot, on brackets.
  box(o, [out + 0.05, 1.22, 0], [0.08, 0.022, 0.94], IRON, { worn: 1.6 });
  for (const z of [-0.8, 0, 0.8]) {
    box(o, [out, 1.18, z], [0.08, 0.045, 0.03], FRAME);
  }
  // Tie-down rings over the doors.
  for (const z of [-0.49, 0.49]) {
    box(o, [out + 0.03, 2.13, z], [0.03, 0.015, 0.07], BRIGHT, { bevel: 0.01 });
  }
};
