// The wreck's two pieces among the den's covers (docs/JARL.md), made bulwarks by the Krigare: sharpened
// posts bound to their sides by rails, shields and claw marks of paint between them, skulls on the
// posts. What stands out of the pieces' boxes (shared/den/data.ts CASE, SLAB) is under a hand's width.
import { CASE, SLAB } from '../../shared/den/data';
import { hash } from '../../shared/maths/hash';
import { face, gy, ink } from '../hulk/common';
import type { V } from '../hulk/types';
import { BLOOD } from './data';
import { ROPE, bark, beast, hide, man, shield, trunk } from './shapes';

/** Metres between two posts, about; a post's radius; how far its point is over the piece. */
const BAY = 1.35;
const POST = 0.15;
const OVER = 0.35;

/** Four claw marks of paint down a face: across its middle `x`, from `y`, on the plane z looking to `s`. */
const claws = (x: number, y: number, z: number, s: number, seed: number) => {
  for (let i = 0; i < 4; i++) {
    const h = (k: number) => hash(i, seed * 8 + k, 353);
    const [a, top, l] = [x + (i - 1.5) * 0.2, y + 0.7 + 0.14 * h(0), 1.1 + 0.4 * h(1)];
    const at = (u: number, v: number): V => [a + u - 0.28 * v, top - l * v, z];
    face(
      [at(-0.015, 0), at(0.02, 0), at(0.06, 0.45), at(0.012, 1), at(-0.012, 1), at(-0.05, 0.5)],
      ink(BLOOD, 0.9 + 0.3 * h(2)),
      [a, y, z - s],
    );
  }
};

const bulwark = ([x0, z0, x1, z1, high]: readonly number[], proud: number, seed: number) => {
  const g = gy((x0 + x1) / 2, (z0 + z1) / 2);
  const bays = Math.round((x1 - x0) / BAY);
  for (const s of [-1, 1]) {
    const z = s < 0 ? z0 : z1;
    const yaw = s < 0 ? 0 : Math.PI;
    const h = (i: number, k: number) => hash(i + (s > 0 ? 32 : 0), seed * 8 + k, 359);
    for (let i = 0; i <= bays; i++) {
      const x = x0 + ((x1 - x0) * i) / bays;
      const y = g + high + OVER * (0.4 + 0.9 * h(i, 0));
      const lean = 0.12 * (h(i, 1) - 0.5);
      const skull = (i + seed + (s > 0 ? 1 : 0)) % 3 === 0;
      trunk(
        [x, gy(x, z) - 0.4, z],
        [x + lean, y, z],
        POST,
        POST * 0.85,
        bark(0.7 + 0.3 * h(i, 2)),
        {
          tip: skull ? 0.12 : 0.42,
          s: 200 + seed * 40 + i + (s > 0 ? 20 : 0),
          k: [0.6, 1],
        },
      );
      if (skull) {
        const at = [x + lean, y + 0.02, z];
        if (i % 2) {
          man(at, yaw, -0.15, 1.45, 0.1);
        } else {
          beast(at, yaw, -0.2, 0.62, 0.12 * (h(i, 3) - 0.5));
        }
      }
      for (const v of [0.3, 0.78]) {
        const r = g + high * v;
        trunk([x, r - 0.09, z], [x, r + 0.09, z], POST + 0.03, POST + 0.03, ROPE, { n: 8 });
      }
    }
    for (const v of [0.3, 0.78]) {
      const r = g + high * v;
      trunk(
        [x0 - 0.3, r + 0.08 * (h(1, 5) - 0.5), z + s * 0.09],
        [x1 + 0.3, r + 0.08 * (h(2, 5) - 0.5), z + s * 0.09],
        0.075,
        0.06,
        bark(0.95),
        { n: 6, s: 260 + seed + s, tip: 0.1 },
      );
    }
    for (let i = 0; i < bays; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / bays;
      const kind = (i + seed + (s > 0 ? 2 : 0)) % 4;
      if (kind === 0) {
        shield([x, g + high * 0.55, z + s * 0.12], yaw, 0.05, i + seed);
      } else if (kind === 2) {
        claws(x, g + high * 0.5, z + s * (proud + 0.02), s, i + seed);
      }
    }
  }
};

export const bulwarks = () => {
  // The case's ribs stand 5 cm out of its box (hulk/debris.ts container).
  bulwark(CASE, 0.05, 1);
  bulwark(SLAB, 0.04, 2);
  // A hide over each of the case's ends.
  const [x0, z0, x1, z1] = CASE;
  const z = (z0 + z1) / 2;
  const y = gy(x0, z) + 1.5;
  hide([x0 - 0.05, y, z], [0, 0, 1], [-1, 0, 0], 1.7, 2.1, 21);
  hide([x1 + 0.05, y, z], [0, 0, 1], [1, 0, 0], 1.7, 2.1, 22);
};
