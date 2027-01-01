// The garrison's wall and its gate, and the foot of the leader's tower: what the south street lies between.
import { GARRISON, GATE, HALL, STATUE } from '../../../shared/revolt/data';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { arc, block, lid, ring, roundBox, swept, tube } from '../../shape/rounded';
import type { Rim } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, paint } from '../kit';
import type { Site } from '../kit';

/** Coils of razor wire along a wall's head. */
const wire = (s: Site, x0: number, x1: number, y: number, z: number) => {
  const k = paint(s.out, [0.24, 0.24, 0.25], CHROME);
  const n = Math.round((x1 - x0) * 26);
  tube(
    k,
    Array.from({ length: n + 1 }, (_, i): Vec3 => {
      const a = i * 0.72;
      return [x0 + ((x1 - x0) * i) / n, y + 0.24 + 0.24 * Math.sin(a), z + 0.22 * Math.cos(a)];
    }),
    0.008,
    3,
  );
};

export const garrison = (s: Site) => {
  const wall = s.of(ARCH.WALL, 'base', 1);
  const cap = s.of(ARCH.WALL, 'hall', 0.9);
  const foot = s.of(ARCH.PODIUM, 'far', 1);
  // Its huts are the camp's (camp.ts).
  GARRISON.slice(0, 4).forEach(([x0, x1, , y1, z0, z1], i) => {
    const post = i === 2 || i === 3;
    const plan = roundBox(x0, x1, z0, z1, i < 2 ? 0.14 : post ? 0.3 : 0.4, 4);
    swept(foot, plan, [
      [0.05, 0],
      [0.05, 0.42],
      [0, 0.5],
    ]);
    swept(wall, plan, [
      [0, 0.5],
      [0, y1 - 0.4],
    ]);
    swept(
      cap,
      plan,
      [
        [0, y1 - 0.4],
        [0.08, y1 - 0.34],
        [0.1, y1 - 0.1],
        [0.04, y1],
        [-0.1, y1 + 0.004],
      ],
      true,
    );
    if (i < 2) {
      wire(s, x0, x1, y1, (z0 + z1) / 2);
      // Ribs cast in the wall.
      for (let x = x0 + 1.4; x < x1 - 0.6; x += 2.4) {
        for (const [z, e] of [
          [z0, -1],
          [z1, 1],
        ]) {
          swept(
            wall,
            roundBox(
              x - 0.16,
              x + 0.16,
              Math.min(z, z + e * 0.14),
              Math.max(z, z + e * 0.14),
              0.05,
              2,
            ),
            [
              [0.06, 0],
              [0.06, 0.5],
              [0, 0.6],
              [0, y1 - 0.5],
              [-0.1, y1 - 0.36],
            ],
            true,
          );
        }
      }
    }
    if (post) {
      // A lamp behind its grille on each post, and the hinges of its gate.
      const x = (x0 + x1) / 2;
      block(
        paint(s.out, [0.6, 1.5, 0.9], LIGHT),
        [x - 0.16, 3.7, z0 - 0.1],
        [x + 0.16, 3.95, z0 + 0.04],
        0.06,
      );
      for (const o of [-0.1, 0, 0.1]) {
        rod(
          paint(s.out, [0.1, 0.1, 0.1], CHROME),
          [x + o, 3.64, z0 - 0.13],
          [x + o, 4, z0 - 0.13],
          0.012,
          5,
        );
      }
      const e = x < 0 ? 1 : -1;
      for (const y of [0.7, 3]) {
        rod(
          paint(s.out, [0.08, 0.08, 0.08], CHROME),
          [e * -GATE.half, y, 29.3],
          [e * -GATE.half, y + 0.3, 29.3],
          0.07,
          9,
        );
      }
    }
  });
};

/** The leader's tower at the street: granite between tall bays of glass, a canopy on a curve, its doors shut by the relays' gate. */
export const lobby = (s: Site) => {
  const { x, z0, z1, top, gate, lintel } = HALL;
  const stone = s.of(ARCH.PODIUM, 'hall', 1);
  const glass = s.of(ARCH.CURTAIN, 'far', 1.1);
  const plan = roundBox(-x, x, z0, z1, 0.16, 3);
  // A hair over the hall's own brushes, which are drawn for its room.
  for (const [a, b] of [
    [-x + 0.16, -gate],
    [gate, x - 0.16],
  ]) {
    const front: Rim[] = [
      [b, z1, 0, 1],
      [a, z1, 0, 1],
    ];
    swept(stone, front, [
      [0.08, 0],
      [0.08, 0.5],
      [0.015, 0.6],
      [0.015, top],
    ]);
  }
  swept(
    stone,
    [
      [gate, z1, 0, 1],
      [-gate, z1, 0, 1],
    ],
    [
      [0.015, lintel],
      [0.015, top],
    ],
  );
  plan.slice(1).forEach((b, i) => {
    const a = plan[i];
    if (Math.abs(a[1] - z1) < 0.01 && Math.abs(b[1] - z1) < 0.01) {
      return;
    }
    swept(
      stone,
      [a, b],
      [
        [0.08, 0],
        [0.08, 0.5],
        [0.015, 0.6],
        [0.015, top],
      ],
    );
  });
  swept(s.of(ARCH.WALL, 'hall', 1.1), plan, [
    [0, top - 0.9],
    [0.18, top - 0.8],
    [0.2, top - 0.2],
    [0.34, top - 0.14],
    [0.34, top - 0.02],
    [0.24, top + 0.06],
    [-1.4, top + 0.06],
  ]);
  swept(paint(s.out, [1.4, 0.5, 0.1], LIGHT), plan, [
    [0.205, top - 0.56],
    [0.23, top - 0.54],
    [0.23, top - 0.46],
    [0.205, top - 0.44],
  ]);
  // Tall bays with round heads on the front and the sides.
  const d = dice(811);
  const bay = (at: (o: number, y: number, e: number) => Vec3, w: number) => {
    const head = (r: number): Vec3[] =>
      Array.from({ length: 11 }, (_, i) =>
        at(r * Math.cos((Math.PI * i) / 10), 5.1 + r * Math.sin((Math.PI * i) / 10), 0.03),
      );
    const on = d() > 0.45;
    facet(
      on ? paint(s.out, [0.5, 0.3, 0.12], LIGHT) : glass,
      [at(-w, 0.9, 0.03), at(w, 0.9, 0.03), ...head(w)],
      at(0, 2, -1),
    );
    const trim = s.of(ARCH.WALL, 'hall', 1);
    tube(
      trim,
      [
        at(-w, 0.7, 0.05),
        ...head(w)
          .reverse()
          .map(([a, b, c]): Vec3 => [a, b, c]),
        at(w, 0.7, 0.05),
      ],
      0.1,
      7,
    );
    const bronze = paint(s.out, [0.16, 0.09, 0.04], CHROME);
    for (const o of [-0.33, 0.33]) {
      rod(bronze, at(w * o, 0.9, 0.06), at(w * o, 5.1 + w * 0.92, 0.06), 0.03, 6);
    }
    for (const y of [2.2, 3.7, 5.1]) {
      rod(bronze, at(-w, y, 0.06), at(w, y, 0.06), 0.03, 6);
    }
  };
  [-7.3, -5.1, 5.1, 7.3].forEach(c => bay((o, y, e) => [c + o, y, z1 + e], 0.72));
  for (const e of [-1, 1]) {
    for (let z = z0 + 2; z < z1 - 1; z += 2.5) {
      bay((o, y, q) => [e * (x + q), y, z + o], 0.8);
    }
  }
  // A round pier up each corner, over the hall's own square ones.
  for (const e of [-1, 1]) {
    for (const z of [z0 + 0.1, z1 - 0.1]) {
      swept(s.of(ARCH.PODIUM, 'hall', 1.15), ring(e * (x - 0.1), z, 0.34, 18), [
        [0.1, 0],
        [0.1, 0.5],
        [0, 0.62],
        [0, top - 1.1],
        [0.08, top - 0.95],
        [0.08, top - 0.8],
      ]);
    }
  }
  // The portal: two round columns, a canopy.
  for (const e of [-1, 1]) {
    swept(
      s.of(ARCH.PODIUM, 'hall', 1.2),
      ring(e * (gate + 0.55), z1 + 0.28, 0.24, 16),
      [
        [0.1, 0],
        [0.1, 0.2],
        [0, 0.3],
        [-0.02, 4.1],
        [0.1, 4.3],
        [0.1, 4.4],
      ],
      true,
    );
  }
  const canopy: Rim[] = [
    [gate + 1, z1, 1, 0],
    ...arc(0, z1 - 1.2, gate + 1.6, 0.42, Math.PI - 0.42, 14),
    [-gate - 1, z1, -1, 0],
  ];
  swept(
    s.of(ARCH.STEEL, 'far', 1),
    canopy,
    [
      [-0.1, 4.4],
      [0, 4.45],
      [0.03, 4.56],
      [0.03, 4.74],
      [0, 4.82],
      [-0.1, 4.86],
    ],
    true,
  );
  lid(
    s.of(ARCH.STEEL, 'far', 1),
    canopy.map(p => [p[0], p[1]]),
    4.41,
    false,
  );
  swept(paint(s.out, [1.4, 0.5, 0.1], LIGHT), canopy, [
    [0.035, 4.6],
    [0.06, 4.62],
    [0.06, 4.67],
    [0.035, 4.69],
  ]);
};

/** The square's monument: a runner's wings folded, on a drum in a round basin's steps; its box is the plinth's. */
export const monument = (s: Site) => {
  const [[x0, x1, , y1, z0, z1]] = STATUE;
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const stone = s.of(ARCH.PODIUM, 'hall', 1.1);
  const plan = roundBox(x0, x1, z0, z1, 0.9, 6);
  swept(
    stone,
    plan,
    [
      [0, 0],
      [0, 0.18],
      [-0.1, 0.24],
      [-0.14, 0.9],
      [-0.02, 1],
      [0, 1.08],
      [-0.04, 1.18],
      [-0.12, y1],
    ],
    true,
  );
  const bronze = paint(s.out, ([, y]) => [0.12 - 0.012 * y, 0.15, 0.11 + 0.01 * y], LACQUER);
  // Three blades of bronze turning round each other as they rise.
  for (let i = 0; i < 3; i++) {
    for (const flip of [true, false]) {
      sheet(
        bronze,
        16,
        3,
        (a, b) => {
          const t = a / 16;
          const turn = (i * 2 * Math.PI) / 3 + t * 2.1;
          const r = 0.08 + 0.42 * Math.sin(Math.PI * (0.12 + 0.88 * t)) * (b / 3);
          return [x + r * Math.cos(turn), y1 + 3.8 * t, z + r * Math.sin(turn)];
        },
        { flip },
      );
    }
  }
  swept(
    bronze,
    ring(x, z, 0.1, 10),
    [
      [0.16, y1],
      [0.1, y1 + 0.16],
      [0, y1 + 0.4],
      [-0.04, y1 + 3.7],
    ],
    true,
  );
  slab(
    paint(s.out, [0.3, 0.2, 0.07], CHROME),
    [x - 0.5, 0.45, z1 - 0.13],
    [x + 0.5, 0.8, z1 - 0.06],
    0.02,
  );
};
