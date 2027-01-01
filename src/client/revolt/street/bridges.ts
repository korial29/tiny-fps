// What one climbs over the street by: the cinema's canopy, the footbridge whose middle fell and its stair, the
// planks over the south street; each in the boxes of shared/revolt/data.ts. And the vents and tanks on the roofs.
import { BRIDGE, FLIGHTS, FOOTBRIDGE, MARQUEE, TANKS } from '../../../shared/revolt/data';
import { steps } from '../../../shared/revolt/layout';
import { TEX } from '../../../shared/types';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { block, lid, ring, roundBox, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, paint } from '../kit';
import type { Rgb, Site } from '../kit';
import { worn } from '../shops/front';

/** The canopy: a round nose, rows of bulbs round it and under it, hung by rods from the front. */
const marquee = (s: Site) => {
  const [x0, x1, y0, y1, z0, z1] = MARQUEE;
  const plan = roundBox(x0 - 0.6, x1, z0, z1, 0.42, 6);
  const red = paint(s.out, worn([0.34, 0.03, 0.035], 5), LACQUER);
  const gold = paint(s.out, [0.45, 0.3, 0.08], CHROME);
  swept(red, plan, [
    [-0.12, y0],
    [-0.02, y0 + 0.05],
    [0, y0 + 0.12],
    [0, y1 - 0.12],
    [-0.01, y1 - 0.02],
    [-0.05, y1],
  ]);
  lid(
    s.of(ARCH.DECK, 'hall', 0.8),
    plan.slice(0, -1).map(p => [p[0] - p[2] * 0.05, p[1] - p[3] * 0.05]),
    y1,
  );
  lid(
    paint(s.out, [0.3, 0.24, 0.16]),
    plan.slice(0, -1).map(p => [p[0] - p[2] * 0.12, p[1] - p[3] * 0.12]),
    y0,
    false,
  );
  for (const y of [y0 + 0.1, y1 - 0.1]) {
    swept(gold, plan, [
      [0, y - 0.03],
      [0.025, y - 0.015],
      [0.025, y + 0.015],
      [0, y + 0.03],
    ]);
  }
  const d = dice(77);
  const bulb = (x: number, y: number, z: number) => {
    const on = d() > 0.24;
    block(
      paint(s.out, on ? [2, 1.3, 0.5] : [0.2, 0.19, 0.16], on ? LIGHT : LACQUER),
      [x - 0.035, y - 0.035, z - 0.035],
      [x + 0.035, y + 0.035, z + 0.035],
      0.034,
    );
  };
  for (const y of [y0 + 0.2, y1 - 0.2]) {
    for (let z = z0 + 0.5; z < z1 - 0.4; z += 0.3) {
      bulb(x1 + 0.02, y, z);
    }
  }
  for (let z = z0 + 0.5; z < z1; z += 0.7) {
    for (let x = x0 + 0.3; x < x1; x += 0.6) {
      bulb(x, y0 - 0.02, z);
    }
  }
  for (const z of [z0 + 1, (z0 + z1) / 2, z1 - 1]) {
    tube(
      gold,
      [
        [x1 - 0.3, y1, z],
        [x0 + 0.6, y1 + 0.62, z],
        [x0, y1 + 1.1, z],
      ],
      0.02,
      6,
    );
  }
};

const RAIL: Rgb = [0.06, 0.2, 0.2];
/** The deck: plates on two curved girders, a rail on each side, its broken end bent down, bars showing. */
const footbridge = (s: Site) => {
  const teal = paint(s.out, worn(RAIL, 3), LACQUER);
  FOOTBRIDGE.forEach(([x0, x1, y0, y1, z0, z1], n) => {
    // The broken end, and the way it points.
    const [end, e] = n === 0 ? [x0, -1] : [x1, 1];
    slab(s.of(ARCH.TREAD, 'hall', 0.9), [x0, y1 - 0.09, z0 + 0.03], [x1, y1, z1 - 0.03], 0.02);
    for (const z of [z0, z1]) {
      const w = z === z0 ? 1 : -1;
      // A girder, deeper at the wall.
      const far = n === 0 ? x1 : x0;
      for (const o of [0, 0.07]) {
        sheet(
          teal,
          10,
          1,
          (i, j) => {
            const t = i / 10;
            const x = far + (end - far) * t;
            return [x, j ? y1 - 0.02 : y0 - 0.34 * (1 - t) ** 2, z + w * o];
          },
          { flip: ((n === 0) === (o === 0)) === w > 0 },
        );
      }
      tube(
        teal,
        Array.from({ length: 11 }, (_, i): Vec3 => [
          far + ((end - far) * i) / 10,
          y0 - 0.34 * (1 - i / 10) ** 2,
          z + w * 0.035,
        ]),
        0.06,
        6,
      );
      for (const h of [0.5, 1]) {
        const path: Vec3[] = [
          [far, y1 + h, z + w * 0.05],
          [end - e * 0.5, y1 + h, z + w * 0.05],
          [end - e * 0.1, y1 + h - 0.06, z + w * 0.05],
          [end + e * 0.35, y1 + h - 0.34, z + w * 0.16],
        ];
        // The stair comes up through the near rail.
        tube(
          teal,
          n === 0 && w < 0 ? [[-27.1, y1 + h, z + w * 0.05], ...path.slice(1)] : path,
          0.03,
          6,
        );
      }
      for (let x = Math.min(far, end) + 0.15; x < Math.max(far, end); x += 1.1) {
        if (!(n === 0 && w < 0 && x > -27.1)) {
          rod(teal, [x, y1, z + w * 0.05], [x, y1 + 1, z + w * 0.05], 0.025, 6);
        }
      }
    }
    // Torn plates and reinforcing bars at the break.
    const d = dice(n + 30);
    const iron = paint(s.out, worn([0.2, 0.08, 0.04], 6));
    for (let z = z0 + 0.12; z < z1; z += 0.19) {
      tube(
        iron,
        [
          [end, y1 - 0.12, z],
          [end + e * d(0.1, 0.25), y1 - d(0.12, 0.2), z + d(-0.04, 0.04)],
          [end + e * d(0.3, 0.6), y1 - d(0.3, 0.8), z + d(-0.15, 0.15)],
        ],
        0.012,
        5,
      );
    }
    const plate = s.of(ARCH.TREAD, 'hall', 0.7);
    for (const flip of [true, false]) {
      sheet(
        plate,
        5,
        5,
        (i, j) => [
          end + e * 0.5 * (i / 5) * (0.7 + 0.3 * Math.sin(j * 2.1)),
          y1 - 0.02 - 0.42 * (i / 5) ** 1.7,
          z0 + 0.1 + ((z1 - z0 - 0.5) * j) / 5,
        ],
        { flip },
      );
    }
  });
  const flight = FLIGHTS[0];
  const treads = steps(flight);
  for (const [x0, x1, y0, y1, z0, z1] of treads) {
    slab(
      s.of(ARCH.TREAD, 'hall', 0.9),
      [x0 + 0.05, y1 - 0.05, z0 - 0.02],
      [x1 - 0.05, y1, z1],
      0.015,
    );
    slab(
      paint(s.out, [0.5, 0.33, 0.04]),
      [x0 + 0.06, y1 - 0.055, z1 - 0.05],
      [x1 - 0.06, y1 + 0.003, z1 + 0.006],
      0.01,
    );
    void y0;
  }
  const { x0, x1, z0, z1, to } = flight;
  for (const x of [x0 + 0.03, x1 - 0.03]) {
    for (const o of [-0.03, 0.03]) {
      facet(
        teal,
        [
          [x + o, 0, z1 + 0.1],
          [x + o, 0.34, z1 + 0.1],
          [x + o, to, z0],
          [x + o, to - 0.44, z0],
        ],
        [x - o * 99, to / 2, (z0 + z1) / 2],
      );
    }
    tube(
      teal,
      [
        [x, 0, z1 + 0.05],
        [x, 0.95, z1 + 0.05],
        [x, 1.25, z1 - 0.3],
        [x, to + 1, z0 + 0.1],
        [x, to + 1, z0 - 0.2],
      ],
      0.032,
      7,
    );
    tube(
      teal,
      [
        [x, 0.55, z1 + 0.05],
        [x, to + 0.5, z0 + 0.1],
      ],
      0.02,
      6,
    );
    for (let i = 2; i < 16; i += 3) {
      const t = i / 16;
      rod(teal, [x, to * t, z1 - (z1 - z0) * t], [x, to * t + 1, z1 - (z1 - z0) * t], 0.02, 6);
    }
  }
  // A round leg under the landing of each half.
  for (const [x, z] of [
    [-27.2, 16.1],
    [-36.9, 16.1],
  ]) {
    swept(teal, ring(x, z, 0.14, 12), [
      [0.14, 0],
      [0.14, 0.07],
      [0.02, 0.12],
      [0, 0.3],
      [0, 4.2],
      [0.22, 4.62],
    ]);
  }
};

/** Scaffold boards over the south street, on tubes, ropes at their sides. */
const planks = (s: Site) => {
  const [x0, x1, y0, y1, z0, z1] = BRIDGE;
  const n = 6;
  for (let i = 0; i < n; i++) {
    const w = (z1 - z0) / n;
    slab(
      s.of(TEX.WOOD, 'plank', 0.9 - 0.12 * (i % 3)),
      [x0 + 0.04 * (i % 2), y1 - 0.07, z0 + i * w + 0.008],
      [x1 - 0.05 * (i % 3), y1, z0 + (i + 1) * w - 0.008],
      0.012,
    );
  }
  const steel = paint(s.out, [0.24, 0.24, 0.25], CHROME);
  for (const z of [z0 + 0.1, z1 - 0.1]) {
    rod(steel, [x0, y0 + 0.16, z], [x1, y0 + 0.16, z], 0.04, 8);
    for (const x of [x0 + 0.06, x1 - 0.06]) {
      rod(steel, [x, 0, z], [x, y1 + 1, z], 0.035, 8);
    }
    tube(
      paint(s.out, [0.24, 0.18, 0.1]),
      [0, 1, 2, 3, 4, 5, 6].map((i): Vec3 => [
        x0 + ((x1 - x0) * i) / 6,
        y1 + 0.95 - 0.16 * Math.sin((Math.PI * i) / 6),
        z,
      ]),
      0.018,
      5,
    );
  }
};

/** A roof's tank or vent, round, in its box. */
const tanks = (s: Site) =>
  TANKS.forEach(([x0, x1, y0, y1, z0, z1], i) => {
    const [x, z, r] = [(x0 + x1) / 2, (z0 + z1) / 2, Math.min(x1 - x0, z1 - z0) / 2];
    if (i % 2) {
      const plan = roundBox(x0, x1, z0, z1, 0.16, 4);
      swept(s.of(ARCH.CASING, 'hall', 0.85), plan, [
        [0, y0],
        [0, y1 - 0.08],
        [-0.03, y1 - 0.02],
        [-0.08, y1],
      ]);
      lid(
        s.of(ARCH.LID, 'hall', 0.8),
        plan.slice(0, -1).map(p => [p[0] - p[2] * 0.08, p[1] - p[3] * 0.08]),
        y1,
      );
      const fan = paint(s.out, [0.02, 0.02, 0.02]);
      for (const e of [-1, 1]) {
        facet(
          fan,
          Array.from({ length: 18 }, (_, k): Vec3 => [
            x + 0.4 * Math.cos((k * Math.PI) / 9),
            (y0 + y1) / 2 + 0.4 * Math.sin((k * Math.PI) / 9),
            z + e * ((z1 - z0) / 2 + 0.005),
          ]),
          [x, y0 + 0.5, z],
        );
        for (const q of [0.12, 0.24, 0.38]) {
          tube(
            paint(s.out, [0.2, 0.2, 0.2], CHROME),
            Array.from({ length: 19 }, (_, k): Vec3 => [
              x + q * Math.cos((k * Math.PI) / 9),
              (y0 + y1) / 2 + q * Math.sin((k * Math.PI) / 9),
              z + e * ((z1 - z0) / 2 + 0.02),
            ]),
            0.012,
            4,
          );
        }
      }
      return;
    }
    // A wooden water tank on its legs, hooped, as Highline's roofs have: its box square, its staves round.
    const wood = s.of(TEX.WOOD, 'plank', 0.55);
    const iron = paint(s.out, worn([0.1, 0.07, 0.06], 3));
    for (const a of [x0 + 0.14, x1 - 0.14]) {
      for (const b of [z0 + 0.14, z1 - 0.14]) {
        rod(iron, [a, y0, b], [a, y0 + 0.34, b], 0.06, 7);
      }
    }
    const c = ring(x, z, r - 0.02, 20);
    swept(wood, c, [
      [0, y0 + 0.3],
      [0, y1 - 0.2],
      [-0.04, y1 - 0.16],
    ]);
    for (const t of [0.14, 0.45, 0.76]) {
      const y = y0 + 0.3 + (y1 - y0 - 0.5) * t;
      swept(iron, c, [
        [0, y - 0.03],
        [0.018, y - 0.02],
        [0.018, y + 0.02],
        [0, y + 0.03],
      ]);
    }
    swept(iron, c, [
      [0.03, y1 - 0.2],
      [0.02, y1 - 0.14],
      [-r * 0.5, y1 - 0.02],
      [-r + 0.03, y1],
    ]);
  });

export const bridges = (s: Site) => {
  marquee(s);
  footbridge(s);
  planks(s);
  tanks(s);
};
