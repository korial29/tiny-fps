// The Krigare's curtain wall, its drums and its watchtowers: great round logs in iron bands on field stone between
// forged pylons, sharpened stakes over them; the towers' lower half and rail forged. The lamps' heads and pivots stay the first fort's.
import type { Stretch } from '../../../../shared/fort/curtain';
import { CORBEL, CORNICE, CRACKED, DRUMS, GATE, TOWERS, WALL } from '../../../../shared/fort/data';
import type { Tower } from '../../../../shared/fort/towers';
import { towerTo } from '../../../../shared/fort/towers';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { arc, lid, patch, ring, roundBox, swept, tube } from '../../../shape/rounded';
import type { Rim } from '../../../shape/rounded';
import { frame } from '../../../yard/kit';
import { BACKS } from '../../curtain';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { front, placed } from '../../towers';
import { paced, strip, upright } from '../walls';
import { blade, facing, forged, line, mark, plate, shield } from './alloy';
import type { To } from './alloy';
import { MAST, mast } from './dish';
import { band, bark, palisade, skull, pole } from './logs';

/** The wall's logs: their radius, how far their middles are in from its face, how far apart they stand. */
export const LOGS = { r: 0.58, inset: 0.42, step: 0.79 } as const;
/** The height the stone goes up to, and the bands'. */
export const STONE = 0.95;
const BANDS = [2, 4.7] as const;
/** The stone's foot: rough blocks, their tops drawn in. */
export const FOOTING = [
  [0.15, 0],
  [0.15, 0.4],
  [0.13, 0.75],
  [0.02, STONE],
] as const;

/** One log on a face: round to the side `e` looks to, from `y0` to `y1`. */
export const log = (
  s: Stuff,
  x: number,
  z: number,
  e: number,
  y0: number,
  y1: number,
  light = 1,
) => {
  const c = (k: number) => chance(x, z, k);
  const { r, inset } = LOGS;
  const k = s.of('wood', (0.78 + 0.34 * c(1)) * light);
  const q = r * (0.95 + 0.06 * c(2));
  const [px, pz] = [x - Math.cos(e) * inset, z - Math.sin(e) * inset];
  bark(k, () =>
    upright(k, () =>
      swept(k, arc(px, pz, q, e - 1.02, e + 1.02, 3), [
        [0, y0],
        [-0.012 * c(3), y1],
      ]),
    ),
  );
};

/** One pylon of armour in so many logs' places. */
const EVERY = 4;

/** A pylon on the wall's face in a log's place: three forged shells one upon the other, a line down the middle one if `told`. */
const pylon = (s: Stuff, to: To, i: number, told: boolean) => {
  const { top } = WALL;
  plate(s, to, shield(0.52, 0, 1.7, 0.42, 0.14), { deep: 0.3, cut: 0.1 });
  plate(s, to, shield(0.42, 1.5, 4.1, 0.34, 0.1), { deep: 0.25, cut: 0.09, light: 1.05 });
  plate(s, to, shield(0.47, 3.85, top - 0.05, 0.38, 0.14), { deep: 0.29, cut: 0.1 });
  if (told) {
    line(
      s,
      to,
      [
        [0, 1.95],
        [0, 2.7],
        [i % 2 ? 0.1 : -0.1, 2.9],
        [i % 2 ? 0.1 : -0.1, 3.6],
      ],
      0.257,
      0.1,
    );
    mark(s, to, [0, 4.85], 0.6, i, 0.297);
  }
};

export const stretch = (s: Stuff, { along, c, a, b, y }: Stretch) => {
  const x = along === 'x';
  const P = (d: number, h: number, off = 0): Vec3 => (x ? [d, h, c + off] : [c + off, h, d]);
  const { top } = WALL;
  // Two rails, then stakes side by side over the wall, uneven, sharpened; a forged blade over each pylon.
  for (const e of [-1, 1]) {
    const line = [P(a, top - 0.2, 0.52 * e), P(b, top - 0.2, 0.52 * e)];
    pole(s.of('wood', 0.9), line, 0.16, 6);
  }
  const n0: Rim = x ? [a, c, 0, 1] : [c, a, 1, 0];
  const n1: Rim = x ? [b, c, 0, 1] : [c, b, 1, 0];
  palisade(s, [n0, n1], { y0: top - 0.3, y1: top + 0.6, r: 0.44, inset: 0, point: 0.8 });
  const plan = x
    ? roundBox(a - 0.02, b + 0.02, c - 0.5, c + 0.5, 0)
    : roundBox(c - 0.5, c + 0.5, a - 0.02, b + 0.02, 0);
  if (y === 0) {
    swept(s.of('bunker', 0.95), plan, FOOTING);
  }
  const iron = forged(s, 1.15);
  const n = Math.max(1, Math.round((b - a) / LOGS.step));
  // Lines on one pylon in three, none in sight of the wall that can be broken: nothing glows there but its own blink.
  const told = (i: number) => {
    const u = a + ((b - a) * (i + 0.5)) / n;
    return Math.floor(i / EVERY) % 3 === (x ? 0 : 1) && !(!x && c > 0 && Math.abs(u) < 6);
  };
  // Which logs a pylon takes: none over an opening nor behind the gate's open leaf, by the wall that can be broken, nor on the climb's ledges.
  const armed = (i: number) => {
    const u = a + ((b - a) * (i + 0.5)) / n;
    const by = x
      ? c > 0 && u > GATE.x0 - 1.2 && u < GATE.x1 + 2.8
      : c > 0
        ? u > CRACKED.z0 - 1.6 && u < CRACKED.z1 + 1.6
        : u > CORNICE.z0 - 0.6 && u < CORBEL.z1 + 0.6;
    return y === 0 && !by && n >= EVERY && i % EVERY === EVERY >> 1;
  };
  for (let i = 0; i < n; i++) {
    if (armed(i)) {
      const u = a + ((b - a) * (i + 0.5)) / n;
      const out = c > 0 ? 1 : -1;
      blade(
        iron,
        [P(u, top - 0.3, out * 0.35), P(u, top + 0.9, out * 0.5), P(u, top + 2.15, out * 0.05)],
        [0.34, 0.42, 0],
        0.16,
        x ? [1, 0, 0] : [0, 0, 1],
      );
    }
  }
  for (const way of [-1, 1] as const) {
    const e = x ? (way * Math.PI) / 2 : way > 0 ? 0 : Math.PI;
    const hidden = (u: number) =>
      way * c < 0 && BACKS.some(q => q[0] === along && c < 0 && u > q[1] && u < q[2]);
    // The dark between two logs, over the bare box.
    const m: Vec3 = x ? [0, 0, way] : [way, 0, 0];
    patch(s.of('olive', 0.35, TEX.WALL), [
      [P(a, y, way * 0.505), m, a, 0],
      [P(b, y, way * 0.505), m, b, 0],
      [P(b, top, way * 0.505), m, b, 1],
      [P(a, top, way * 0.505), m, a, 1],
    ]);
    for (let i = 0; i < n; i++) {
      const u = a + ((b - a) * (i + 0.5)) / n;
      if (hidden(u)) {
        continue;
      }
      if (armed(i)) {
        pylon(s, facing(P(u, 0, way * 0.5), x ? [0, way] : [way, 0]), i + (x ? 1 : 0), told(i));
        continue;
      }
      const [px, , pz] = P(u, 0, way * 0.5);
      log(s, px, pz, e, y || STONE - 0.12, top - 0.25);
    }
    for (const h of BANDS) {
      if (h < y + 0.2) {
        continue;
      }
      // Broken where a building hides it.
      const cuts = BACKS.filter(q => way * c < 0 && c < 0 && q[0] === along).flatMap(q => [
        q[1],
        q[2],
      ]);
      const ends = [a, ...cuts.filter(q => q > a && q < b), b].sort((p, q) => p - q);
      for (let i = 0; i + 1 < ends.length; i++) {
        const [p, q] = [ends[i], ends[i + 1]];
        if (q - p < 0.1 || hidden((p + q) / 2)) {
          continue;
        }
        const t = 0.1;
        const row = [
          [0.64, h - t],
          [0.7, h - t + 0.02],
          [0.7, h + t - 0.02],
          [0.64, h + t],
        ];
        for (let j = 0; j < 3; j++) {
          const [[o0, y0], [o1, y1]] = [row[j], row[j + 1]];
          const up = j === 1 ? 0 : j ? 1 : -1;
          const m: Vec3 = x ? [0, up, up ? 0.3 * way : way] : [up ? 0.3 * way : way, up, 0];
          patch(iron, [
            [P(p, y0, way * o0), m, p, y0],
            [P(q, y0, way * o0), m, q, y0],
            [P(q, y1, way * o1), m, q, y1],
            [P(p, y1, way * o1), m, p, y1],
          ]);
        }
      }
    }
  }
};

/** A steep round roof of turf over shingles: its eave at `y`, `o` out, `h` high, its poles crossed over it. */
const cone = (
  s: Stuff,
  plan: Rim[],
  [cx, cz]: [number, number],
  y: number,
  o: number,
  h: number,
) => {
  swept(s.of('wood', 0.6), plan, [
    [-1.98, y + 0.3],
    [-0.4, y + 0.2],
    [o, y - 0.06],
    [o + 0.03, y + 0.1],
    [o - 0.5, y + 0.42],
  ]);
  swept(s.own(0.9, TEX.STONE), plan, [
    [o - 0.44, y + 0.36],
    [o - 0.5, y + 0.52],
    [o - 1.2, y + 0.4 + h * 0.34],
    [-1.4, y + 0.4 + h * 0.66],
    [-1.9, y + 0.4 + h],
  ]);
  // Forged ribs down it to blades over the eave, a spike.
  const { r } = DRUMS;
  const slope = [
    [r + o - 0.08, y + 0.14],
    [r + o - 0.5, y + 0.52],
    [r + o - 1.2, y + 0.42 + h * 0.34],
    [r - 1.4, y + 0.42 + h * 0.66],
    [0.12, y + 0.4 + h],
  ];
  const alloy = forged(s, 1.05);
  for (let i = 0; i < 5; i++) {
    const e = (i * 2 * Math.PI) / 5 + 0.4;
    const [p, q] = [Math.cos(e), Math.sin(e)];
    tube(
      alloy,
      slope.map(([d, v]): Vec3 => [cx + d * p, v, cz + d * q]),
      0.075,
      4,
    );
    const from = r + o - 0.15;
    blade(
      alloy,
      [
        [cx + from * p, y + 0.02, cz + from * q],
        [cx + (from + 0.32) * p, y + 0.12, cz + (from + 0.32) * q],
        [cx + (from + 0.62) * p, y + 0.5, cz + (from + 0.62) * q],
      ],
      [0.14, 0.13, 0],
      0.07,
      [-q, 0, p],
    );
  }
  blade(
    alloy,
    [
      [cx, y + 0.2 + h, cz],
      [cx, y + 0.8 + h, cz],
      [cx, y + 1.9 + h, cz],
    ],
    [0.2, 0.15, 0],
    0.12,
    [0, 0, 1],
  );
};

/** Ribs of armour up a round shaft, `step` apart, a line down each. */
const ribbed = (s: Stuff, plan: readonly Rim[], step: number, y0: number, y1: number) =>
  paced(plan, step).forEach(([x, z, n, m], i) => {
    const to = facing([x - n * 0.03, 0, z - m * 0.03], [n, m]);
    const mid = y0 + (y1 - y0) * 0.52;
    plate(s, to, shield(0.27, y0, mid + 0.12, 0.2, 0.09), { deep: 0.22, cut: 0.07 });
    plate(s, to, shield(0.25, mid, y1, 0.17, 0.09), { deep: 0.2, cut: 0.06, light: 1.1 });
    const x1 = i % 2 ? 0.06 : -0.06;
    line(
      s,
      to,
      [
        [0, mid + 0.3],
        [0, mid + 1],
        [x1, mid + 1.15],
        [x1, y1 - 0.3],
      ],
      0.212,
      0.1,
    );
  });

export const drum = (s: Stuff, { x, z, half }: { x: number; z: number; half?: boolean }) => {
  const { r, top } = DRUMS;
  const plan = half ? arc(x, z, r, Math.PI / 2, 1.5 * Math.PI, 8) : ring(x, z, r, 16);
  swept(s.of('bunker', 0.85), plan, [
    [0.14, 0],
    [0.05, 1.8],
    [-0.3, 2],
  ]);
  palisade(s, plan, { y0: 1.8, y1: top - 0.6, r: 0.3, inset: 0.24 });
  band(s, plan, 2.6, 0.07, 0.16);
  band(s, plan, 5, 0.07, 0.16);
  ribbed(s, plan, 2.7, 0, top - 0.7);
  if (x === MAST.x && z === MAST.z) {
    mast(s);
  } else {
    cone(s, plan, [x, z], top - 0.7, 0.5, 2.1);
  }
};

/** A watchtower: upright logs on stone, a platform behind stakes, a steep roof, a skull on its front. */
export const tower = (s: Stuff, t: Tower) => {
  const { r, top, w, rail, thick, eaves } = TOWERS;
  const to = towerTo(t);
  const alloy = forged(s, 1.05);
  const round = front(t, -r);
  // Its lower half in two forged shells, logs over them.
  const shellOf = forged(s, 0.8);
  swept(shellOf, round, [
    [0.14, 0],
    [0.14, 1.5],
    [0.09, 1.6],
    [0.04, 1.6],
  ]);
  swept(shellOf, round, [
    [0.08, 1.55],
    [0.08, 2.95],
    [0.02, 3.06],
    [-0.3, 3.06],
  ]);
  // The seams between their plates.
  for (const [k, [x, z, n, m]] of paced(round, 0.82).entries()) {
    const seam = { ...s.of('soot', 0.5), to: facing([x, 0, z], [n, m]) };
    const [y0, y1, o] = k % 2 ? [0.06, 1.46, 0.155] : [1.66, 2.9, 0.095];
    strip(seam, [-0.03, y0], [0.03, y1], o);
  }
  palisade(s, round, { y0: 3, y1: top - 0.35, r: 0.27, inset: 0.22 });
  ribbed(s, round, 2.05, 0, top - 0.3);
  // The floor's rim, forged.
  swept(alloy, round, [
    [-0.1, top - 0.34],
    [0.14, top - 0.2],
    [0.14, top],
    [-0.1, top + 0.002],
  ]);
  lid(s.of('soot', 1, TEX.STEEL), [...round, ...placed(t, [[-r, -r, 0, 0]])], top + 0.002);
  const wall = front(t, w - r);
  // Its rail in one forged shell, small blades along it; blackened inside, the lamp over it is close.
  const black = s.of('soot', 1, TEX.STEEL);
  swept(alloy, wall, [
    [0.02, top],
    [0.09, top + 0.14],
    [0.09, top + rail - 0.16],
    [0.02, top + rail - 0.04],
  ]);
  swept(black, wall, [
    [0.02, top + rail - 0.04],
    [-thick, top + rail - 0.04],
    [-thick, top],
  ]);
  for (const [x, z, n, m] of paced(wall, 0.72)) {
    const [px, pz] = [x - (n * thick) / 2, z - (m * thick) / 2];
    blade(
      black,
      [
        [px, top + rail - 0.08, pz],
        [px + n * 0.12, top + rail + 0.32, pz + m * 0.12],
      ],
      [0.17, 0],
      0.09,
      [n, 0, m],
    );
  }
  const p = r - thick / 2;
  for (const [a, b] of [
    [p * 0.81, p * 0.59],
    [-p * 0.81, p * 0.59],
    [p, -r + 0.2],
    [-p, -r + 0.2],
  ]) {
    pole(
      alloy,
      [
        to([a, top + 0.02, b]),
        to([a * 1.02, (top + eaves) / 2, b * 1.02]),
        to([a, eaves + 0.2, b]),
      ],
      0.1,
      6,
    );
  }
  const [x, , z] = to([0, 0, 0]);
  cone(s, ring(x, z, r, 16), [x, z], eaves + 0.06, 0.55, 2.6);
  const f = to([0, top + 0.5, r + 0.02]);
  const face = frame(f, Math.atan2(t.b[0], t.b[1]) + Math.PI);
  skull(s, ([a, b, c]) => face([a, b, -c]), 1.6);
};
