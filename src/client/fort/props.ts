// The fort's cover as it is drawn, each piece within its box (shared/fort/data.ts PROPS): rocks,
// trucks, containers, crates, sandbags, drums, tanks, cabinets, blocks, bunks, desks and rubble.
import type { Kind, Prop } from '../../shared/fort/data';
import { PROPS, ROOFS } from '../../shared/fort/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { stone } from '../shape/stone';
import type { Ink } from '../yard/kit';
import { lampBox, rod, run, slab } from '../yard/kit';
import { chance } from './stuff';
import type { Stuff } from './stuff';

/** A prop in its own frame: x along its long side, z across, from the middle of its foot. */
interface Piece {
  l: number;
  h: number;
  w: number;
  to: (p: Vec3) => Vec3;
  /** Its middle, for its chances. */
  at: [number, number];
}

const pieceOf = ({ box: [x0, x1, y0, y1, z0, z1] }: Prop): Piece => {
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const long = x1 - x0 >= z1 - z0;
  return {
    l: long ? x1 - x0 : z1 - z0,
    w: long ? z1 - z0 : x1 - x0,
    h: y1 - y0,
    to: long ? ([x, y, z]) => [cx + x, y0 + y, cz + z] : ([x, y, z]) => [cx - z, y0 + y, cz + x],
    at: [cx, cz],
  };
};

/** A rounded rock filling the half sizes `r` over (x, z), its foot under the ground. */
export const boulder = (out: number[], [x, y, z]: Vec3, [rx, ry, rz]: Vec3, shade = 1, lod = 3) => {
  const s = chance(x, z) * 40;
  const e = 0.62;
  const fat = (v: number) => Math.sign(v) * Math.abs(v) ** e;
  stone(
    out,
    lod,
    ([a, b, c]) => {
      const k =
        0.94 +
        0.05 * Math.sin(a * 5.1 + s) * Math.cos(c * 4.3 - s) +
        0.05 * Math.sin(b * 6.3 + c * 3.1 + s * 2);
      return [x + rx * fat(a) * k, y + ry * fat(b) * k, z + rz * fat(c) * k];
    },
    y,
    y + ry,
    s,
    shade,
    () => y - 0.3,
  );
};

const rock = (out: number[], _: Stuff, p: Piece) => {
  const [x, , z] = p.to([0, 0, 0]);
  const [ax, , az] = p.to([p.l / 2, 0, p.w / 2]);
  const [rx, rz] = [Math.abs(ax - x), Math.abs(az - z)];
  const [cx, y, cz] = p.to([0, 0, 0]);
  boulder(out, [cx, y, cz], [rx * 1.06, p.h * 1.04, rz * 1.06], 0.95, 4);
  // Two stones at its foot.
  for (const k of [0, 1]) {
    const a = 6.28 * chance(x, z, k + 1);
    const r = 0.22 + 0.2 * chance(x, z, k + 5);
    boulder(
      out,
      [x + Math.cos(a) * rx * 1.1, y, z + Math.sin(a) * rz * 1.1],
      [r, r * 0.8, r],
      0.85,
      2,
    );
  }
};

/** A cab, a flatbed under a canvas tilt, six wheels. */
const truck = (_: number[], s: Stuff, { l, w, h, to }: Piece) => {
  const [paint, dark, sheet] = [
    s.of('olive', 1, TEX.PAINT, to),
    s.of('soot', 1, TEX.PAINT, to),
    s.of('olive', 1.25, TEX.PAINT, to),
  ];
  const [a, b] = [-l / 2, w / 2];
  const cab = a + 0.3 * l;
  const r = 0.46;
  slab(dark, [a + 0.15, 0.5, -b + 0.35], [-a - 0.1, 0.78, b - 0.35]);
  // The bonnet, the cab, its windscreen and side windows, the bumper.
  slab(paint, [a + 0.08, 0.62, -b + 0.22], [a + 0.75, 1.32, b - 0.22], 0.09);
  slab(paint, [a + 0.6, 0.62, -b + 0.1], [cab, h - 0.18, b - 0.1], 0.1);
  slab(
    s.of('soot', 1.6, TEX.GLASS, to),
    [a + 0.565, 1.42, -b + 0.28],
    [a + 0.63, h - 0.42, b - 0.28],
    0.02,
  );
  for (const e of [-1, 1]) {
    slab(
      s.of('soot', 1.6, TEX.GLASS, to),
      [a + 0.85, 1.42, e * (b - 0.1) - 0.02],
      [cab - 0.22, h - 0.45, e * (b - 0.1) + 0.02],
      0.015,
    );
    // A headlamp, out.
    rod(
      s.of('iron', 1.2, TEX.STEEL, to),
      [a + 0.12, 0.98, e * (b - 0.42)],
      [a + 0.04, 0.98, e * (b - 0.42)],
      0.12,
      10,
    );
    for (const x of [a + 0.75, -a - 1.75, -a - 0.7]) {
      rod(dark, [x, r, e * (b - 0.02)], [x, r, e * (b - 0.32)], r, 14);
      rod(s.of('iron', 0.8, TEX.STEEL, to), [x, r, e * b], [x, r, e * (b - 0.1)], 0.17, 8);
    }
    // The mudguards.
    slab(
      paint,
      [a + 0.2, r + 0.46, e * (b - 0.17) - 0.16],
      [a + 1.3, r + 0.54, e * (b - 0.17) + 0.16],
      0.03,
    );
  }
  slab(dark, [a, 0.5, -b + 0.05], [a + 0.12, 0.72, b - 0.05], 0.03);
  // The bed and its tilt, hooped.
  slab(paint, [cab + 0.1, 0.8, -b], [-a, 1.3, b], 0.04);
  const roof = h - 1.3;
  run(
    sheet,
    [
      [-b + 0.06, 1.28],
      [-b + 0.06, 1.3 + roof * 0.66],
      [-b * 0.62, 1.3 + roof * 0.95],
      [0, h],
      [b * 0.62, 1.3 + roof * 0.95],
      [b - 0.06, 1.3 + roof * 0.66],
      [b - 0.06, 1.28],
    ].map(([z, y]) => [z, y] as const),
    0,
    cab + 0.16,
    -a - 0.05,
    0.05,
  );
};

/** Ribbed sides between its posts, doors at one end. */
const container = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const t = chance(...at) < 0.5 ? 'rust' : 'olive';
  const [k, post] = [s.of(t, 0.9, TEX.PAINT, to), s.of(t, 1.15, TEX.PAINT, to)];
  const [a, b] = [l / 2, w / 2];
  slab(k, [-a + 0.08, 0.06, -b + 0.08], [a - 0.08, h - 0.05, b - 0.08], 0.02);
  const n = Math.round((l - 0.4) / 0.32);
  for (let i = 0; i < n; i++) {
    const x = -a + 0.2 + ((i + 0.5) * (l - 0.4)) / n;
    for (const e of [-1, 1]) {
      slab(
        k,
        [x - 0.08, 0.16, e * (b - 0.06) - 0.045],
        [x + 0.08, h - 0.16, e * (b - 0.06) + 0.045],
        0.035,
      );
    }
  }
  for (const e of [-1, 1]) {
    for (const f of [-1, 1]) {
      slab(
        post,
        [e * (a - 0.08) - 0.08, 0, f * (b - 0.08) - 0.08],
        [e * (a - 0.08) + 0.08, h, f * (b - 0.08) + 0.08],
        0.02,
      );
    }
    for (const y of [0.08, h - 0.08]) {
      slab(
        post,
        [-a + 0.16, y - 0.08, e * (b - 0.07) - 0.07],
        [a - 0.16, y + 0.08, e * (b - 0.07) + 0.07],
        0.02,
      );
      slab(
        post,
        [e * (a - 0.07) - 0.07, y - 0.08, -b + 0.16],
        [e * (a - 0.07) + 0.07, y + 0.08, b - 0.16],
        0.02,
      );
    }
  }
  // The doors' bars and handles.
  for (const z of [-0.7, -0.25, 0.25, 0.7]) {
    rod(
      s.of('iron', 1.1, TEX.STEEL, to),
      [a - 0.03, 0.2, z * (b - 0.1)],
      [a - 0.03, h - 0.2, z * (b - 0.1)],
      0.028,
    );
  }
  slab(post, [a - 0.08, 0.2, -0.02], [a - 0.045, h - 0.2, 0.02], 0.01);
};

/** Boxes of planks within frames, as many tiers as a man-high stack needs. */
const crate = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const tiers = Math.max(1, Math.round(h / 1));
  const across = Math.max(1, Math.round(l / 1.8));
  const H = h / tiers;
  for (let t = 0; t < tiers; t++) {
    for (let c = 0; c < across; c++) {
      const L = l / across;
      const x = -l / 2 + (c + 0.5) * L;
      const off = 0.05 * chance(at[0], at[1], t * 3 + c);
      const [a, b] = [L / 2 - 0.02 - (t ? off : 0), w / 2 - (t ? off : 0)];
      const y = t * H;
      const light = 0.8 + 0.3 * chance(at[0], at[1], t + 7 * c);
      slab(
        s.of('wood', light * 0.8, TEX.WOOD, to),
        [x - a + 0.05, y + 0.03, -b + 0.05],
        [x + a - 0.05, y + H - 0.03, b - 0.05],
        0.02,
      );
      const k = s.of('wood', light * 1.15, TEX.WOOD, to);
      const e = 0.11;
      for (const p of [-1, 1]) {
        for (const q of [-1, 1]) {
          slab(
            k,
            [x + p * (a - e / 2) - e / 2, y, q * (b - e / 2) - e / 2],
            [x + p * (a - e / 2) + e / 2, y + H, q * (b - e / 2) + e / 2],
            0.02,
          );
          const v = y + (q > 0 ? H - e / 2 : e / 2);
          slab(
            k,
            [x - a + e, v - e / 2, p * (b - 0.04) - 0.04],
            [x + a - e, v + e / 2, p * (b - 0.04) + 0.04],
            0.015,
          );
          slab(
            k,
            [x + p * (a - 0.04) - 0.04, v - e / 2, -b + e],
            [x + p * (a - 0.04) + 0.04, v + e / 2, b - e],
            0.015,
          );
        }
      }
    }
  }
};

/** Courses of filled sacks, each set over the joints of the one below. */
const bags = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const rows = Math.round(h / 0.2);
  const H = h / rows;
  const n = Math.max(2, Math.round(l / 0.6));
  const L = l / n;
  for (let r = 0; r < rows; r++) {
    for (let i = r % 2 ? -0.5 : 0; i < n; i++) {
      const [x0, x1] = [Math.max(-l / 2, -l / 2 + i * L), Math.min(l / 2, -l / 2 + (i + 1) * L)];
      if (x1 - x0 < 0.1) {
        continue;
      }
      const c = chance(at[0] + i, at[1] + r);
      const b = w / 2 - 0.05 * c;
      slab(
        s.of('sack', 0.75 + 0.35 * c, TEX.PAINT, to),
        [x0 + 0.01, r * H - 0.015, -b],
        [x1 - 0.01, (r + 1) * H + 0.01, b],
        0.075,
      );
    }
  }
};

/** Barrels stood close, their hoops proud. */
const drums = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const r = Math.min(l, w) / 4 - 0.01;
  for (const [i, [x, z]] of [
    [-l / 4, -w / 4],
    [l / 4, -w / 4],
    [-l / 4, w / 4],
    [l / 4, w / 4],
  ].entries()) {
    const t = chance(at[0], at[1], i) < 0.6 ? 'rust' : 'olive';
    const k = s.of(t, 0.9 + 0.3 * chance(at[0], at[1], i + 4), TEX.PAINT, to);
    rod(k, [x, 0, z], [x, h - 0.02, z], r - 0.02, 14);
    for (const y of [0.03, h * 0.34, h * 0.67, h - 0.04]) {
      rod(k, [x, y - 0.03, z], [x, y + 0.03, z], r, 14);
    }
    rod(
      s.of('iron', 1, TEX.STEEL, to),
      [x + r * 0.5, h - 0.02, z],
      [x + r * 0.5, h + 0.015, z],
      0.04,
    );
  }
};

/** A fuel tank lying on two saddles, its cap and its pipe. */
const tank = (_: number[], s: Stuff, { l, w, h, to }: Piece) => {
  const r = Math.min(w, h - 0.2) / 2;
  const y = h - r;
  const k = s.of('olive', 1.15, TEX.PAINT, to);
  const a = l / 2;
  rod(k, [-a + 0.25, y, 0], [a - 0.25, y, 0], r, 20);
  for (const e of [-1, 1]) {
    rod(k, [e * (a - 0.25), y, 0], [e * a, y, 0], r, 20, r * 0.72);
    rod(
      s.of('soot', 1, TEX.PAINT, to),
      [e * a * 0.5 - 0.05, y, 0],
      [e * a * 0.5 + 0.05, y, 0],
      r + 0.025,
      20,
    );
    slab(
      s.of('bunker', 1, TEX.CONCRETE, to),
      [e * a * 0.5 - 0.22, 0, -w / 2 + 0.1],
      [e * a * 0.5 + 0.22, y - r * 0.55, w / 2 - 0.1],
      0.05,
    );
  }
  // Closed under it to the ground: nobody sees through where a shot does not go.
  slab(
    s.of('bunker', 0.7, TEX.CONCRETE, to),
    [-a + 0.4, 0, -w * 0.3],
    [a - 0.4, y - r * 0.7, w * 0.3],
    0.04,
  );
};

/** A steel cabinet: a plinth, two doors, slats, a lamp. */
const machine = (out: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  slab(s.of('soot', 1, TEX.PAINT, to), [-a + 0.05, 0, -b + 0.05], [a - 0.05, 0.12, b - 0.05], 0.02);
  slab(
    s.of('iron', 0.95, TEX.METAL, to),
    [-a + 0.02, 0.1, -b + 0.03],
    [a - 0.02, h, b - 0.03],
    0.04,
  );
  const n = Math.max(1, Math.round(l / 0.9));
  for (const e of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-a + 0.08 + (i * (l - 0.16)) / n, -a + 0.08 + ((i + 1) * (l - 0.16)) / n];
      slab(
        s.of('iron', 1.2, TEX.STEEL, to),
        [x0 + 0.03, 0.2, e * (b - 0.03) - 0.03],
        [x1 - 0.03, h - 0.12, e * (b - 0.03) + 0.03],
        0.015,
      );
      for (let v = 0; v < 4; v++) {
        const y = h * 0.62 + v * 0.07;
        slab(
          s.of('soot', 0.7, TEX.PAINT, to),
          [x0 + 0.12, y, e * b - 0.012],
          [x1 - 0.12, y + 0.035, e * b + 0.012],
          0.005,
        );
      }
      const on = chance(at[0], at[1], i + e) < 0.5;
      lampBox(
        out,
        [x1 - 0.14, h * 0.5, e * b - 0.015],
        [x1 - 0.1, h * 0.5 + 0.04, e * b + 0.015],
        on ? [0.2, 1.1, 0.5] : [1.2, 0.35, 0.1],
        to,
      );
    }
  }
};

/** A cast barrier, its foot spread. */
const block = (_: number[], s: Stuff, { l, w, h, to }: Piece) => {
  const b = w / 2;
  run(
    s.of('bunker', 1.1, TEX.CONCRETE, to),
    [
      [-b, 0],
      [-b, Math.min(0.25, h * 0.2)],
      [-b * 0.72, Math.min(0.5, h * 0.4)],
      [-b * 0.6, h - 0.05],
      [-b * 0.5, h],
      [b * 0.5, h],
      [b * 0.6, h - 0.05],
      [b * 0.72, Math.min(0.5, h * 0.4)],
      [b, Math.min(0.25, h * 0.2)],
      [b, 0],
    ],
    0,
    -l / 2,
    l / 2,
    0.05,
  );
};

/** Two beds one over the other, made, a locker under them. */
const bunk = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const iron = s.of('soot', 1.5, TEX.PAINT, to);
  for (const p of [-1, 1]) {
    for (const q of [-1, 1]) {
      rod(iron, [p * (a - 0.05), 0, q * (b - 0.05)], [p * (a - 0.05), h, q * (b - 0.05)], 0.035);
    }
  }
  slab(s.of('olive', 0.8, TEX.PAINT, to), [-a + 0.1, 0, -b + 0.1], [a - 0.1, 0.36, b - 0.1], 0.03);
  for (const [i, y] of [0.4, 1.2].entries()) {
    slab(iron, [-a + 0.03, y, -b + 0.04], [a - 0.03, y + 0.08, b - 0.04], 0.02);
    slab(
      s.of('sack', 1.2, TEX.PAINT, to),
      [-a + 0.06, y + 0.07, -b + 0.07],
      [a - 0.06, y + 0.24, b - 0.07],
      0.06,
    );
    slab(
      s.of('olive', 0.9 + 0.3 * chance(at[0], at[1], i), TEX.PAINT, to),
      [-a + 0.6, y + 0.1, -b + 0.05],
      [a - 0.05, y + 0.27, b - 0.05],
      0.06,
    );
    slab(
      s.of('render', 1.2, TEX.FABRIC, to),
      [-a + 0.1, y + 0.2, -b + 0.2],
      [-a + 0.48, y + 0.32, b - 0.2],
      0.05,
    );
  }
};

/** A closed desk with papers, a map and a lamp's foot. */
const table = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  slab(
    s.of('wood', 0.75, TEX.WOOD, to),
    [-a + 0.08, 0, -b + 0.08],
    [a - 0.08, h - 0.06, b - 0.08],
    0.03,
  );
  slab(s.of('wood', 1.1, TEX.WOOD, to), [-a, h - 0.07, -b], [a, h, b], 0.025);
  const n = Math.max(1, Math.round(l / 0.8));
  for (let i = 0; i < n; i++) {
    const x = -a + ((i + 0.5) * l) / n;
    for (const e of [-1, 1]) {
      slab(
        s.of('wood', 0.95, TEX.WOOD, to),
        [x - l / n / 2 + 0.12, 0.14, e * (b - 0.08) - 0.02],
        [x + l / n / 2 - 0.12, h - 0.18, e * (b - 0.08) + 0.02],
        0.015,
      );
    }
    const z = (chance(at[0], at[1], i) - 0.5) * (w - 0.5);
    slab(
      s.of('render', 1.2, TEX.CONCRETE, to),
      [x - 0.16, h - 0.005, z - 0.12],
      [x + 0.14, h + 0.012, z + 0.12],
      0.004,
    );
  }
};

/** Broken slabs leant on each other, their irons bare. */
const rubble = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  for (let i = 0; i < 7; i++) {
    const c = (k: number) => chance(at[0], at[1], i * 5 + k);
    const [hx, hy, hz] = [
      a * (0.35 + 0.25 * c(0)),
      h * (0.18 + 0.14 * c(1)),
      b * (0.4 + 0.25 * c(2)),
    ];
    const [cx, cy, cz] = [
      (a - hx) * (2 * c(3) - 1) * 0.9,
      i < 4 ? hy * 0.9 : h - hy * 1.1,
      (b - hz) * (2 * c(4) - 1) * 0.9,
    ];
    slab(
      tilted(
        s.of('bunker', 0.85 + 0.3 * c(1), TEX.CONCRETE, to),
        [cx, cy, cz],
        (c(2) - 0.5) * 0.7,
        (c(3) - 0.5) * 0.6,
      ),
      [-hx, -hy, -hz],
      [hx, hy, hz],
      0.05,
    );
  }
  slab(
    s.of('bunker', 0.7, TEX.CONCRETE, to),
    [-a * 0.7, 0, -b * 0.7],
    [a * 0.7, h * 0.8, b * 0.7],
    0.1,
  );
  for (const k of [0, 1, 2]) {
    const x = (chance(at[0], at[1], k + 60) - 0.5) * l * 0.7;
    rod(
      s.of('rust', 0.8, TEX.PAINT, to),
      [x, h * 0.8, 0],
      [x + 0.2, h + 0.25, 0.15 * (k - 1)],
      0.018,
    );
  }
};

/** An ink whose frame is set at `at`, turned by `yaw` and leant by `lean`. */
export const tilted = (k: Ink, at: Vec3, yaw: number, lean: number): Ink => {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [u, v] = [Math.sin(lean), Math.cos(lean)];
  const { to = (p: Vec3) => p } = k;
  return {
    ...k,
    to: ([x, y, z]) => {
      const [X, Y] = [x * v - y * u, x * u + y * v];
      return to([at[0] + X * c + z * s, at[1] + Y, at[2] - X * s + z * c]);
    },
  };
};

const DRAW: Record<Kind, (out: number[], s: Stuff, p: Piece) => void> = {
  rock,
  truck,
  container,
  crate,
  bags,
  drums,
  tank,
  machine,
  block,
  bunk,
  table,
  rubble,
};

/** The pump house's crate, a brush of its own in the layout. */
const STEP: Prop = {
  kind: 'crate',
  box: [ROOFS.x - 1.8, ROOFS.x, 0, ROOFS.crate, 9.4, 11.2],
};

export const props = (out: number[], s: Stuff) =>
  [...PROPS, STEP].forEach(p => DRAW[p.kind](out, s, pieceOf(p)));
