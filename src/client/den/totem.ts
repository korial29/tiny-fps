// The den's carved totems (docs/JARL.md), covers two men wide: a great trunk cut into three masks
// one over the other on each of its two faces, painted blood red and pitch black, tusks and teeth of
// bone, eyes lit from within, the horned helm's horns at its head and skulls hung round its waists.
import { walked } from '../../shared/beach';
import { TOTEMS } from '../../shared/den/data';
import { TEX } from '../../shared/types';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { frames, section, skin } from '../shape/sweep';
import { face, ink, o, off, tex } from '../hulk/common';
import type { Mat, V } from '../hulk/types';
import { BLOOD, EYES, HORN, PITCH } from './data';
import { IVORY, ROPE, beast, man, trunk } from './shapes';

const CARVED = tex(TEX.WOOD, 0.72, 0.7, true);
const [RED, BLACK] = [ink(BLOOD), ink(PITCH)];
const EYE: Mat = { l: -2, c: EYES, s: 1 };

/** A totem's trunk: its radius over its height, a waist under each mask. */
const RINGS: readonly [number, number][] = [
  [-0.4, 1.02],
  [0.12, 1.02],
  [0.22, 0.9],
  [0.34, 0.98],
  [1.55, 1],
  [1.72, 0.86],
  [1.9, 0.86],
  [2.02, 0.97],
  [3.2, 0.98],
  [3.36, 0.84],
  [3.52, 0.84],
  [3.64, 0.95],
  [4.95, 0.93],
  [5.2, 0.7],
];

/** A solid with flat faces from its outline in front (across, up, out) and the same `deep` further in, shrunk to nothing there: carved out of the trunk. */
const carve = (P: (p: V) => V, front: V[], deep: number, m: Mat, k = 1) => {
  const back = front.map(([x, y, z]) => [x * 1.04, y, z - deep]);
  const c = P(front.reduce((s, p) => s.map((v, i) => v + p[i] / front.length), [0, 0, -deep]));
  face(front.map(P), m, c, k);
  front.forEach((p, i) => {
    const j = (i + 1) % front.length;
    face([p, front[j], back[j], back[i]].map(P), m, c, 0.8 * k);
  });
};

/** One mask on the face `P` maps, its chin at `y`, `kind` 0 to 2: each its own paint and mouth. */
const mask = (P: (p: V) => V, y: number, kind: number) => {
  const at = (x: number, u: number, z: number): V => [x, y + u, z];
  for (const s of [-1, 1]) {
    // The brow, heavy, falling to the nose; the socket under it, its eye; the cheek.
    carve(
      P,
      [
        at(s * 0.05, 0.92, 1.16),
        at(s * 0.1, 1.1, 1.1),
        at(s * 0.72, 1.32, 0.86),
        at(s * 0.76, 1.12, 0.9),
      ],
      0.35,
      kind === 1 ? BLACK : RED,
    );
    const eye = (g: number, z: number): V[] => [
      at(s * (0.14 - g), 0.86 - g, z + 0.02),
      at(s * (0.18 - g), 0.95 + g, z + 0.02),
      at(s * (0.56 + g), 1.09 + g, z - 0.14),
      at(s * (0.5 + g), 0.84 - g, z - 0.12),
    ];
    const inside = P(at(0, 0.9, 0));
    face(eye(0.05, 1.035).map(P), BLACK, inside);
    face(eye(-0.045, 1.05).map(P), EYE, inside);
    carve(
      P,
      [
        at(s * 0.3, 0.42, 1.02),
        at(s * 0.26, 0.7, 1.04),
        at(s * 0.7, 0.8, 0.86),
        at(s * 0.74, 0.46, 0.84),
      ],
      0.25,
      kind === 1 ? RED : CARVED,
      kind === 1 ? 1 : 1.25,
    );
    // The tusk, up from the lower jaw (or down from the upper one).
    const [t0, t1] = kind === 2 ? [0.42, 0.02] : [0.14, 0.62];
    trunk(P(at(s * 0.4, t0, 0.98)), P(at(s * 0.45, t1, 1.14)), 0.065, 0.045, IVORY, {
      n: 6,
      tip: 0.12,
      end: IVORY,
      s: kind,
    });
  }
  // The nose, a wedge; the mouth, dark, its teeth.
  carve(
    P,
    [at(-0.17, 0.5, 1.17), at(0.17, 0.5, 1.17), at(0.07, 0.98, 1.12), at(-0.07, 0.98, 1.12)],
    0.3,
    kind === 1 ? CARVED : BLACK,
    1.2,
  );
  const mouth = P(at(0, 0.3, 0));
  face(
    [at(-0.52, 0.4, 0.93), at(0.52, 0.4, 0.93), at(0.42, 0.08, 0.96), at(-0.42, 0.08, 0.96)].map(P),
    BLACK,
    mouth,
  );
  face(
    [at(-0.3, 0.41, 1.03), at(0.3, 0.41, 1.03), at(0.27, 0.07, 1.03), at(-0.27, 0.07, 1.03)].map(P),
    BLACK,
    mouth,
  );
  for (let i = -2; i <= 2; i++) {
    const [x, w] = [i * 0.115, 0.05];
    face([at(x - w, 0.41, 1.05), at(x + w, 0.41, 1.05), at(x, 0.25, 1.06)].map(P), IVORY, mouth);
    face(
      [at(x - w, 0.07, 1.05), at(x + w, 0.07, 1.05), at(x + 0.03, 0.2, 1.06)].map(P),
      IVORY,
      mouth,
      0.85,
    );
  }
  // The lip under it.
  carve(
    P,
    [at(-0.5, -0.08, 0.95), at(0.5, -0.08, 0.95), at(0.4, 0.07, 1.06), at(-0.4, 0.07, 1.06)],
    0.3,
    kind === 1 ? BLACK : RED,
    0.9,
  );
};

/** The horns at its head, out and up from its temples. */
const horns = (P: (p: V) => V) => {
  for (const s of [-1, 1]) {
    const path = [
      [0.7, 4.7, 0.1],
      [1.2, 4.8, 0.12],
      [1.65, 5.15, 0.16],
      [1.82, 5.75, 0.24],
      [1.6, 6.35, 0.36],
    ].map(([x, y, z]) => P([s * x, y, z]) as Vec3);
    const r = [0.24, 0.21, 0.165, 0.1, 0.02];
    const rings = frames(path, [0, 1, 0], false, [1, 0, 0]).map(([, a, b], i) =>
      section(path[i], a, b, r[i], r[i], 9),
    );
    const top = path[4][1];
    skin(
      o,
      [...rings, [path[4]]],
      p => {
        const k = 1 + 2.2 * Math.max((p[1] - top + 1.2) / 1.2, 0) ** 2;
        return [HORN[0] * k, HORN[1] * k, -1, HORN[2] * k];
      },
      true,
      true,
    );
  }
};

/** Both totems. */
export const totems = () => {
  TOTEMS.forEach(([x, z, yaw], n) => {
    const y = walked(x, z);
    const [r, , f] = basis(yaw, 0);
    const local =
      (s: number) =>
      ([a, b, c]: V): V =>
        off(off([x, y + b, z], r, s * a), f, s * c);
    const N = 12;
    RINGS.slice(1).forEach(([h, R], i) => {
      const [h0, R0] = RINGS[i];
      const P = local(1);
      const band = i === 5 || i === 9;
      for (let k = 0; k < N; k++) {
        const at = (j: number, q: number, u: number) => {
          const a = (2 * Math.PI * (j + 0.5)) / N;
          return P([q * Math.cos(a), u, q * Math.sin(a)]);
        };
        face(
          [at(k, R0, h0), at(k + 1, R0, h0), at(k + 1, R, h), at(k, R, h)],
          band ? ROPE : CARVED,
          P([0, (h + h0) / 2, 0]),
          (0.62 + 0.38 * Math.min(h / 1.2, 1)) * (0.92 + 0.16 * ((k * 7 + n) % 3) * 0.5),
        );
      }
    });
    // Its head, closed.
    trunk([x, y + 5.15, z], [x, y + 5.35, z], 0.72, 0.5, CARVED, { n: 12 });
    for (const s of [1, -1]) {
      [0.38, 2.04, 3.66].forEach((h, k) => mask(local(s), h, (k + n + (s < 0 ? 1 : 0)) % 3));
    }
    horns(local(1));
    // Skulls hung at its waists, on its two sides; a beast's at its head.
    for (const s of [-1, 1]) {
      for (const [h, d] of [
        [1.62, 0.9],
        [3.26, 0.88],
      ]) {
        const at = local(1)([s * d, h, 0.12]);
        man(at, yaw - (s * Math.PI) / 2, 0, 1.25, 0.1 * s);
      }
    }
    beast([x, y + 5.3, z], yaw, -0.1, 0.95);
  });
};
