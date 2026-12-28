// What the fort's walls and buildings wear, drawn only: the wire along the wall wherever it holds, the
// gate's leaf, the breach's torn edges, roof trims, door frames, the towers' posts, the radio mast.
import {
  BARRACKS,
  BREACH,
  GATE,
  HQ,
  LODGE,
  MESS,
  RADIO,
  ROOFS,
  SHED,
  SHELTER,
  SLIT,
  TOWERS,
  WALL,
} from '../../shared/fort/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { frame, lampBox, rod, slab } from '../yard/kit';
import { chance } from './stuff';
import type { Stuff } from './stuff';
import { tilted } from './props';

/** The curtain wall's runs under the wire, along their middles. */
const M = (WALL.half + WALL.out) / 2;
const RUNS: [a: [number, number], b: [number, number]][] = [
  [
    [-M, -M],
    [M, -M],
  ],
  [
    [-M, M],
    [M, M],
  ],
  [
    [-M, -M],
    [-M, ROOFS.z0],
  ],
  [
    [-M, ROOFS.z1],
    [-M, M],
  ],
  [
    [M, -M],
    [M, BREACH.z0],
  ],
  [
    [M, BREACH.z1],
    [M, M],
  ],
];

/** Coils of wire between posts, thick enough not to shimmer from the yard. */
const wire = (s: Stuff) => {
  const iron = s.of('iron', 0.9, TEX.STEEL);
  const [R, PITCH, SIDES] = [0.32, 0.75, 7];
  for (const [[x0, z0], [x1, z1]] of RUNS) {
    const l = Math.hypot(x1 - x0, z1 - z0);
    const [dx, dz] = [(x1 - x0) / l, (z1 - z0) / l];
    const n = Math.floor(l / PITCH);
    const at = (t: number): Vec3 => {
      const a = (t / SIDES) * 2 * Math.PI;
      const d = Math.min(l, (t / SIDES) * PITCH);
      return [
        x0 + dx * d - dz * R * Math.cos(a),
        WALL.top + 0.4 + R * Math.sin(a),
        z0 + dz * d + dx * R * Math.cos(a),
      ];
    };
    for (let t = 0; t < n * SIDES; t++) {
      rod(iron, at(t), at(t + 1), 0.022, 3);
    }
    for (let d = 0.1; d < l; d += 3) {
      const [x, z] = [x0 + dx * d, z0 + dz * d];
      rod(iron, [x, WALL.top - 0.05, z], [x, WALL.top + 0.85, z], 0.045, 5);
    }
  }
  // The coping, and buttresses inside and out, that break the long faces up.
  for (const [[x0, z0], [x1, z1]] of RUNS) {
    const x = z0 === z1;
    const [a, b] = x ? [x0, x1] : [z0, z1];
    const c = x ? z0 : x0;
    const box = (
      k: ReturnType<Stuff['of']>,
      u0: number,
      u1: number,
      y0: number,
      y1: number,
      t: number,
    ) =>
      slab(k, x ? [u0, y0, c - t] : [c - t, y0, u0], x ? [u1, y1, c + t] : [c + t, y1, u1], 0.05);
    box(s.of('bunker', 1.1), a, b, WALL.top - 0.02, WALL.top + 0.1, 0.6);
    box(s.of('bunker', 0.8), a, b, WALL.top - 0.45, WALL.top - 0.25, 0.54);
    const n = Math.round((b - a) / 5.8);
    for (let i = 1; i < n; i++) {
      const u = a + ((b - a) * i) / n;
      box(s.of('wall', 0.86), u - 0.3, u + 0.3, 0, WALL.top - 0.45, 0.62);
    }
  }
};

/** The gate: its shut leaf's ribs and brace, the open one folded on the wall, painted posts. */
const gate = (s: Stuff) => {
  const [paint, rib] = [s.of('olive', 0.9), s.of('olive', 1.2)];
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
  for (const x of [GATE.x0 - 0.25, GATE.x1 + 0.02]) {
    slab(
      s.of('bunker', 1),
      [x - 0.02, 0, WALL.half - 0.12],
      [x + 0.25, GATE.lintel + 0.1, WALL.half],
      0.04,
    );
  }
  slab(
    s.of('bunker', 1),
    [GATE.x0 - 0.4, GATE.lintel, WALL.half - 0.14],
    [GATE.x1 + 0.4, GATE.lintel + 0.4, WALL.half + 0.02],
    0.05,
  );
};

/** Torn concrete up both edges of a gap in the wall, and its bare irons. */
const torn = (s: Stuff, x0: number, x1: number, z: number, way: 1 | -1, y0: number, y1: number) => {
  for (let y = y0, i = 0; y < y1; i++) {
    const c = (k: number) => chance(z + k, y, i);
    const h = 0.5 + 0.5 * c(1);
    const r = 0.1 + 0.3 * c(2);
    slab(
      tilted(
        s.of('bunker', 0.8 + 0.3 * c(3)),
        [(x0 + x1) / 2, y + h / 2, z],
        0,
        (c(4) - 0.5) * 0.3,
      ),
      [-(x1 - x0) / 2 - 0.02, -h / 2, way > 0 ? -0.3 : -r],
      [(x1 - x0) / 2 + 0.02, h / 2, way > 0 ? r : 0.3],
      0.08,
    );
    if (c(5) < 0.6) {
      const x = x0 + (x1 - x0) * c(6);
      rod(s.of('rust', 0.8), [x, y, z], [x + 0.1, y + 0.15, z + way * (0.4 + 0.4 * c(7))], 0.02, 5);
    }
    y += h * 0.85;
  }
};

interface House {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
}

/** A trim round a roof's edge, and a gutter pipe down two corners. */
const eaves = (s: Stuff, { x0, x1, z0, z1, top }: House, drop = 0.34) => {
  const k = s.of('iron', 0.75, TEX.STEEL);
  const [a, b] = [0.09, 0.02];
  const y0 = top - drop;
  const y1 = top - 0.02;
  slab(k, [x0 - a, y0, z0 - a], [x1 + a, y1, z0 + b], 0.03);
  slab(k, [x0 - a, y0, z1 - b], [x1 + a, y1, z1 + a], 0.03);
  slab(k, [x0 - a, y0, z0 + b], [x0 + b, y1, z1 - b], 0.03);
  slab(k, [x1 - b, y0, z0 + b], [x1 + a, y1, z1 - b], 0.03);
  for (const [x, z] of [
    [x1 + 0.08, z0 + 0.5],
    [x1 + 0.08, z1 - 0.5],
  ]) {
    rod(k, [x, 0, z], [x, y0 + 0.05, z], 0.06, 8);
  }
};

/** A frame round an opening in a wall whose face is at `f` along the other axis, standing out by `way`. */
const jamb = (
  s: Stuff,
  x: boolean,
  f: number,
  way: number,
  a: number,
  b: number,
  y0: number,
  y1: number,
) => {
  const k = s.of('soot', 1.7);
  const t = 0.1;
  const put = (u0: number, u1: number, v0: number, v1: number) => {
    const [w0, w1] = [
      Math.min(f - way * 0.05, f + way * 0.07),
      Math.max(f - way * 0.05, f + way * 0.07),
    ];
    slab(k, x ? [u0, v0, w0] : [w0, v0, u0], x ? [u1, v1, w1] : [w1, v1, u1], 0.02);
  };
  put(a - t, a, y0 && y0 - t, y1 + t);
  put(b, b + t, y0 && y0 - t, y1 + t);
  put(a, b, y1, y1 + t);
  if (y0) {
    put(a, b, y0 - t, y0);
    // Bars: a look passes, a man does not.
    for (let u = a + 0.45; u < b - 0.2; u += 0.45) {
      put(u - 0.02, u + 0.02, y0, y1);
    }
  }
};

const DOOR_TOP = 2.3;
/** The outer openings of the buildings: across x (true) or z, the face, its way out, from, to, the floor they stand on; a slit. */
const OPENINGS: [
  x: boolean,
  f: number,
  way: number,
  a: number,
  b: number,
  floor?: number,
  slit?: true,
][] = [
  [true, BARRACKS.z0, -1, -29, -27.2],
  [true, BARRACKS.z1, 1, -26, -24.2],
  [false, BARRACKS.x1, 1, 3.8, 5.6],
  [false, BARRACKS.x1, 1, 10, 13, 0, true],
  [false, BARRACKS.x1, 1, 14.2, 15.2, 0, true],
  [true, RADIO.z0, -1, -25, -23.2],
  [true, RADIO.z0, -1, -31, -28, 0, true],
  [true, RADIO.z1, 1, -30, -28.2],
  [false, RADIO.x1, 1, -9, -7.2],
  [false, RADIO.x1, 1, -16, -14, 0, true],
  [true, MESS.z0, -1, -7, -5.2],
  [true, MESS.z0, -1, -13, -10, 0, true],
  [true, MESS.z1, 1, -9, -6, 0, true],
  [false, MESS.x0, -1, 9.8, 11.6],
  [false, MESS.x1, 1, 7.6, 10.6, 0, true],
  [true, HQ.z1, 1, 18, 20],
  [true, HQ.z1, 1, 11, 14, 0, true],
  [true, HQ.z1, 1, 24, 27, 0, true],
  [false, HQ.x0, -1, -28, -26.2],
  [false, HQ.x0, -1, -20.4, -18.6, 0, true],
  [false, HQ.x1, 1, -20, -17, 0, true],
  [true, HQ.z1, 1, 12, 15, HQ.floor, true],
  [true, HQ.z1, 1, 22, 25, HQ.floor, true],
  [false, HQ.x0, -1, -28.4, -25.4, HQ.floor, true],
  [false, HQ.x1, 1, -28, -25, HQ.floor, true],
  [true, SHELTER.z1, 1, -5, -3.2],
  [true, SHELTER.z1, 1, -1.6, 0, 0, true],
  [false, SHELTER.x0, -1, -32, -29.6, 0, true],
  [false, SHELTER.x1, 1, -32, -29.6, 0, true],
];

/** A tower's posts under its roof, its roof's edge, a searchlight on the parapet. */
const tower = (s: Stuff, [x0, x1, z0, z1]: readonly number[], yaw: number) => {
  const { top, rail, roof } = TOWERS;
  const k = s.of('iron', 0.8, TEX.STEEL);
  for (const x of [x0 + 0.15, x1 - 0.15]) {
    for (const z of [z0 + 0.15, z1 - 0.15]) {
      rod(k, [x, top, z], [x, roof, z], 0.07, 6);
    }
  }
  slab(k, [x0 - 0.36, roof - 0.1, z0 - 0.06], [x1 + 0.36, roof + 0.14, z0 + 0.04], 0.03);
  slab(k, [x0 - 0.36, roof - 0.1, z1 - 0.04], [x1 + 0.36, roof + 0.14, z1 + 0.06], 0.03);
  // Bands round its shaft.
  for (const y of [1.6, 3.2, top - 0.2]) {
    slab(s.of('bunker', 0.8), [x0 - 0.05, y, z0 - 0.05], [x1 + 0.05, y + 0.16, z1 + 0.05], 0.04);
  }
  // The searchlight, out: the night is the player's.
  const zf = yaw === 0 ? z0 + 0.15 : z1 - 0.15;
  const to = frame([(x0 + x1) / 2 + 0.9, top + rail, zf], yaw);
  rod({ ...k, to }, [0, 0, 0], [0, 0.22, 0], 0.05, 8);
  rod({ ...s.of('soot', 1.3), to }, [0, 0.42, 0.2], [0, 0.34, -0.22], 0.24, 14);
  rod({ ...k, to }, [0, 0.34, -0.22], [0, 0.335, -0.25], 0.25, 14);
};

/** The radio's lattice mast and its red lamp, the mark one finds his way by from anywhere outside. */
const mast = (out: number[], s: Stuff) => {
  const [x, z, y0, y1] = [-31.6, -16.4, RADIO.top, 17];
  const k = s.of('iron', 0.8, TEX.STEEL);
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

/** The guard house's lit window and its shut door. */
const lodge = (out: number[], s: Stuff) => {
  const [x0, x1, , top, z0, z1] = LODGE;
  eaves(s, { x0, x1, z0, z1, top });
  const warm = [0.95, 0.62, 0.28];
  lampBox(out, [x0 - 0.012, 1.2, z0 + 1], [x0 + 0.02, 2, z0 + 2.4], warm);
  jamb(s, false, x0, -1, z0 + 1, z0 + 2.4, 1.2, 2);
  jamb(s, false, x0, -1, z1 - 1.5, z1 - 0.5, 0, 2.1);
  slab(s.of('olive', 0.8), [x0 - 0.03, 0.02, z1 - 1.5], [x0 + 0.02, 2.1, z1 - 0.5], 0.02);
};

export const works = (out: number[], s: Stuff) => {
  wire(s);
  gate(s);
  torn(s, WALL.half, WALL.out, BREACH.z0, 1, 2.3, WALL.top);
  torn(s, WALL.half, WALL.out, BREACH.z1, -1, 2.3, WALL.top);
  torn(s, -WALL.out, -WALL.half, ROOFS.z0, 1, ROOFS.low - 0.1, WALL.top);
  torn(s, -WALL.out, -WALL.half, ROOFS.z1, -1, ROOFS.low - 0.1, WALL.top);
  [BARRACKS, RADIO, MESS, { ...HQ, top: HQ.top }, { ...SHELTER, z0: SHELTER.z0 + 0.1 }].forEach(h =>
    eaves(s, h),
  );
  eaves(s, { ...SHED, x1: SHED.x1 - 0.1 }, 0.28);
  // A course between the officer's two floors.
  slab(
    s.of('bunker', 1.1),
    [HQ.x0 - 0.06, HQ.ceil, HQ.z1 - 0.05],
    [HQ.x1 + 0.06, HQ.floor, HQ.z1 + 0.06],
    0.03,
  );
  slab(
    s.of('bunker', 1.1),
    [HQ.x1 - 0.05, HQ.ceil, HQ.z0],
    [HQ.x1 + 0.06, HQ.floor, HQ.z1 - 0.05],
    0.03,
  );
  slab(
    s.of('bunker', 1.1),
    [HQ.x0 - 0.06, HQ.ceil, HQ.z0],
    [HQ.x0 + 0.05, HQ.floor - 0.01, HQ.z1 - 0.05],
    0.03,
  );
  slab(
    s.of('bunker', 1.1),
    [HQ.x0 - 0.06, HQ.ceil, HQ.z0 - 0.06],
    [HQ.x1 + 0.06, HQ.floor, HQ.z0 + 0.05],
    0.03,
  );
  for (const [x, f, way, a, b, y = 0, slit] of OPENINGS) {
    jamb(s, x, f, way, a, b, slit ? y + SLIT[0] : y, y + (slit ? SLIT[1] : DOOR_TOP));
  }
  tower(s, TOWERS.south, 0);
  tower(s, TOWERS.north, Math.PI);
  mast(out, s);
  lodge(out, s);
};
