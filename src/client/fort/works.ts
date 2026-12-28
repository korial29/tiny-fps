// What stands on the fort's buildings and between them, drawn only: the watchtowers and their lamps, the radio's
// mast, the guard house's window, the motor pool's vault, the climb up the west wall, the pipes and the chimneys.
import {
  BARRACKS,
  BRIDGE,
  CORBEL,
  CORNICE,
  DEEP,
  LODGE,
  LOFT,
  MESS,
  PIERS,
  RADIO,
  SEWER,
  SHED,
  WALL,
} from '../../shared/fort/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { arc, barrel, dome, patch, ring, roundBox, swept, tube } from '../shape/rounded';
import { lamp, lampBox, rod, slab } from '../yard/kit';
import { ARC, FOOT } from './data';
import type { Ink } from '../yard/kit';
import { curtain } from './curtain';
import { houses } from './house';
import { COAT } from './stuff';
import type { Stuff } from './stuff';
import { towers } from './towers';

/** The radio's lattice mast and its red lamp, the mark one finds his way by from anywhere outside. */
const mast = (out: number[], s: Stuff) => {
  const [x, z, y0, y1] = [-31.6, -16.4, RADIO.top, 17];
  const k = s.part('mast', 'iron', 0.8, TEX.STEEL);
  const r = (y: number) => 0.75 - (0.6 * (y - y0)) / (y1 - y0);
  const leg = (i: number, y: number): Vec3 => {
    const a = (i * 2 * Math.PI) / 3;
    return [x + r(y) * Math.cos(a), y, z + r(y) * Math.sin(a)];
  };
  const n = 9;
  for (let i = 0; i < 3; i++) {
    rod(k, leg(i, y0), leg(i, y1), 0.05, 5);
    for (let j = 0; j < n; j++) {
      const [a, b] = [y0 + ((y1 - y0) * j) / n, y0 + ((y1 - y0) * (j + 1)) / n];
      rod(k, leg(i, a), leg((i + 1) % 3, b), 0.028, 4);
      rod(k, leg(i, b), leg((i + 1) % 3, b), 0.028, 4);
    }
  }
  rod(k, [x, y1 - 0.2, z], [x, y1 + 2, z], 0.03, 5);
  lampBox(out, [x - 0.1, y1 + 2, z - 0.1], [x + 0.1, y1 + 2.22, z + 0.1], [2, 0.18, 0.1]);
  slab(s.of('soot', 1), [x - 0.9, y0, z - 0.9], [x + 0.9, y0 + 0.12, z + 0.9], 0.03);
};

/** The guard house's lit window, round, and its shut door. */
const lodge = (out: number[], s: Stuff) => {
  const { x0, z0, z1 } = LODGE;
  const z = z0 + 1.8;
  rod(s.of('bunker', 1.1), [x0 + 0.1, 1.65, z], [x0 - 0.1, 1.65, z], 0.62, 16);
  // The pane, a disc of light, its bars across.
  const n = 12;
  const pane = Array.from({ length: n }, (_, i): Vec3 => {
    const a = (i * 2 * Math.PI) / n;
    return [x0 - 0.11, 1.65 + 0.46 * Math.sin(a), z + 0.46 * Math.cos(a)];
  });
  lamp(out, pane, [x0, 1.65, z], [0.95, 0.62, 0.28]);
  tube(
    s.of('soot', 1.5),
    [
      [x0 - 0.13, 1.19, z],
      [x0 - 0.13, 2.11, z],
    ],
    0.03,
    5,
  );
  tube(
    s.of('soot', 1.5),
    [
      [x0 - 0.13, 1.65, z - 0.46],
      [x0 - 0.13, 1.65, z + 0.46],
    ],
    0.03,
    5,
  );
  const d = z1 - 1.5;
  const top = [
    ...arc(d - 0.15, 1.75, 0.35, Math.PI, Math.PI / 2, 4),
    ...arc(d + 0.15, 1.75, 0.35, Math.PI / 2, 0, 4),
  ].map(([a, b]): Vec3 => [x0 - 0.06, b, a]);
  tube(s.of('bunker', 1.1), [[x0 - 0.06, 0, d - 0.5], ...top, [x0 - 0.06, 0, d + 0.5]], 0.09, 6);
  slab(
    s.part('door', 'olive', 0.9),
    [x0 - 0.07, 0.02, d - 0.46],
    [x0 + 0.02, 2.06, d + 0.46],
    0.03,
  );
};

/** The motor pool: a barrel of sheet iron on round posts. */
const shed = (s: Stuff) => {
  const { x0, x1, z0, z1, under, top, rise } = SHED;
  const iron = s.of('iron', 0.85, TEX.METAL);
  const plan = roundBox(x0, x1, z0, z1, [0, 0.4, 0.4, 0], ARC);
  swept(s.of('iron', 1.05, COAT), plan, [
    [0, under],
    [0.1, under + 0.05],
    [0.12, top - 0.06],
    [0.05, top + 0.03],
    [-0.1, top + 0.05],
  ]);
  barrel(iron, s.of('iron', 0.7, COAT), SHED, top, rise, 10);
  for (const x of [x0 + 0.15, 26.05, 31.15]) {
    for (const z of [z0 + 0.15, z1 - 0.15]) {
      swept(s.of('iron', 0.9, TEX.STEEL), ring(x, z, 0.15, 10), [
        [0.09, 0],
        [0.08, 0.14],
        [0, 0.26],
        [0, under - 0.4],
        [0.16, under],
      ]);
      // A curved brace to the eave.
      const way = z < (z0 + z1) / 2 ? 1 : -1;
      tube(
        s.of('iron', 0.8, TEX.STEEL),
        arc(z + way * 1, under - 1, 1, Math.PI / 2, Math.PI, 4).map(([a, y]): Vec3 => [
          x,
          y,
          way > 0 ? a : 2 * z - a,
        ]),
        0.05,
        5,
      );
    }
  }
};

/** The way up to the loft on the wall's outer face: a corbel under a valve, a broken string course, the main that climbs between them. */
const climb = (s: Stuff) => {
  const trim = s.of('bunker', 1);
  for (const { out, z0, z1, y, thick } of [CORBEL, CORNICE]) {
    // Rolled at its edge, coved under, its ends round.
    const plan = roundBox(-WALL.out - out, -WALL.out + 0.1, z0, z1, [0, 0, 0.18, 0.18], 3);
    swept(
      trim,
      plan,
      [
        [-out * 0.75, y - thick - 0.22],
        [-out * 0.35, y - thick - 0.1],
        [-0.04, y - thick + 0.02],
        [0, y - thick + 0.08],
        [0, y - 0.07],
        [-0.02, y - 0.02],
        [-0.07, y],
      ],
      true,
    );
  }
  // The wall's foot goes on under the loft (curtain.ts dresses the wall on both sides of it).
  swept(
    s.of('bunker', 0.9),
    roundBox(-WALL.out, -WALL.out + 1, LOFT.z0, LOFT.z1, 0),
    FOOT.map(([o, y]) => [o, y * 1.5] as const),
  );
  // The main: out of the ground, up past the corbel, along under the cornice, into the wall by the loft.
  const x = -WALL.out - 0.16;
  const r = 0.3;
  const [z, under] = [16.4, CORNICE.y - CORNICE.thick - 0.42];
  const rust = s.part('pipe', 'rust', 0.9);
  tube(
    rust,
    [
      [x, 0, z],
      [x, under - r, z],
      ...arc(z - r, under - r, r, 0, Math.PI / 2, 4).map(([d, h]): Vec3 => [x, h, d]),
      [x, under, 8],
      ...arc(8, x + r, r, -Math.PI / 2, -Math.PI, 4).map(([d, h]): Vec3 => [h, under, d]),
    ],
    0.1,
    9,
  );
  const steel = s.part('collar', 'iron', 0.9, TEX.STEEL);
  for (const y of [0.4, 2, 3.4]) {
    rod(steel, [x, y - 0.06, z], [x, y + 0.06, z], 0.145, 10);
  }
  for (const d of [14.6, 12.2, 9.6]) {
    rod(steel, [x, under, d - 0.06], [x, under, d + 0.06], 0.145, 10);
  }
  // Its valve's wheel, by the corbel.
  tube(
    steel,
    ring(z, 2.7, 0.24, 14).map(([d, h]): Vec3 => [x - 0.24, h, d]),
    0.028,
    5,
  );
  rod(steel, [x, 2.7, z], [x - 0.26, 2.7, z], 0.05, 6);
  rod(steel, [x - 0.24, 2.7, z - 0.23], [x - 0.24, 2.7, z + 0.23], 0.02, 4);
};

/** A pipe along a wall's face at the height `y`, down to the ground at both ends by round elbows. */
const pipe = (s: Stuff, x: boolean, f: number, a: number, b: number, y: number, r = 0.09) => {
  const P = (d: number, h: number): Vec3 => (x ? [d, h, f] : [f, h, d]);
  const k = s.part('pipe', 'rust', 0.95);
  const q = 0.3;
  tube(
    k,
    [
      P(a, 0),
      ...arc(a + q, y - q, q, Math.PI, Math.PI / 2, 4).map(p => P(p[0], p[1])),
      ...arc(b - q, y - q, q, Math.PI / 2, 0, 4).map(p => P(p[0], p[1])),
      P(b, 0),
    ],
    r,
    8,
  );
  // Its collars.
  const n = Math.max(1, Math.round((b - a) / 2.4));
  for (let i = 0; i <= n; i++) {
    const d = a + 0.5 + ((b - a - 1) * i) / n;
    rod(s.part('collar', 'iron', 0.9, TEX.STEEL), P(d - 0.05, y), P(d + 0.05, y), r + 0.035, 8);
  }
};

/** A stove's chimney on a roof, a round cowl over it. */
const chimney = (s: Stuff, x: number, z: number, y: number, h: number) => {
  const k = s.part('flue', 'soot', 1.8, COAT);
  swept(k, ring(x, z, 0.16, 10), [
    [0.1, y],
    [0.02, y + 0.16],
    [0, y + 0.2],
    [0, y + h],
  ]);
  dome(k, ring(x, z, 0.3, 10), y + h + 0.1, 0.2, 2);
};

/** The covered bridge: rolled rails over its sides, round pillars under it. */
const bridge = (s: Stuff) => {
  const { x0, x1, z0, z1, under, side } = BRIDGE;
  const k = s.of('iron', 1, TEX.STEEL);
  for (const z of [z0 - 0.075, z1 + 0.075]) {
    tube(
      k,
      [
        [x0 + 0.05, side, z],
        [x1 - 0.05, side, z],
      ],
      0.12,
      8,
    );
    tube(
      k,
      [
        [x0 + 0.05, under, z],
        [x1 - 0.05, under, z],
      ],
      0.14,
      8,
    );
    const out = z < (z0 + z1) / 2 ? -1 : 1;
    for (let x = x0 + 1.5; x < x1; x += 1.9) {
      tube(
        k,
        [
          [x, under, z + out * 0.08],
          [x, side, z + out * 0.08],
        ],
        0.06,
        5,
      );
    }
  }
  for (const x of PIERS) {
    swept(s.of('bunker', 1.05), ring(x, -16, 0.28, 12), [
      [0.12, 0],
      [0.1, 0.2],
      [0, 0.4],
      [0, under - 0.6],
      [0.2, under - 0.25],
      [0.5, under - 0.02],
    ]);
  }
};

/** The sewer: its tunnel's upper corners rounded, ribbed, rolled lips round its ditch, its pit and its mouths. */
const sewer = (s: Stuff) => {
  const { z0, z1, ditch, tunnel, bore, pit, lid: thick } = SEWER;
  const [cast, trim] = [s.of('bunker', 0.8), s.of('bunker', 1.05)];
  const r = 0.34;
  const y = -thick;
  for (const [z, way] of [
    [bore[0], 1],
    [bore[1], -1],
  ]) {
    const [cz, cy] = [z + way * r, y - r];
    const bend = arc(cz, cy, r, way > 0 ? Math.PI : 0, Math.PI / 2, 4);
    bend.slice(1).forEach((q, i) => {
      const p = bend[i];
      const v = (g: typeof p, x: number) =>
        [[x, g[1], g[0]] as Vec3, [0, -g[3], -g[2]] as Vec3, x, g[1] + g[0]] as const;
      patch(cast, [v(p, tunnel[0]), v(p, tunnel[1]), v(q, tunnel[1]), v(q, tunnel[0])]);
      // The corner behind it, seen at the mouths.
      for (const [x, n] of [
        [tunnel[0], -1],
        [tunnel[1], 1],
      ]) {
        const e = (g: readonly number[]) =>
          [[x, g[1], g[0]] as Vec3, [n, 0, 0] as Vec3, g[0], g[1]] as const;
        patch(cast, [e([z, y]), e(p), e(q), e(q)]);
      }
    });
  }
  // Ribs, and a rolled frame round each mouth.
  const hoop = (x: number, k: Ink, w: number, off: number) =>
    tube(
      k,
      [
        [x, -DEEP, bore[0] - off],
        ...arc(bore[0] - off + r, y + off - r, r, Math.PI, Math.PI / 2, 4).map(([z, h]): Vec3 => [
          x,
          h,
          z,
        ]),
        ...arc(bore[1] + off - r, y + off - r, r, Math.PI / 2, 0, 4).map(([z, h]): Vec3 => [
          x,
          h,
          z,
        ]),
        [x, -DEEP, bore[1] + off],
      ],
      w,
      6,
    );
  for (let x = tunnel[0] + 2.5; x < tunnel[1] - 1; x += 2.5) {
    hoop(x, s.part('hoop', 'rust', 0.8), 0.05, 0);
  }
  hoop(tunnel[0] - 0.02, trim, 0.11, 0.08);
  hoop(tunnel[1] + 0.02, trim, 0.11, 0.08);
  for (const [a, b, end] of [
    [ditch[0], ditch[1], ditch[1]],
    [pit[0], pit[1], pit[0]],
  ]) {
    for (const z of [z0, z1]) {
      tube(
        trim,
        [
          [a, -0.02, z],
          [b, -0.02, z],
        ],
        0.1,
        6,
      );
    }
    tube(
      trim,
      [
        [end, -0.02, z0],
        [end, -0.02, z1],
      ],
      0.1,
      6,
    );
  }
};

export const works = (out: number[], s: Stuff) => {
  curtain(out, s);
  houses(out, s);
  towers(s);
  mast(out, s);
  lodge(out, s);
  (s.dress.shed ?? shed)(s);
  sewer(s);
  climb(s);
  (s.dress.bridge ?? bridge)(s);
  pipe(s, false, BARRACKS.x1 + 0.06, 6.6, 9.4, 2.9);
  pipe(s, false, BARRACKS.x1 + 0.06, 15.6, 18.6, 2.6, 0.07);
  pipe(s, true, RADIO.z0 - 0.06, -33.6, -26, 2.95);
  pipe(s, false, MESS.x0 - 0.06, 5.2, 9, 2.8, 0.08);
  pipe(s, true, -WALL.half + 0.06, -21, -11, 3.2);
  pipe(s, false, WALL.half - 0.06, -30.6, -24.4, 2.6);
  pipe(s, false, -WALL.half + 0.06, 21, 25.4, 2.4);
  chimney(s, -32.6, 5.4, BARRACKS.top, 1.5);
  chimney(s, -32.6, 18.4, BARRACKS.top, 1.2);
  chimney(s, -13.4, 6.4, MESS.top + 0.9, 1.7);
};
