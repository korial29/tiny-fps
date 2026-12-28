// The curtain wall's dressing, drawn only: its rolled coping and spread foot, its shallow piers, the drums at its
// corners and along its faces, the wire over it wherever it holds, the gate, and the torn edges of its gaps.
import { STRETCHES } from '../../shared/fort/curtain';
import type { Stretch } from '../../shared/fort/curtain';
import { BARRACKS, BREACH, DRUMS, GATE, RADIO, ROOFS, SHELTER, WALL } from '../../shared/fort/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { arc, block, dome, ring, roundBox, swept, tube } from '../shape/rounded';
import { rod, slab } from '../yard/kit';
import { COPING, FOOT, PIER, ROUND } from './data';
import { pier } from './house';
import { COAT, chance } from './stuff';
import type { Stuff } from './stuff';
import { tilted } from './tilted';

/** Coils of wire between posts, thick enough not to shimmer from the yard. */
const wire = (s: Stuff, { along, c, a, b }: Stretch) => {
  const iron = s.of('iron', 0.9, TEX.STEEL);
  const [R, PITCH, SIDES] = [0.34, 1, 6];
  const P = (d: number, y: number, o: number): Vec3 =>
    along === 'x' ? [d, y, c + o] : [c + o, y, d];
  const n = Math.round((b - a - 0.2) / PITCH);
  const path = Array.from({ length: n * SIDES + 1 }, (_, t): Vec3 => {
    const q = (t / SIDES) * 2 * Math.PI;
    return P(
      a + 0.1 + ((b - a - 0.2) * t) / (n * SIDES),
      WALL.top + 0.5 + R * Math.sin(q),
      R * Math.cos(q),
    );
  });
  tube(iron, path, 0.022, 3);
  for (let d = a + 0.4; d < b; d += 3.2) {
    // Each post leans out at its head.
    tube(iron, [P(d, WALL.top, 0), P(d, WALL.top + 0.7, 0), P(d, WALL.top + 1, 0.16)], 0.045, 5);
  }
};

/** The wall's inner faces hidden by a building: along x or z, from, to. */
const BACKS = [
  ['z', BARRACKS.z0, BARRACKS.z1],
  ['z', RADIO.z0, RADIO.z1],
  ['x', SHELTER.x0, SHELTER.x1],
] as const;

const stretch = (s: Stuff, t: Stretch) => {
  const { along, c, a, b, y } = t;
  const x = along === 'x';
  const plan = x
    ? roundBox(a - 0.02, b + 0.02, c - 0.5, c + 0.5, 0)
    : roundBox(c - 0.5, c + 0.5, a - 0.02, b + 0.02, 0);
  swept(
    s.of('bunker', 1.1),
    plan,
    COPING.map(([o, h]) => [o, WALL.top + h] as const),
    true,
  );
  if (y === 0) {
    swept(
      s.of('bunker', 0.9),
      plan,
      FOOT.map(([o, h]) => [o, h * 1.5] as const),
    );
    const n = Math.max(1, Math.round((b - a) / PIER.every));
    for (let i = 0; i < n; i++) {
      const u = a + ((b - a) * (i + 0.5)) / n;
      for (const way of [-1, 1] as const) {
        // None behind a building that stands against the wall.
        if (way * c < 0 && BACKS.some(q => q[0] === along && c < 0 && u > q[1] && u < q[2])) {
          continue;
        }
        pier(s.of('wall', 0.9), { x, f: c + way * 0.5, way }, u, 0, WALL.top - 0.6);
      }
    }
  }
  wire(s, t);
};

/** The drums: a spread foot, two bands, a corbelled head under a shallow dome. */
const drums = (s: Stuff) => {
  const { r, top, at } = DRUMS;
  for (const { x, z, half } of at) {
    const plan = half ? arc(x, z, r, Math.PI / 2, 1.5 * Math.PI, ROUND / 2) : ring(x, z, r, ROUND);
    swept(s.of('wall', 0.95), plan, [
      [0.14, 0],
      [0.13, 0.5],
      [0.02, 0.9],
      [-0.06, 3],
      [-0.05, top - 1.3],
    ]);
    swept(s.of('bunker', 1.05), plan, [
      [-0.05, top - 1.3],
      [0.02, top - 1.1],
      [0.16, top - 0.8],
      [0.2, top - 0.55],
      [0.2, top - 0.15],
      [0.12, top - 0.03],
      [-0.04, top],
    ]);
    swept(s.of('bunker', 0.8), plan, [
      [-0.06, 2.7],
      [0.04, 2.78],
      [0.04, 2.98],
      [-0.06, 3.06],
    ]);
    dome(
      s.of('iron', 0.8, TEX.STEEL),
      plan.map(([a, b, n, m]) => [a - n * 0.06, b - m * 0.06, n, m] as const),
      top - 0.02,
      1.1,
      4,
    );
  }
};

/** The gate: its shut leaf's ribs and brace, the open one folded on the wall, painted posts. */
const gate = (s: Stuff) => {
  const [paint, rib] = [s.of('olive', 1, COAT), s.of('olive', 1.36, COAT)];
  const leaf = (x0: number, x1: number, z0: number, z1: number, out: number) => {
    for (const y of [0.25, 1.9, 3.6]) {
      slab(
        rib,
        [x0 + 0.05, y - 0.09, out > 0 ? z1 : z0 - 0.07],
        [x1 - 0.05, y + 0.09, out > 0 ? z1 + 0.07 : z0],
        0.02,
      );
    }
    for (const x of [x0 + 0.12, (x0 + x1) / 2, x1 - 0.12]) {
      slab(
        rib,
        [x - 0.07, 0.05, out > 0 ? z1 : z0 - 0.06],
        [x + 0.07, GATE.lintel - 0.05, out > 0 ? z1 + 0.06 : z0],
        0.02,
      );
    }
  };
  const [z0, z1] = [WALL.half + 0.3, WALL.half + 0.6];
  leaf(GATE.x0, GATE.leaf, z0, z1, 1);
  leaf(GATE.x0, GATE.leaf, z0, z1, -1);
  // The open leaf, flat against the wall outside.
  slab(
    paint,
    [GATE.x1 + 0.1, 0.05, WALL.out],
    [GATE.x1 + 2.5, GATE.lintel - 0.05, WALL.out + 0.12],
    0.02,
  );
  leaf(GATE.x1 + 0.1, GATE.x1 + 2.5, WALL.out, WALL.out + 0.12, 1);
};

/** Torn concrete up both edges of a gap in the wall, and its bare irons. */
const torn = (s: Stuff, x0: number, x1: number, z: number, way: 1 | -1, y0: number, y1: number) => {
  for (let y = y0, i = 0; y < y1; i++) {
    const c = (k: number) => chance(z + k, y, i);
    const h = 0.5 + 0.5 * c(1);
    const r = 0.1 + 0.3 * c(2);
    block(
      tilted(
        s.of('bunker', 0.8 + 0.3 * c(3)),
        [(x0 + x1) / 2, y, z],
        (c(6) - 0.5) * 0.3,
        (c(4) - 0.5) * 0.24,
      ),
      [-(x1 - x0) / 2 - 0.03, -0.12, way > 0 ? -0.3 : -r],
      [(x1 - x0) / 2 + 0.03, h, way > 0 ? r : 0.3],
      0.16,
      0.12,
      3,
    );
    if (c(5) < 0.6) {
      const x = x0 + (x1 - x0) * c(6);
      rod(s.of('rust', 0.8), [x, y, z], [x + 0.1, y + 0.15, z + way * (0.4 + 0.4 * c(7))], 0.02, 5);
    }
    y += h * 0.85;
  }
};

/** The rolled frame round the gate, inside and out. */
const portal = (s: Stuff) => {
  const k = s.of('bunker', 1.15);
  const r = 0.9;
  for (const z of [WALL.half + 0.03, WALL.out - 0.03]) {
    const over = (x: number, a: number, b: number) =>
      arc(x, GATE.lintel + 0.16 - r, r, a, b, 5).map(([p, q]): Vec3 => [p, q, z]);
    const [x0, x1] = [GATE.x0 - 0.16, GATE.x1 + 0.16];
    tube(
      k,
      [
        [x0, 0, z],
        ...over(x0 + r, Math.PI, Math.PI / 2),
        ...over(x1 - r, Math.PI / 2, 0),
        [x1, 0, z],
      ],
      0.18,
      8,
    );
  }
};

export const curtain = (s: Stuff) => {
  STRETCHES.forEach(t => stretch(s, t));
  drums(s);
  gate(s);
  portal(s);
  torn(s, WALL.half, WALL.out, BREACH.z0, 1, 0, WALL.top);
  torn(s, WALL.half, WALL.out, BREACH.z1, -1, 0, WALL.top);
  torn(s, -WALL.out, -WALL.half, ROOFS.z0, 1, ROOFS.low - 0.1, WALL.top);
  torn(s, -WALL.out, -WALL.half, ROOFS.z1, -1, ROOFS.low - 0.1, WALL.top);
};
