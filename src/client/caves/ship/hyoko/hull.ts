// The Hyoko ship's hull: lacquer, drawn out from a square stern to a needle of a nose, a red beam with gilt lines round
// its waist, lit lattice windows between red posts under the roof, the pilot's glass under the hood.
import type { Vec3 } from '../../../mesh';
import { HYOKO as H } from '../data';
import { beam, block, lathed, paired, panel, pipe, through } from '../kit';
import { HULL, NOSE_Z } from './data';

const row = through(HULL);
const AFT = HULL[0][0];
const span = (a: number, b: number, t: number) => a + (b - a) * t;

/** Below the waist: from the bottom's edge (0) to the waist (1), full and round. */
export const belly = (z: number, t: number, out = 0): Vec3 => {
  const [, b, w, y0, ym] = row(z);
  const a = (t * Math.PI) / 2;
  return [b + (w - b) * Math.sin(a) + out, y0 + (ym - y0) * (1 - Math.cos(a)), z];
};
/** Above it: from the waist (0) to the top (1), leaning in a little hollow. */
export const wall = (z: number, t: number, out = 0): Vec3 => {
  const [, , w, , ym, y1, top] = row(z);
  return [w + (top - w) * Math.max(0, t) ** 0.75 + out, ym + (y1 - ym) * t, z];
};
export const sternLine = (): [number, number][] => {
  const right = [
    ...Array.from({ length: 7 }, (_, i) => belly(AFT, i / 6)),
    ...[0.35, 0.7, 1].map(t => wall(AFT, t)),
  ].map(([x, y]): [number, number] => [x, y]);
  return [...right, ...right.map(([x, y]): [number, number] => [-x, y]).reverse()];
};

/** The windows: from z to z along the wall. */
const WINDOWS = [3.35, 1.95, 0.55, -0.85];

export const hull = (out: number[]) => {
  paired(out, o => {
    const look = { from: [0, 2, -1] as Vec3, t: [0, 0] as const, edge: false as const };
    panel(o, 20, 5, (u, v) => belly(span(AFT, NOSE_Z, u), v), H.lacquer, look);
    panel(o, 24, 3, (u, v) => wall(span(AFT, NOSE_Z, u), v), H.ebony, look);
    // Its bottom and, before the roof, its back.
    panel(
      o,
      14,
      1,
      (u, v) => {
        const z = span(AFT, NOSE_Z, u);
        const [, b, , y] = row(z);
        return [b * v, y, z];
      },
      H.dark,
      look,
    );
    panel(
      o,
      12,
      3,
      (u, v) => {
        const z = span(-2, NOSE_Z, u);
        const [x, y] = wall(z, 1);
        return [x * v, y + 0.05 * x * (1 - v * v), z];
      },
      H.ebony,
      look,
    );
    // The waist's beam between two gilt lines, out to the nose.
    const waist = (dy: number, off: number) =>
      Array.from({ length: 17 }, (_, i): Vec3 => {
        const [x, y, z] = wall(span(AFT + 0.06, NOSE_Z + 0.1, i / 16), 0, off);
        return [x, y + dy * Math.min(1, x / 0.7), z];
      });
    const slim = (t: number) => 1 - (0.8 * Math.max(0, t - 0.45)) / 0.55;
    beam(o, waist(0, 0.02), [0.17, 0.09], H.red, { up: [1, 0, 0], k: slim, laid: true });
    for (const s of [-0.12, 0.12]) {
      beam(o, waist(s, 0.025), [0.045, 0.06], H.gold, { up: [1, 0, 0], k: slim, laid: true });
    }
    // The keel's edge in gold.
    pipe(
      o,
      Array.from({ length: 17 }, (_, i) => belly(span(AFT, NOSE_Z, i / 16), 0.06, 0.01)),
      0.03,
      4,
      H.gold,
    );
    // Posts, and between them a lit paper window behind its lattice.
    for (const z of [AFT - 0.1, 4.2, 2.8, 1.4, 0, -1.4]) {
      beam(
        o,
        [0.03, 0.35, 0.7, 1].map(t => wall(z, t, 0.03)),
        [0.16, 0.13],
        H.red,
        { up: [1, 0, 0], laid: true, open: true },
      );
      const [x, y] = wall(z, 0.94, 0.07);
      block(o, [x, y, z], [0.1, 0.07, 0.14], H.gold, 0.03);
    }
    for (const m of WINDOWS) {
      const at = (u: number, v: number, off = 0) =>
        wall(m + 0.56 * (1 - 2 * u), 0.3 + 0.5 * v, off);
      panel(o, 1, 3, (u, v) => at(u, v), H.paper, {
        from: [0, 2.4, m],
        t: [0, 0.015],
        edge: false,
      });
      for (let i = 0; i <= 6; i++) {
        beam(
          o,
          [0, 1].map(v => at(i / 6, v, 0.035)),
          i % 6 ? [0.028, 0.03] : [0.07, 0.06],
          H.timber,
          { up: [1, 0, 0], laid: true, open: true },
        );
      }
      for (let j = 0; j <= 4; j++) {
        beam(
          o,
          [at(0, j / 4, 0.035), at(1, j / 4, 0.035)],
          j % 4 ? [0.028, 0.03] : [0.07, 0.06],
          H.timber,
          { up: [1, 0, 0], laid: true, open: true },
        );
      }
    }
    // The pilot's glass under the hood, in gilt bars.
    const pane = (u: number, v: number) => wall(span(-2.95, -4.75, u), 0.34 + 0.52 * v);
    panel(o, 8, 3, pane, H.glass, { from: [0, 2, -3.8], t: [0, 0.02], edge: H.gold });
    for (const v of [0, 1]) {
      pipe(
        o,
        Array.from({ length: 9 }, (_, i) => pane(i / 8, v)),
        0.032,
        4,
        H.gold,
      );
    }
    for (const u of [0, 0.34, 0.67, 1]) {
      pipe(
        o,
        [0, 0.5, 1].map(v => pane(u, v)),
        0.028,
        4,
        H.gold,
      );
    }
    // Whiskers of the nose, swept back like a crane's.
    beam(
      o,
      [
        [0.1, 1.98, -6.05],
        [0.46, 2.08, -5.72],
        [0.86, 2.34, -5.2],
        [1.06, 2.66, -4.72],
      ],
      [0.2, 0.035],
      H.red,
      { k: t => 1 - 0.75 * t },
    );
    beam(
      o,
      [
        [0.1, 2.0, -6.1],
        [0.47, 2.1, -5.8],
        [0.88, 2.36, -5.27],
        [1.08, 2.7, -4.74],
      ],
      [0.04, 0.05],
      H.gold,
    );
  });
  // The needle's gilt tip.
  lathed(
    out,
    [
      [0.11, -0.5],
      [0.12, -0.42],
      [0.09, -0.36],
      [0.075, 0],
      [0.01, 0.34],
    ],
    10,
    [0, 1.885, NOSE_Z + 0.12],
    [0, 0, -1],
    H.gold,
  );
};
