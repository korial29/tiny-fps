// The fort's stores: containers, crates, sandbags, drums, fuel tanks, and the breach's rubble.
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { arc, block, patch, ring, roundBox, swept, tube } from '../../shape/rounded';
import type { Rim } from '../../shape/rounded';
import { rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { COAT, chance } from '../stuff';
import type { Stuff } from '../stuff';
import { tilted } from '../tilted';
import type { Piece } from './piece';

/** Corrugated sides between round rails and corner posts, doors at one end. */
export const container = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const t = chance(...at) < 0.5 ? 'rust' : 'olive';
  const [k, post] = [s.of(t, 1.08, COAT, to), s.of(t, 1.36, COAT, to)];
  const [a, b] = [l / 2, w / 2];
  // The sheet: waves along both sides, from the outline's straight runs.
  const n = Math.round((l - 0.36) / 0.4);
  const waves = (e: number): Rim[] =>
    Array.from({ length: 4 * n + 1 }, (_, i): Rim => {
      const x = -a + 0.18 + ((l - 0.36) * i) / (4 * n);
      const p = (i * Math.PI) / 2;
      const d = 0.03 * (1 - Math.cos(p + 0.8));
      const slope = 0.62 * Math.sin(p + 0.8);
      const q = Math.hypot(1, slope);
      return [x, e * (b - 0.04 - d), slope / q, e / q];
    });
  for (const e of [-1, 1]) {
    swept(k, waves(e), [
      [0, 0.1],
      [0, h - 0.1],
    ]);
  }
  for (const x of [-a + 0.06, a - 0.06]) {
    swept(
      k,
      [
        [x, -b + 0.1, Math.sign(x), 0],
        [x, b - 0.1, Math.sign(x), 0],
      ],
      [
        [0, 0.1],
        [0, h - 0.1],
      ],
    );
  }
  // The rails round its foot and its roof, its posts.
  const rim = roundBox(-a, a, -b, b, 0.13, 3);
  swept(post, rim, [
    [-0.02, 0],
    [0, 0.03],
    [0, 0.15],
    [-0.04, 0.19],
    [-0.1, 0.2],
  ]);
  swept(
    post,
    rim,
    [
      [-0.1, h - 0.21],
      [-0.03, h - 0.19],
      [0, h - 0.15],
      [0, h - 0.06],
      [-0.03, h - 0.015],
      [-0.08, h],
    ],
    true,
  );
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const m = Math.atan2(z, x);
      swept(post, arc(x * (a - 0.13), z * (b - 0.13), 0.13, m - 2, m + 2, 6), [
        [0, 0.12],
        [0, h - 0.12],
      ]);
    }
  }
  // The doors' round bars, their joint.
  for (const z of [-0.7, -0.25, 0.25, 0.7]) {
    tube(
      s.of('iron', 1.1, TEX.STEEL, to),
      [
        [a - 0.02, 0.2, z * (b - 0.1)],
        [a - 0.02, h - 0.2, z * (b - 0.1)],
      ],
      0.032,
      6,
    );
  }
};

/** Chests with rounded edges and two bands, as many tiers as a man-high stack needs. */
export const crate = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const tiers = Math.max(1, Math.round(h / 1));
  const across = Math.max(1, Math.round(l / 1.8));
  const H = h / tiers;
  for (let t = 0; t < tiers; t++) {
    for (let c = 0; c < across; c++) {
      const L = l / across;
      const off = t ? 0.06 * chance(at[0], at[1], t * 3 + c) : 0;
      const [a, b] = [L / 2 - 0.015 - off, w / 2 - off];
      const [x, y] = [-l / 2 + (c + 0.5) * L, t * H];
      const light = 0.85 + 0.25 * chance(at[0], at[1], t + 7 * c);
      const wood = chance(at[0], at[1], c + 11 * t) < 0.6;
      const [body, band] = wood
        ? [s.of('wood', light * 0.85, TEX.WOOD, to), s.of('wood', light * 1.15, TEX.WOOD, to)]
        : [s.of('olive', light * 1.2, TEX.WOOD, to), s.of('soot', 1.9, COAT, to)];
      block(
        body,
        [x - a + 0.03, y + 0.02, -b + 0.03],
        [x + a - 0.03, y + H, b - 0.03],
        0.1,
        0.07,
        3,
      );
      const plan = roundBox(x - a, x + a, -b, b, 0.12, 3);
      for (const v of [0.16, H - 0.24]) {
        swept(band, plan, [
          [-0.04, y + v - 0.065],
          [0, y + v - 0.04],
          [0, y + v + 0.04],
          [-0.04, y + v + 0.065],
        ]);
      }
      // A rope handle at each end.
      for (const e of [-1, 1]) {
        const X = x + e * (a - 0.02);
        tube(
          s.of('sack', 0.9, TEX.PAINT, to),
          arc(0, y + H * 0.56, 0.16, Math.PI, 2 * Math.PI, 5).map(([z, v]): Vec3 => [
            X + e * 0.015,
            v,
            z,
          ]),
          0.022,
          4,
        );
      }
    }
  }
};

/** Courses of filled sacks, each a rounded pillow set over the joints of the course below. */
export const bags = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const rows = Math.round(h / 0.27);
  const H = h / rows;
  const n = Math.max(2, Math.round(l / 0.7));
  const L = l / n;
  for (let r = 0; r < rows; r++) {
    for (let i = r % 2 ? -0.5 : 0; i < n; i++) {
      const [x0, x1] = [Math.max(-l / 2, -l / 2 + i * L), Math.min(l / 2, -l / 2 + (i + 1) * L)];
      if (x1 - x0 < 0.1) {
        continue;
      }
      const c = chance(at[0] + i, at[1] + r);
      sack(
        s.of('sack', 0.8 + 0.3 * c, TEX.PAINT, to),
        [(x0 + x1) / 2, r * H, (c - 0.5) * 0.06],
        [(x1 - x0) / 2 + 0.03, H * 1.12, w / 2 - 0.03 * c],
        [...(x0 < 0.01 - l / 2 ? [-1] : []), ...(x1 > l / 2 - 0.01 ? [1] : [])],
      );
    }
  }
};
/** A sack on `at`: half its length, its height, half its width; a pillow drawn in to its tied ends, those in `shut` closed. */
const sack = (k: Ink, [x, y, z]: Vec3, [a, h, b]: Vec3, shut: readonly number[]) => {
  // Along it, how full it is there, and how far its skin leans along it.
  const rings = [
    [-1, 0.42, -1],
    [-0.8, 0.92, -0.55],
    [0, 1.02, 0],
    [0.8, 0.92, 0.55],
    [1, 0.42, 1],
  ];
  const n = 8;
  const full = (v: number) => Math.sign(v) * Math.abs(v) ** 0.7;
  const pt = (i: number, j: number) => {
    const [u, f, lean] = rings[i];
    const t = (2 * Math.PI * (j + 0.5)) / n;
    const [c, q] = [Math.cos(t), Math.sin(t)];
    const p: Vec3 = [x + a * u, y + (h / 2) * (1 + f * full(q)), z + b * f * full(c)];
    const l = Math.hypot(lean, 1);
    // Its cloth is laid between the paint's grooves, a metre apart.
    return [p, [lean / l, q / l, c / l] as Vec3, 0.5 + 0.3 * u, 0.15 + (0.7 * j) / n] as const;
  };
  for (let i = 0; i + 1 < rings.length; i++) {
    for (let j = 0; j < n; j++) {
      // Its flat under side lies on the course below, or on the ground.
      if (j === 5) {
        continue;
      }
      patch(k, [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]);
    }
  }
  for (const e of shut) {
    const v = (j: number) => {
      const q = pt(e < 0 ? 0 : 4, j);
      return [q[0], [e, 0, 0] as Vec3, 0.5 + 0.4 * q[1][2], 0.5 + 0.4 * q[1][1]] as const;
    };
    for (let j = 1; j + 1 < n; j += 2) {
      patch(k, [v(0), v(j), v(j + 1), v(j + 2)]);
    }
  }
};

/** Barrels stood close, their hoops rolled. */
export const drums = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const r = Math.min(l, w) / 4 - 0.01;
  for (const [i, [x, z]] of [
    [-l / 4, -w / 4],
    [l / 4, -w / 4],
    [-l / 4, w / 4],
    [l / 4, w / 4],
  ].entries()) {
    const t = chance(at[0], at[1], i) < 0.6 ? 'rust' : 'olive';
    const k = s.of(t, 0.9 + 0.3 * chance(at[0], at[1], i + 4), COAT, to);
    const hoop = (y: number) =>
      [
        [-0.03, y - 0.05],
        [0, y - 0.02],
        [0, y + 0.02],
        [-0.03, y + 0.05],
      ] as [number, number][];
    swept(
      k,
      ring(x, z, r, 12),
      [
        [0, 0],
        [0, 0.03],
        [-0.03, 0.06],
        ...hoop(h * 0.34),
        ...hoop(h * 0.67),
        [-0.03, h - 0.07],
        [0, h - 0.03],
        [-0.02, h],
        [-0.05, h - 0.03],
      ],
      true,
    );
    rod(
      s.of('iron', 1, TEX.STEEL, to),
      [x + r * 0.5, h - 0.03, z],
      [x + r * 0.5, h + 0.01, z],
      0.04,
    );
  }
};

/** A fuel tank lying on two saddles, its ends domed, its cap and its pipe. */
export const tank = (_: number[], s: Stuff, { l, w, h, to }: Piece) => {
  const r = Math.min(w, h - 0.2) / 2;
  const y = h - r;
  const k = s.of('olive', 1.36, COAT, to);
  const a = l / 2;
  // Swept along its length: [x, z, height] of the sweep are its [z, y, x].
  const along: Ink = { ...k, to: ([p, q, d]) => to([q, y + d, p]) };
  const plan = ring(0, 0, r, 22);
  swept(along, plan, [
    [-r, -a],
    [-r * 0.7, -a + 0.05],
    [-r * 0.32, -a + 0.17],
    [-r * 0.08, -a + 0.38],
    [0, -a + 0.6],
    [0, a - 0.6],
    [-r * 0.08, a - 0.38],
    [-r * 0.32, a - 0.17],
    [-r * 0.7, a - 0.05],
    [-r, a],
  ]);
  for (const e of [-1, 1]) {
    swept({ ...s.of('soot', 1.5, COAT), to: along.to }, plan, [
      [0, e * a * 0.5 - 0.09],
      [0.03, e * a * 0.5 - 0.05],
      [0.03, e * a * 0.5 + 0.05],
      [0, e * a * 0.5 + 0.09],
    ]);
    block(
      s.of('bunker', 1, TEX.CONCRETE, to),
      [e * a * 0.5 - 0.24, 0, -w / 2 + 0.12],
      [e * a * 0.5 + 0.24, y - r * 0.5, w / 2 - 0.12],
      0.1,
      0.06,
    );
  }
  // Closed under it to the ground: nobody sees through where a shot does not go.
  block(
    s.of('bunker', 0.7, TEX.CONCRETE, to),
    [-a + 0.4, 0, -w * 0.3],
    [a - 0.4, y - r * 0.6, w * 0.3],
    0.1,
  );
  const iron = s.of('iron', 1, TEX.STEEL, to);
  rod(iron, [0, h - 0.06, 0], [0, h + 0.08, 0], 0.26, 12);
  tube(
    iron,
    [
      [a * 0.7, h - 0.2, 0],
      ...arc(a - 0.2, h - 0.25, 0.26, Math.PI / 2, 0, 4).map(([p, q]): Vec3 => [p, q, 0]),
      [a + 0.06, 0, 0],
    ],
    0.05,
    6,
  );
};

/** Broken slabs leant on each other, their irons bare. */
export const rubble = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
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
    block(
      tilted(
        s.of('bunker', 0.85 + 0.3 * c(1), TEX.CONCRETE, to),
        [cx, cy, cz],
        (c(2) - 0.5) * 0.7,
        (c(3) - 0.5) * 0.6,
      ),
      [-hx, -hy, -hz],
      [hx, hy, hz],
      0.14,
      0.09,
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
    rod(s.of('rust', 0.9, COAT, to), [x, h * 0.8, 0], [x + 0.2, h + 0.25, 0.15 * (k - 1)], 0.018);
  }
};
