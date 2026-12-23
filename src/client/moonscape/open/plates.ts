// What men laid on the open Tranquility's ground, drawn: the squares' concrete, the raised pads' and the
// bridges' steel, their paint; the lights along the ways; the ships' pads and the jeeps' bays
// (gen/open/pools.ts).
import type { OpenDef } from '../../../shared/gen/open/types';
import { SURF } from '../../../shared/gen/open/types';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { flat } from '../../open/kit';
import { pads } from '../../open/pads';
import { texLevel } from '../../shape/textured';
import { AMBER, BEACON, DARK, KERB, LIFT, ORANGE, WHITE } from './data';

/** The plates into `o`, each in its texture and its tint (`light` packs it, shape/textured.ts lightOf()); a square's edge in steel. */
export const plates = (o: number[], open: OpenDef, light: (tint?: Vec3) => number) => {
  for (const { q, h, top, tint, surf } of open.floors) {
    if (top === TEX.STONE) {
      continue;
    }
    const y = open.ground + h;
    texLevel(o, q[0], q[1], q[2], q[3], y, top, light(tint));
    if (surf === SURF.PLAZA) {
      const t = 0.35;
      const [a, b, c, d] = q;
      for (const s of [
        [a, b, c, b + t],
        [a, d - t, c, d],
        [a, b + t, a + t, d - t],
        [c - t, b + t, c, d - t],
      ]) {
        flat(o, s, y + 0.012, KERB, -1);
      }
    }
  }
};

/** The paint and the lights into `o`. */
export const marks = (o: number[], open: OpenDef) => {
  for (const { q, h, k } of open.marks) {
    const y = open.ground + h + LIFT;
    if (k === 'inlay') {
      flat(o, q, y, AMBER, -1);
    } else if (k === 'edge') {
      // A way on the bare ground has no line: a lamp sunk every few metres.
      const [w, l] = [q[2] - q[0], q[3] - q[1]];
      const long = Math.max(w, l);
      const n = Math.max(1, Math.round(long / BEACON.every));
      for (let i = 0; i < n; i++) {
        const s = (long * (i + 0.5)) / n;
        const [x, z] = w > l ? [q[0] + s, (q[1] + q[3]) / 2] : [(q[0] + q[2]) / 2, q[1] + s];
        const r = BEACON.half;
        flat(o, [x - 2 * r, z - 2 * r, x + 2 * r, z + 2 * r], y - 0.01, KERB, -1);
        flat(o, [x - r, z - r, x + r, z + r], y, BEACON.rgb, -2);
      }
    }
  }
  pads(o, open, { ground: DARK, line: WHITE, edge: AMBER, bay: ORANGE, lamp: BEACON.rgb });
};
