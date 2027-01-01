// The gate red came in by (docs/JARL.md): a portal of steel, the Jarl's war mask over the way, its doors shut
// behind them, a bowl of fire on the wall either side.
import { FLOOR, GATE } from '../../shared/den/data';
import { gy, ink } from '../hulk/common';
import { EMBER, FIRES, PORTAL, WALL } from './data';
import {
  DARK,
  STEEL,
  bolt,
  cutRect,
  facing,
  flat,
  lamp,
  lit,
  plate,
  plating,
  rect,
  spear,
  standing,
  warMask,
} from './steel';
import type { Pt } from './steel';

const Z1 = FLOOR[3];

export const gate = () => {
  const { x, half } = GATE;
  const { half: w, high, beam, doors, mask } = PORTAL;
  const z = Z1 + 0.6;
  const g = gy(x, z);
  // Its x runs toward low x, as he sees it from the floor.
  const to = facing([x, g, z], [0, 0, -1]);
  for (const s of [-1, 1]) {
    const c = s * half;
    const side = (pts: readonly Pt[]): Pt[] => pts.map(([u, v]) => [c + s * u, v]);
    // The post, its shin and its shoulder in a second plate, a lamp up it.
    plate(
      to,
      side([
        [-w, -0.5],
        [w + 0.1, -0.5],
        [w - 0.08, high],
        [-w + 0.18, high],
      ]),
      { z: -0.5, deep: 0.94, cut: 0.07, back: true },
    );
    plate(
      to,
      side([
        [-w - 0.1, -0.5],
        [w + 0.2, -0.5],
        [w + 0.14, 1.5],
        [0.1, 2],
        [-w - 0.02, 1.5],
      ]),
      { z: -0.55, deep: 1.1, cut: 0.07, back: true, m: plating(WALL.light) },
    );
    plate(
      to,
      side([
        [-w - 0.02, 4.5],
        [0.05, 4.1],
        [w + 0.08, 4.5],
        [w + 0.02, 5.9],
        [-w + 0.06, 5.9],
      ]),
      { z: -0.55, deep: 1.08, cut: 0.07, back: true, m: plating(WALL.light) },
    );
    lamp(to, [c, 2.35], [c, 3.85], 0.45, 0.09);
    lamp(to, [c - 0.22, 0.95], [c + 0.22, 0.95], 0.56, 0.06);
    for (const y of [0.35, 4.85, 5.55]) {
      bolt(to, [c, y], y < 1 ? 0.55 : 0.53, 0.09);
    }
    spear(to, c + s * 0.04, high, 1.1, 0.26, 0);
    // The beam's half: it rises to its end, past the post.
    const [b0, b1] = beam;
    plate(
      to,
      [
        [0, b0 + 0.12],
        [s * (half - 0.3), b0],
        [s * (half + 1.5), b0 + 0.5],
        [s * (half + 1.7), b1 + 0.35],
        [s * (half + 0.6), b1],
        [0, b1],
      ],
      { z: -0.36, deep: 0.6, cut: 0.07, back: true },
    );
    plate(to, cutRect(s * 2.9 - 1.1, b0 + 0.2, s * 2.9 + 1.1, b1 - 0.14, 0.14), {
      z: 0.2,
      deep: 0.08,
      m: plating(WALL.light),
    });
    lamp(to, [s * 2.1, (b0 + b1) / 2 + 0.03], [s * 3.7, (b0 + b1) / 2 + 0.03], 0.285, 0.07);
    // A leaf of the doors: three plates, the seam between the two leaves a slanting light.
    const cut = (y: number) => 0.45 - (0.9 * y) / doors;
    const leaf = (y0: number, y1: number, k: number) => {
      const [e0, e1] = [s * 0.05 + cut(y0), s * 0.05 + cut(y1)];
      const far = s * (half - w);
      plate(
        to,
        [
          [e0, y0],
          [far, y0],
          [far, y1],
          [e1, y1],
        ],
        { z: 0.1, deep: 0.36, cut: 0.05, m: plating(WALL.light * k), back: true },
      );
    };
    leaf(-0.4, 0.66, 0.72);
    leaf(0.72, 1.44, 1);
    leaf(1.5, doors, 0.86);
    for (const u of [1.3, 2.5, 3.7]) {
      plate(to, rect(s * u - 0.1, -0.4, s * u + 0.1, doors - 0.1), {
        z: 0.4,
        deep: 0.14,
        cut: 0.05,
      });
      bolt(to, [s * u, 1.1], 0.54, 0.06);
    }
    for (const u of [1.9, 3.1]) {
      lamp(to, [s * (u - 0.25), 1.24], [s * u, 0.94], 0.466, 0.05);
      lamp(to, [s * u, 0.94], [s * (u + 0.25), 1.24], 0.466, 0.05);
    }
    for (const u of [0.7, 1.9, 3.1, 4.2]) {
      spear(to, s * u, doors, 0.34, 0.11, 0.28);
    }
  }
  plate(to, rect(-half + w, -0.4, half - w, doors - 0.06), {
    ...{ z: 0, deep: 0.12, cut: 0.01, back: true, m: DARK, rim: DARK },
  });
  // The seam's light, behind the leaves.
  flat(
    to,
    [
      [0.3, -0.4],
      [0.75, -0.4],
      [-0.3, 2.15],
      [-0.75, 2.15],
    ],
    0.16,
    lit(0.6),
  );
  // The lock across it.
  plate(to, cutRect(-0.55, 0.72, 0.55, 1.44, 0.2), { z: 0.42, deep: 0.12, cut: 0.05 });
  lamp(to, [-0.28, 1.08], [0.28, 1.08], 0.545, 0.07, 0.8);
  for (const u of [-0.42, 0.42]) {
    bolt(to, [u, 1.08], 0.54, 0.05);
  }
  // What holds the mask: a shield behind it.
  plate(
    to,
    [
      [0, 5.55],
      [1.05, 6.3],
      [1.3, 7.3],
      [0.75, 8.25],
      [-0.75, 8.25],
      [-1.3, 7.3],
      [-1.05, 6.3],
    ],
    { z: -0.5, deep: 0.82, cut: 0.1, back: true },
  );
  warMask([x, g + 5.6, z - 1.15], 0, mask, -0.36);
  for (const [fx, fz, up] of FIRES) {
    bowl(fx, fz, up);
  }
};

/** A bowl of steel on the wall, coals in it. */
const bowl = (x: number, z: number, up: number) => {
  for (let i = 0; i < 4; i++) {
    const to = standing(x, z, (i * Math.PI) / 2);
    plate(
      ([u, v, w]) => to([u * (1 + 0.5 * v), up - 0.75 + v, w + 0.42 * v]),
      rect(-0.42, 0, 0.42, 0.7),
      { z: 0.34, deep: 0.08, cut: 0.03, back: true, m: i % 2 ? STEEL : DARK },
    );
  }
  const g = gy(x, z) + up - 0.18;
  const top = facing([x, g, z], [0, 0, 1]);
  flat(([u, v]) => top([u, 0, v]), rect(-0.6, -0.6, 0.6, 0.6), 0, ink(EMBER, 1, -2));
};
