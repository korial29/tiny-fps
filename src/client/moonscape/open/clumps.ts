// The gear and the rocks that stand on the open Tranquility's ground as cover, drawn over their boxes
// (gen/open/moon/clumps.ts): a living module, an outcrop, a cargo box, a lying tank in gold foil, a
// drill, a dish, solar panels, a bank of printed blocks, stones, crates; a crater's peak. Each is built
// along x in its own metres, then set down on its footprint. And the teams' screens behind the flags.
import { DRILL, HAB, SOLAR, TANK } from '../../../shared/gen/open/moon/clumps';
import { STACK } from '../../../shared/gen/open/types';
import type { Clump } from '../../../shared/gen/open/types';
import { hash } from '../../../shared/maths/hash';
import { UP } from '../../moonbase/brick';
import { GILT, SHINE, STRIDE, aim, dress, place, smooth } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { cut, flat, panel, quad, taper } from '../../open/kit';
import { grid } from '../../shape/grid';
import { rod } from '../../shape/lathe';
import { tone } from '../../seraph/mesh';
import { rock } from '../rocks';
import {
  AMBER,
  CARGO,
  CELLS,
  COPING,
  DARK,
  FOIL,
  HULL,
  LAMP,
  ORANGE,
  STEEL,
  WHITE,
  WINDOW,
} from './data';

type Build = (o: number[], L: number, D: number, id: number) => void;

const X: Vec3 = [1, 0, 0];
const ALONG = aim(X, [0, 0, 1]);

/** What `make` adds to `o` on the layer `l`, where it is matte. */
const on = (o: number[], l: number, make: () => void) => {
  const from = o.length;
  make();
  for (let i = from; i < o.length; i += STRIDE) {
    if (o[i + 8] === -1) {
      o[i + 8] = l;
    }
  }
};

/** A turned shape: its profile [radius, length] from `at` along `axes`' forward (up when unset). */
const turned = (
  o: number[],
  profile: [number, number][],
  sides: number,
  at: Vec3,
  rgb: number[],
  axes: Vec3[] = UP,
) => place(o, dress(smooth(profile, sides), [1, 1, 1]), at, axes, [0, 0, 0], 1, rgb);

/** A lamp: a small block that glows. */
const lamp = (o: number[], [x, y, z]: Vec3, r: number, rgb: number[]) =>
  cut(o, [x - r, y - r, z - r], [x + r, y + r, z + r], rgb, -2, 0);

const BUILD: Record<string, Build> = {
  // A crater's peak: rock on rock out of the bowl.
  [STACK]: (o, L, D, id) => {
    rock(o, [L / 2, -3.2, D / 2], [L * 0.72, 6.6, D * 0.72], id, 1.05);
    rock(o, [L * 0.42, 1.2, D * 0.56], [L * 0.38, 3.3, D * 0.37], id + 7, 1.25);
    rock(o, [L * 0.68, -0.4, D * 0.34], [L * 0.29, 2.6, D * 0.27], id + 11, 1.15);
  },

  hab: (o, L, D, id) => {
    const { high, spring } = HAB;
    const r = D / 2 - HAB.in + 0.08;
    const n = 14;
    const band = (i: number) => (id % 3 === 0 ? ORANGE : i ? CARGO[2] : ORANGE);
    /** The vault's section at the angle step k: across and up, its normal. */
    const arc = (k: number, s: number): [number, number, number, number] => {
      if (k <= 0 || k >= n) {
        const m = k <= 0 ? -1 : 1;
        return [D / 2 + m * r * s, 0, m, 0];
      }
      const a = Math.PI * (1 - (k - 1) / (n - 2));
      const [c, y] = [Math.cos(a), Math.sin(a)];
      return [D / 2 + c * r * s, spring + y * (high + 0.05 - spring) * s, c, y];
    };
    const tube = (x0: number, x1: number, s: number, rgb: number[]) =>
      grid(o, 1, n, (i, k) => {
        const [z, y, c, u] = arc(k, s);
        return [[i ? x1 : x0, y, z], [0, u, c], rgb];
      });
    tube(0.3, L - 0.3, 1, HULL);
    // Its ribs, two in the module's colour.
    for (let i = 0; i <= 4; i++) {
      const x = 0.3 + ((L - 0.6) * i) / 4;
      tube(x - 0.16, x + 0.16, 1.035, i % 2 ? band(i > 2 ? 1 : 0) : tone(HULL, 0.62));
    }
    for (const [x, m] of [
      [0.24, -1],
      [L - 0.24, 1],
    ]) {
      const end = Array.from({ length: n + 1 }, (_, k): [number, number] => {
        const [z, y] = arc(k, 1);
        return [z - D / 2, y];
      });
      panel(o, [x, 0, D / 2], [0, 0, 1], [m, 0, 0], end, tone(HULL, 0.8), -1);
      // Its airlock: a frame, the hatch, a lamp over it.
      const door = (w: number, y1: number): [number, number][] => [
        [-w, 0.12],
        [-w, y1 - 0.3],
        [-w + 0.3, y1],
        [w - 0.3, y1],
        [w, y1 - 0.3],
        [w, 0.12],
      ];
      panel(
        o,
        [x + m * 0.03, 0, D / 2],
        [0, 0, 1],
        [m, 0, 0],
        door(0.85, 2.3),
        tone(STEEL, 0.8),
        -1,
      );
      panel(o, [x + m * 0.05, 0, D / 2], [0, 0, 1], [m, 0, 0], door(0.62, 2.08), AMBER, -1);
      lamp(o, [x + m * 0.06, 2.55, D / 2], 0.09, LAMP);
    }
    // Windows along both sides, lit from within.
    for (const [z, m] of [
      [D / 2 - r - 0.012, -1],
      [D / 2 + r + 0.012, 1],
    ]) {
      for (let i = 0; i < 4; i++) {
        const x = 0.3 + ((L - 0.6) * (i + 0.5)) / 4;
        const w = 0.62;
        const p = (g: number, y0: number, y1: number): Vec3[] => [
          [x - g, y0, z + m * (0.62 - g) * 0.05],
          [x + g, y0, z + m * (0.62 - g) * 0.05],
          [x + g, y1, z + m * (0.62 - g) * 0.05],
          [x - g, y1, z + m * (0.62 - g) * 0.05],
        ];
        quad(o, p(w, 0.78, 1.5), [0, 0, m], DARK, -1);
        quad(
          o,
          p(w - 0.12, 0.88, 1.4),
          [0, 0, m],
          hash(id, i, 3) < 0.72 ? WINDOW : CELLS,
          hash(id, i, 3) < 0.72 ? -2 : -1,
        );
      }
    }
    // On its back: a duct, a hatch, a mast.
    cut(o, [1.4, high - 0.1, D / 2 - 0.3], [L - 2.4, high + 0.16, D / 2 + 0.3], STEEL, -1, 0.06);
    turned(
      o,
      [
        [0.55, 0],
        [0.55, 0.22],
        [0.4, 0.34],
        [0, 0.34],
      ],
      10,
      [L - 1.5, high - 0.02, D / 2],
      COPING,
    );
    turned(
      o,
      [
        [0.04, 0],
        [0.04, 2.1],
        [0, 2.1],
      ],
      5,
      [0.9, high - 0.05, D / 2],
      STEEL,
    );
    lamp(o, [0.9, high + 2.1, D / 2], 0.08, [1.6, 0.25, 0.12]);
  },

  crag: (o, L, D, id) => {
    rock(o, [L * 0.33, 0.25, D / 2], [2.25, 3.4, D * 0.42], id, 1.15);
    rock(o, [L * 0.76, 0.05, D * 0.55], [1.35, 1.85, 1.5], id + 5, 1.05);
    rock(o, [L * 0.5, 0, D * 0.2], [0.75, 0.7, 0.6], id + 9, 1.2, false);
    rock(o, [L * 0.62, 0, D * 0.88], [0.5, 0.5, 0.45], id + 13, 1.1, false);
  },

  cargo: (o, L, D, id) => {
    const rgb = CARGO[id % 3];
    const [z0, z1] = [0.1, D - 0.1];
    cut(o, [0.06, 0.16, z0 + 0.06], [L - 0.06, 2.82, z1 - 0.06], rgb, -1, 0.06);
    // Corner posts and rails, then ribs on its sides.
    for (const x of [0, L - 0.28]) {
      for (const z of [z0, z1 - 0.28]) {
        cut(o, [x, 0, z], [x + 0.28, 2.9, z + 0.28], tone(rgb, 0.55), -1, 0.04);
      }
    }
    for (const y of [0.05, 2.7]) {
      cut(o, [0.1, y, z0 + 0.01], [L - 0.1, y + 0.18, z0 + 0.2], tone(rgb, 0.6), -1, 0.03);
      cut(o, [0.1, y, z1 - 0.2], [L - 0.1, y + 0.18, z1 - 0.01], tone(rgb, 0.6), -1, 0.03);
    }
    for (let i = 0; i < 12; i++) {
      const x = 0.55 + ((L - 1.1) * i) / 11;
      for (const z of [z0 - 0.0, z1 - 0.06]) {
        taper(
          o,
          [x - 0.14, z, x + 0.14, z + 0.06],
          0.3,
          [x - 0.14, z, x + 0.14, z + 0.06],
          2.66,
          tone(rgb, 0.86),
          -1,
          false,
        );
      }
    }
    // Its doors' bars at one end, a number's white plate, a stripe on its roof.
    for (const z of [0.7, 1.15, D - 1.15, D - 0.7]) {
      cut(o, [L - 0.05, 0.25, z - 0.04], [L + 0.03, 2.65, z + 0.04], STEEL, -1, 0);
    }
    flat(o, [0.9, D / 2 - 0.45, 2.6, D / 2 + 0.45], 2.835, WHITE, -1);
    flat(o, [L - 1.5, z0 + 0.3, L - 1.1, z1 - 0.3], 2.835, AMBER, -1);
  },

  tank: (o, L, D, id) => {
    const { r, y } = TANK;
    const gold = id % 3 !== 0;
    on(o, gold ? GILT : SHINE, () =>
      turned(
        o,
        [
          [0, 0],
          [0.55 * r, 0.1],
          [0.85 * r, 0.4],
          [r, 0.95],
          [r, L - 1.55],
          [0.85 * r, L - 1],
          [0.55 * r, L - 0.7],
          [0, L - 0.6],
        ],
        18,
        [0.3, y, D / 2],
        gold ? FOIL : HULL,
        ALONG,
      ),
    );
    for (const x of [1.25, L / 2, L - 1.25]) {
      turned(
        o,
        [
          [r + 0.04, 0],
          [r + 0.04, 0.22],
        ],
        18,
        [x - 0.11, y, D / 2],
        STEEL,
        ALONG,
      );
    }
    // Its cradle: two saddles on skids, struts between.
    for (const x of [1.6, L - 1.6]) {
      taper(
        o,
        [x - 0.35, 0.65, x + 0.35, D - 0.65],
        0.12,
        [x - 0.2, 0.95, x + 0.2, D - 0.95],
        1.05,
        tone(STEEL, 0.8),
        -1,
      );
    }
    for (const z of [0.75, D - 0.75]) {
      cut(o, [0.4, 0, z - 0.14], [L - 0.4, 0.18, z + 0.14], STEEL, -1, 0.04);
    }
    // The valve box, a pipe up to the hatch.
    cut(o, [L / 2 - 0.45, 0, D - 0.95], [L / 2 + 0.45, 1.1, D - 0.3], ORANGE, -1, 0.06);
    turned(
      o,
      [
        [0.3, 0],
        [0.3, 0.2],
        [0, 0.24],
      ],
      10,
      [L / 2 + 0.7, y + r - 0.05, D / 2],
      STEEL,
    );
    lamp(o, [L / 2, 1.18, D - 0.62], 0.07, [0.4, 1.5, 0.5]);
  },

  drill: (o, L, D, id) => {
    const { deck, half, at, high } = DRILL;
    // The deck on its four feet, a hazard edge.
    cut(o, [0, 0.55, 0.2], [L, deck, D - 0.2], HULL, -1, 0.07);
    cut(o, [-0.03, 0.72, 0.17], [L + 0.03, 0.9, D - 0.17], AMBER, -1, 0);
    for (const x of [0.5, L - 0.5]) {
      for (const z of [0.65, D - 0.65]) {
        taper(
          o,
          [x - 0.42, z - 0.42, x + 0.42, z + 0.42],
          0,
          [x - 0.2, z - 0.2, x + 0.2, z + 0.2],
          0.6,
          STEEL,
          -1,
        );
      }
    }
    cut(o, [0.3, 0.05, D / 2 - 0.6], [L - 0.3, 0.6, D / 2 + 0.6], DARK, -1, 0);
    // The derrick: four legs leaning in, rings and braces, the drill's string in the middle.
    const [cx, cz] = [L * at, D / 2];
    const wide = (y: number) => half - 0.55 * ((y - deck) / (high - deck));
    const leg = (i: number, y: number): Vec3 => {
      const [a, b] = [i % 2 ? 1 : -1, i > 1 ? 1 : -1];
      return [cx + a * wide(y), y, cz + b * wide(y)];
    };
    const bar = (a: Vec3, b: Vec3, w: number, rgb: number[]) =>
      rod(o, 0, a, b, [0.7, 0.1, 0.7], w, rgb);
    for (let i = 0; i < 4; i++) {
      bar(leg(i, deck), leg(i, high), 0.09, ORANGE);
    }
    const rungs = 3;
    for (let k = 0; k <= rungs; k++) {
      const y = deck + ((high - deck) * k) / rungs;
      for (const [a, b] of [
        [0, 1],
        [1, 3],
        [3, 2],
        [2, 0],
      ]) {
        bar(leg(a, y), leg(b, y), 0.05, STEEL);
        if (k < rungs) {
          bar(leg(k % 2 ? a : b, y), leg(k % 2 ? b : a, y + (high - deck) / rungs), 0.045, STEEL);
        }
      }
    }
    turned(
      o,
      [
        [0.17, 0],
        [0.17, 5.4],
        [0, 5.4],
      ],
      8,
      [cx, 0.2, cz],
      tone(HULL, 0.7),
    );
    cut(o, [cx - 0.5, 4.1, cz - 0.5], [cx + 0.5, 5, cz + 0.5], HULL, -1, 0.1);
    cut(
      o,
      [cx - 0.55, high - 0.1, cz - 0.55],
      [cx + 0.55, high + 0.12, cz + 0.55],
      COPING,
      -1,
      0.05,
    );
    lamp(o, [cx, high + 0.3, cz], 0.13, [1.7, 0.25, 0.1]);
    // The motor's housing, its console.
    cut(o, [L - 1.7, deck, 0.7], [L - 0.3, 2.3, D - 0.7], CARGO[(id + 2) % 3], -1, 0.12);
    for (let i = 0; i < 4; i++) {
      const z = 1 + ((D - 2) * (i + 0.5)) / 4;
      cut(o, [L - 0.32, 1.35, z - 0.25], [L - 0.27, 2.05, z + 0.25], DARK, -1, 0);
    }
    lamp(
      o,
      [L - 1, 2.36, D / 2],
      0.09,
      AMBER.map(v => v * 1.7),
    );
  },

  dish: (o, L, D, id) => {
    const [cx, cz] = [L / 2, D / 2];
    taper(o, [0.9, 0.9, L - 0.9, D - 0.9], 0, [1.05, 1.05, L - 1.05, D - 1.05], 0.45, STEEL, -1);
    taper(o, [1.1, 1.1, L - 1.1, D - 1.1], 0.45, [1.5, 1.5, L - 1.5, D - 1.5], 1.9, HULL, -1);
    cut(o, [1.05, 0.9, cz - 0.4], [1.2, 1.5, cz + 0.4], LAMP, -2, 0);
    turned(
      o,
      [
        [0.42, 0],
        [0.34, 0.9],
        [0, 1],
      ],
      10,
      [cx, 1.8, cz],
      STEEL,
    );
    // The bowl, up toward the Earth: a lens, its rim, the feed on its three legs.
    const a = (id % 8) * 0.8;
    const to: Vec3 = [Math.cos(a) * 0.5, Math.sqrt(0.75), Math.sin(a) * 0.5];
    const axes = aim(to, [0, 1, 0.01]);
    const c: Vec3 = [cx - to[0] * 0.2, 2.75, cz - to[2] * 0.2];
    const bowl: [number, number][] = [
      [0, 0],
      [0.9, 0.12],
      [1.6, 0.42],
      [2, 0.78],
    ];
    turned(o, bowl, 20, c, WHITE, axes);
    turned(
      o,
      [...bowl].map(([r, y]): [number, number] => [r * 0.97, y + 0.05]).reverse(),
      20,
      c,
      tone(HULL, 0.62),
      axes,
    );
    const feed = c.map((v, i) => v + to[i] * 1.75) as Vec3;
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * 2 * Math.PI;
      const foot = c.map(
        (v, k) => v + to[k] * 0.62 + 1.7 * (Math.cos(t) * axes[0][k] + Math.sin(t) * axes[1][k]),
      ) as Vec3;
      rod(o, 0, foot, feed, [0.3, 0.9, 0.2], 0.035, STEEL);
    }
    lamp(o, feed, 0.13, [1.6, 0.3, 0.12]);
  },

  solar: (o, L, D) => {
    const [lo, hi] = SOLAR;
    const n = 3;
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [0.15 + ((L - 0.3) * i) / n + 0.07, 0.15 + ((L - 0.3) * (i + 1)) / n - 0.07];
      const [z0, z1] = [0.3, D - 0.3];
      const run = z1 - z0;
      const m = Math.hypot(run, hi - lo);
      const nrm: Vec3 = [0, run / m, -(hi - lo) / m];
      const y = (z: number) => lo + ((hi - lo) * (z - z0)) / run;
      const at = (x: number, z: number, d = 0): Vec3 => [x, y(z) + d, z];
      const face = (a: number, b: number, c: number, e: number, d: number, rgb: number[], l = -1) =>
        quad(o, [at(a, c, d), at(b, c, d), at(b, e, d), at(a, e, d)], nrm, rgb, l);
      // The frame, its back, then the cells, six to a panel.
      face(x0, x1, z0, z1, 0, COPING);
      quad(
        o,
        [at(x0, z0, -0.09), at(x1, z0, -0.09), at(x1, z1, -0.09), at(x0, z1, -0.09)],
        nrm.map(v => -v) as Vec3,
        tone(STEEL, 0.7),
        -1,
      );
      for (const [a, b, z, dir] of [
        [x0, x1, z0, -1],
        [x0, x1, z1, 1],
      ]) {
        quad(
          o,
          [at(a, z, 0), at(b, z, 0), at(b, z, -0.09), at(a, z, -0.09)],
          [0, 0, dir],
          COPING,
          -1,
        );
      }
      for (const [x, dir] of [
        [x0, -1],
        [x1, 1],
      ]) {
        quad(
          o,
          [at(x, z0, 0), at(x, z1, 0), at(x, z1, -0.09), at(x, z0, -0.09)],
          [dir, 0, 0],
          COPING,
          -1,
        );
      }
      for (let u = 0; u < 3; u++) {
        for (let v = 0; v < 2; v++) {
          const w = (x1 - x0 - 0.12) / 3;
          const h = (run - 0.12) / 2;
          const [a, c] = [x0 + 0.06 + u * w, z0 + 0.06 + v * h];
          face(
            a + 0.04,
            a + w - 0.04,
            c + 0.04,
            c + h - 0.04,
            0.012,
            tone(CELLS, 0.85 + 0.3 * hash(u + 3 * i, v, 5)),
            SHINE,
          );
        }
      }
      // Its legs, a brace.
      const mid = (x0 + x1) / 2;
      for (const [z, w] of [
        [z0 + 0.25, 0.09],
        [z1 - 0.25, 0.09],
      ]) {
        cut(o, [mid - w, 0, z - w], [mid + w, y(z) - 0.08, z + w], STEEL, -1, 0);
      }
      cut(
        o,
        [mid - 0.55, 0, D / 2 - 0.55],
        [mid + 0.55, 0.4, D / 2 + 0.55],
        tone(HULL, 0.75),
        -1,
        0.06,
      );
    }
  },

  bank: (o, L, D, id) => {
    // Blocks printed out of the regolith, two courses and a coping.
    const rgb = [0.44, 0.43, 0.42];
    for (const [y0, y1, n, shift] of [
      [0, 0.55, 5, 0],
      [0.55, 1.05, 5, 0.5],
    ]) {
      const w = (L - 0.2) / n;
      for (let i = 0; i < n + (shift ? 1 : 0); i++) {
        const x0 = Math.max(0.1, 0.1 + (i - shift) * w);
        const x1 = Math.min(L - 0.1, 0.1 + (i + 1 - shift) * w);
        const z = 0.3 + (y0 ? 0.1 : 0) + 0.05 * hash(id + i, y0, 4);
        cut(
          o,
          [x0 + 0.02, y0, z],
          [x1 - 0.02, y1, D - z],
          tone(rgb, 0.85 + 0.3 * hash(id + i, y0, 5)),
          -1,
          0.07,
        );
      }
    }
    cut(o, [0.15, 1.05, 0.5], [L - 0.15, 1.22, D - 0.5], tone(rgb, 1.35), -1, 0.05);
    for (const x of [0.6, L - 0.6]) {
      lamp(
        o,
        [x, 1.26, D / 2],
        0.06,
        AMBER.map(v => v * 1.6),
      );
    }
  },

  stones: (o, L, D, id) => {
    rock(o, [1.5, 0.05, D / 2], [1.35, 1.35, 1.15], id, 1.12);
    rock(o, [L - 1.15, 0, D * 0.55], [1, 0.98, 0.95], id + 3, 1.02);
    rock(o, [2.85, -0.02, D * 0.24], [0.45, 0.42, 0.4], id + 6, 1.2, false);
  },

  crates: (o, L, D, id) => {
    const box = (lo: Vec3, hi: Vec3, rgb: number[]) => {
      cut(o, lo, hi, rgb, -1, 0.08);
      // Straps over it, a dark band round its lid.
      for (const t of [0.25, 0.75]) {
        const x = lo[0] + (hi[0] - lo[0]) * t;
        cut(
          o,
          [x - 0.06, lo[1], lo[2] - 0.02],
          [x + 0.06, hi[1] + 0.02, hi[2] + 0.02],
          STEEL,
          -1,
          0.02,
        );
      }
      const y = hi[1] - 0.32;
      cut(
        o,
        [lo[0] - 0.012, y, lo[2] - 0.012],
        [hi[0] + 0.012, y + 0.06, hi[2] + 0.012],
        tone(rgb, 0.45),
        -1,
        0,
      );
    };
    box([0.1, 0, 0.1], [2, 1.3, 2], HULL);
    box([2.15, 0, 0.6], [L - 0.1, 1, D - 0.1], CARGO[id % 3]);
    box([0.5, 0, 2.15], [1.5, 0.6, D - 0.1], ORANGE);
  },
};

/** The clump `c` into `o`, its floor at `y`: built along x, turned onto its footprint. */
export const clump = (o: number[], { k, q }: Clump, y: number) => {
  const [w, d] = [q[2] - q[0], q[3] - q[1]];
  const from = o.length;
  BUILD[k](o, Math.max(w, d), Math.min(w, d), Math.round(q[0] * 3 + q[1] * 7));
  for (let i = from; i < o.length; i += STRIDE) {
    if (w < d) {
      [o[i], o[i + 2]] = [o[i + 2], o[i]];
      [o[i + 3], o[i + 5]] = [o[i + 5], o[i + 3]];
    }
    o[i] += q[0];
    o[i + 1] += y;
    o[i + 2] += q[1];
  }
};

/**
 * The team's screen over the box from `lo` to `hi` behind its flag, facing `way` along z: panels of
 * its colour `rgb` between white posts, a chevron on each, a light along its top.
 */
export const screen = (o: number[], lo: Vec3, hi: Vec3, way: number, rgb: Vec3) => {
  cut(o, lo, [hi[0], hi[1] - 0.12, hi[2]], tone(HULL, 0.55), -1, 0.06);
  const n = 6;
  const z = way > 0 ? hi[2] : lo[2];
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => lo[0] + ((hi[0] - lo[0]) * k) / n);
    const p = (x0: number, x1: number, y0: number, y1: number, d: number): Vec3[] =>
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ].map(([x, y]): Vec3 => [x, lo[1] + y, z + way * d]);
    quad(o, p(a + 0.22, b - 0.22, 0.35, 2.85, 0.02), [0, 0, way], rgb, -1);
    const m = (a + b) / 2;
    for (const s of [-1, 1]) {
      const arm: Vec3[] = [
        [m, lo[1] + 2.35, z + way * 0.035],
        [m + s * 1.1, lo[1] + 1.35, z + way * 0.035],
        [m + s * 1.1, lo[1] + 0.95, z + way * 0.035],
        [m, lo[1] + 1.95, z + way * 0.035],
      ];
      quad(o, arm, [0, 0, way], WHITE, -1);
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = lo[0] + ((hi[0] - lo[0]) * i) / n;
    const m = (lo[2] + hi[2]) / 2;
    const q = (r: number) => [x - r, m - r, x + r, m + r];
    taper(o, q(0.4), lo[1], q(0.3), hi[1] + 0.35, COPING, -1);
    cut(
      o,
      [x - 0.2, hi[1] + 0.35, m - 0.2],
      [x + 0.2, hi[1] + 0.6, m + 0.2],
      rgb.map(v => 0.25 + 1.5 * v),
      -2,
      0,
    );
  }
  cut(o, [lo[0], hi[1] - 0.12, lo[2]], [hi[0], hi[1] + 0.04, hi[2]], COPING, -1, 0.05);
};
