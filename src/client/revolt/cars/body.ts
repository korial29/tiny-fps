// A car's sheet metal in its own frame: the lower body lofted along it, its plan drawn in at both ends and its
// sides cut round over the wheels, and the greenhouse over it, one rounded loop whose cells are pillars, glass
// or holes. Built once with the city.
import { DOORS, SHAPES } from '../../../shared/revolt/cars';
import type { Model } from '../../../shared/revolt/cars';
import type { Vec3 } from '../../mesh';
import { block, roundBox, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import type { Ink } from '../../yard/kit';
import { facet } from '../../yard/kit';
import { NOTHING } from '../kit';
import type { Dice } from '../kit';
import { ARCH, LEAN_IN, LOOKS, SILL } from './data';

export type Kind = Exclude<Model, 'bus'>;
const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The lines of a model: its half width at the waist, its deck's height and its sides' lowest edge, all at `z` along it. */
export const linesOf = (kind: Kind) => {
  const { l, w, hood, roof } = SHAPES[kind];
  const look = LOOKS[kind];
  const h = l / 2;
  const axles = [-h + look.front, h - look.rear] as const;
  /** Half the width: full amidships, drawn in to the ends, their corners round. */
  const half = (z: number) => {
    const t = Math.abs(z) / h;
    const round = Math.max(0, Math.abs(z) - (h - 0.24)) / 0.24;
    return (w / 2) * (1 - 0.1 * t ** 5) - 0.24 * (1 - Math.sqrt(Math.max(0, 1 - round * round)));
  };
  /** The bonnet falls to the nose, the boot's lid a little to the tail; their ends roll over. */
  const deck = (z: number) => {
    const nose = look.nose + (hood - look.nose) * smooth(-h - 0.1, look.b0 + 0.25, z) ** 0.72;
    const tail = hood - (hood - look.tail) * smooth(look.b1 - 0.3, h + 0.1, z);
    const y = z < 0 ? Math.min(nose, hood) : tail;
    const roll = Math.max(0, Math.abs(z) - (h - 0.16)) / 0.16;
    // A van's tail rises into its box: hardly any roll there.
    const deep = roof > 2 && z > 0 ? 0.03 : 0.16;
    return y - deep * (1 - Math.sqrt(Math.max(0, 1 - roll * roll)));
  };
  const foot = (z: number) => {
    const r = look.wheel + ARCH;
    const up = Math.max(
      ...axles.map(a =>
        Math.abs(z - a) < r ? look.wheel + Math.sqrt(r * r - (z - a) ** 2) : SILL,
      ),
    );
    return Math.max(SILL + 0.06 * smooth(h - 0.5, h, Math.abs(z)), up);
  };
  /** How far out the side is at the height y: fullest under its crease, tucked in at the sill. */
  const side = (z: number, y: number) => {
    const t = (y - 0.58) / 0.5;
    const crease = 0.012 * Math.exp(-(((y - hood + 0.24) / 0.035) ** 2));
    return half(z) - 0.055 * t * t * (t < 0 ? 1.1 : 1.6) + crease - 0.012;
  };
  return { ...SHAPES[kind], ...look, doors: DOORS[kind], h, axles, half, deck, foot, side };
};
export type Lines = ReturnType<typeof linesOf>;

/** Where the loft is cut along the car: even, and close together round the arches and at both ends. */
const stations = ({ h, axles, wheel, doors }: Lines, gap: number): number[] => {
  const r = wheel + ARCH;
  const at = [
    ...Array.from({ length: 24 }, (_, i) => -h + (2 * h * i) / 23),
    ...axles.flatMap(a =>
      Array.from({ length: 13 }, (_, i) => a - r * Math.cos((Math.PI * i) / 12)),
    ),
    ...[0.02, 0.05, 0.1, 0.16].flatMap(d => [-h + d, h - d]),
    ...doors.flat(),
  ].sort((a, b) => a - b);
  // Each at `gap` from the last one kept: a far car's are few.
  let last = -Infinity;
  return at.filter((z, i) => {
    const on = z - last > gap || i === at.length - 1;
    last = on ? z : last;
    return on;
  });
};

/** Rows up a side, over its shoulder, to the middle of the deck. */
const SIDE = 7;
const OVER = 5;
/** The lower body: both sides and the decks, `ink` by the place along it and up it; no deck where the greenhouse stands, no side where `gone` says (an open door's). */
/** Metres between a car's sections by its level of detail: near, far, its shadow. */
export const GAPS = [0.004, 0.11, 0.3] as const;
export const lower = (
  c: Lines,
  ink: Ink,
  gone: (z: number, side: number) => boolean,
  gap: number,
) => {
  const zs = stations(c, gap);
  const m = 2 * (SIDE + OVER);
  const at = (i: number, j: number): Vec3 => {
    const z = zs[i];
    const s = j <= SIDE + OVER ? 1 : -1;
    const k = s > 0 ? j : m - j;
    const [y0, top] = [c.foot(z), c.deck(z)];
    const y1 = Math.max(y0 + 0.02, top - 0.07);
    if (k <= SIDE) {
      const y = y0 + ((y1 - y0) * k) / SIDE;
      return [s * c.side(z, y), y, z];
    }
    const a = (k - SIDE) / OVER;
    const x1 = c.side(z, y1);
    // The shoulder's quarter turn, then across the deck with a little crown.
    return a <= 0.41
      ? [
          s * (x1 - 0.09 * (1 - Math.cos((a / 0.4) * (Math.PI / 2)))),
          y1 + 0.06 * Math.sin((a / 0.4) * (Math.PI / 2)),
          z,
        ]
      : [s * (x1 - 0.09) * (1 - (a - 0.4) / 0.6), top - 0.01 + 0.035 * ((a - 0.4) / 0.6), z];
  };
  const open = (z: number) => z > c.b0 + 0.06 && z < c.b1 - (c.roof > 2 ? 0.36 : 0.06);
  sheet(
    (i, j) => {
      const z = (zs[i] + zs[i + 1]) / 2;
      const s = j < SIDE + OVER ? 1 : -1;
      const k = s > 0 ? j : m - 1 - j;
      return (k >= SIDE + 2 && open(z)) || (k < SIDE + 2 && gone(z, s)) ? NOTHING : ink;
    },
    zs.length - 1,
    m,
    at,
    { flip: true },
  );
  // Both ends closed over their last section.
  for (const i of [0, zs.length - 1]) {
    const ring = Array.from({ length: m + 1 }, (_, j) => at(i, j));
    facet(ink, ring, [0, 0.5, 0]);
  }
};

/** The arches' rolled lips and the black wells behind them. */
export const arches = (c: Lines, lip: Ink, well: Ink) => {
  const r = c.wheel + ARCH;
  for (const a of c.axles) {
    const turn = (t: number, q: number): [number, number] => [
      a - q * Math.cos(t),
      c.wheel + q * Math.sin(t),
    ];
    const n = 12;
    const from = -0.28;
    const t = (i: number) => from + ((Math.PI - 2 * from) * i) / n;
    for (const s of [-1, 1]) {
      const path = Array.from({ length: n + 1 }, (_, i): Vec3 => {
        const [z, y] = turn(t(i), r);
        return [s * (c.side(z, Math.max(y, SILL)) + 0.004), Math.max(y, SILL), z];
      });
      tube(lip, path, 0.016, 5);
      sheet(
        well,
        n,
        1,
        (i, j) => {
          const [z, y] = turn(t(i), r);
          const x = c.side(z, Math.max(y, SILL)) - (j ? 0.34 : 0.005);
          return [s * x, Math.max(y, SILL), z];
        },
        { flip: s < 0 },
      );
      const back = c.half(a) - 0.33;
      facet(
        well,
        path.map(([, y, z]): Vec3 => [s * back, y, z]),
        [s * (back - 1), c.wheel, a],
      );
    }
  }
};

/** One cell of the greenhouse: which pane it belongs to (none: metal). */
type Pane = 'front' | 'back' | 'left' | 'right';
/** The greenhouse: metal below, above and at the pillars; `pane` gives each window's ink. Its roof over it. */
export const upper = (
  c: Lines,
  ink: Ink,
  pane: (p: Pane) => Ink,
  shard: (p: Pane) => Ink | undefined,
  d: Dice,
  blind = false,
  level = 0,
) => {
  const foot = c.half(0) - 0.1;
  const n = [7, 4, 2][level];
  const low = roundBox(-foot, foot, c.b0, c.b1, 0.3, n);
  const top = foot - LEAN_IN * (c.roof > 2 ? 0.45 : 1);
  const high = roundBox(-top, top, c.z0, c.z1, 0.24, n);
  // Both loops have the same corners; the long sides are cut at the pillars.
  const loop: { a: readonly number[]; b: readonly number[]; z: number; face: Pane }[] = [];
  const cut = (i: number, k: number) => {
    const [p, q] = [low[i], low[i + 1]];
    const [u, v] = [high[i], high[i + 1]];
    const mix = (e: readonly number[], f: readonly number[]) => e.map((w, x) => w + (f[x] - w) * k);
    return { a: mix(p, q), b: mix(u, v) };
  };
  for (let i = 0; i < low.length - 1; i++) {
    const long = Math.abs(low[i + 1][1] - low[i][1]) > 1;
    const wide = Math.abs(low[i + 1][0] - low[i][0]) > 0.8;
    const ks = long ? [24, 16, 6][level] : wide ? [8, 4, 1][level] : 1;
    for (let k = 0; k < ks; k++) {
      const { a, b } = cut(i, k / ks);
      const face: Pane = long
        ? low[i][0] > 0
          ? 'right'
          : 'left'
        : (low[i][1] + low[i + 1][1]) / 2 < (c.b0 + c.b1) / 2
          ? 'front'
          : 'back';
      loop.push({ a, b, z: a[1], face });
    }
  }
  loop.push({ ...loop[0] });
  const y0 = (z: number) => c.deck(Math.max(c.b0, Math.min(c.b1, z))) - 0.03;
  const van = c.roof > 2;
  // A van's sides bow out and turn over into its roof on a wide curve; a car's roof starts at its rail.
  const turn = 0.3;
  const rows =
    van && level < 2
      ? [0, 0.1, 0.44, 0.78, 0.84, 0.89, 0.93, 0.965, 0.99, 1]
      : [0, 0.1, 0.5, 0.88, 1];
  const roof = c.roof - 0.05;
  const at = (i: number, j: number): Vec3 => skin(i, rows[j]);
  const skin = (i: number, h: number): Vec3 => {
    const { a, b, z, face } = loop[i];
    const bow = van ? (face === 'front' ? 0.1 : 0.045) : 0.03;
    const rise = y0(z) + (roof - y0(z)) * h;
    // How far past the curve's foot, 0 to 1.
    const q = van ? Math.max(0, rise - (roof - turn)) / turn : 0;
    const swell = bow * Math.sin(Math.PI * h) - turn * 0.72 * (1 - Math.sqrt(1 - q * q));
    return [a[0] + (b[0] - a[0]) * h + a[2] * swell, rise, a[1] + (b[1] - a[1]) * h + a[3] * swell];
  };
  const metal = (i: number) => {
    const { face } = loop[i];
    const z = (at(i, 2)[2] + at(i + 1, 2)[2]) / 2;
    if (face === 'left' || face === 'right') {
      return (
        c.pillars.some(p => Math.abs(z - p) < [0.06, 0.09, 0][level]) || (blind && z > c.pillars[0])
      );
    }
    const x = Math.abs((at(i, 2)[0] + at(i + 1, 2)[0]) / 2);
    return (
      x > foot - (van && face === 'back' ? 0.26 : 0.15) || (blind && face === 'back' && x < 0.09)
    );
  };
  sheet(
    (i, j) =>
      j === 0 || j >= 3 || metal(i) || (van && j === 1 && loop[i].face === 'back')
        ? ink
        : pane(loop[i].face),
    loop.length - 1,
    rows.length - 1,
    at,
    { flip: true },
  );
  // A van's box rounds its corners inside the body's: what shows between them is filled.
  if (van) {
    for (const s of [-1, 1]) {
      const [x0, x1] = [s * (foot - 0.42), s * (foot - 0.03)];
      block(ink, [Math.min(x0, x1), 0.9, c.b1 - 0.5], [Math.max(x0, x1), 1.13, c.b1 + 0.04], 0.11);
    }
  }
  // What is left of a broken pane: teeth of glass along its frame.
  for (let i = 0; i + 1 < loop.length; i++) {
    const k = metal(i) ? undefined : shard(loop[i].face);
    if (!k) {
      continue;
    }
    for (const [j, way] of [
      [1, 1],
      [3, -1],
    ] as const) {
      const [p, q, r] = [at(i, j), at(i + 1, j), at(i, j + way)];
      const t = d(0, 0.75) ** 2;
      const tip = p.map((v, x) => (v + q[x]) / 2 + (r[x] - v) * t) as Vec3;
      for (const o of [-1, 1]) {
        facet(k, [p, q, tip], [o * 9, 1, 0]);
      }
    }
  }
  // The roof: in rings to its middle, a soft crown.
  const cz = (c.z0 + c.z1) / 2;
  const edge = loop.map((_, i) => at(i, rows.length - 1));
  sheet(
    ink,
    loop.length - 1,
    4,
    (i, j) => {
      const [x, y, z] = edge[i];
      const k = [1, 0.93, 0.8, 0.4, 0][j];
      return [x * k, y + 0.05 * Math.sqrt(1 - k * k), cz + (z - cz) * k];
    },
    { flip: true },
  );
  /** A point of a face at the height `y`, `u` along it: x across the back, z along a side. */
  return (face: Pane, u: number, y: number): Vec3 => {
    const k = face === 'back' || face === 'front' ? 0 : 2;
    const p = (i: number) => skin(i, (y - y0(loop[i].z)) / (roof - y0(loop[i].z)));
    let best: Vec3 = [0, y, 0];
    let off = Infinity;
    for (let i = 0; i + 1 < loop.length; i++) {
      if (loop[i].face !== face) {
        continue;
      }
      const [a, b] = [p(i), p(i + 1)];
      const t = Math.max(0, Math.min(1, (u - a[k]) / (b[k] - a[k] || 1)));
      const q = a.map((v, x) => v + (b[x] - v) * t) as Vec3;
      if (Math.abs(q[k] - u) < off) {
        off = Math.abs(q[k] - u);
        best = q;
      }
    }
    return best;
  };
};
export type Skin = ReturnType<typeof upper>;
