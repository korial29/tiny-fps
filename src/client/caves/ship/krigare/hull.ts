// The Krigare ship's hull: planks lapped from the keel to the gunwale, iron bands riveted over them, an iron deck in
// plates, the helm its pilot looks out of.
import type { Vec3 } from '../../../mesh';
import { pow } from '../../../shape/vec';
import { KRIGARE as K } from '../data';
import { beam, block, lathed, paired, panel, pipe, stud, through, toned, worn } from '../kit';
import type { Coat } from '../kit';
import { BANDS, HULL, RIVET, SHIELDS, STEM_Z, STRAKES } from './data';

const row = through(HULL);
const Q = Math.PI / 2;

/** The right side at `z`, `t` from the keel's edge (0) to the gunwale (1), `out` off it. */
export const side = (z: number, t: number, out = 0): Vec3 => {
  const [, b, w, k, g] = row(z);
  return [
    b + (w - b) * Math.sin(t * Q) + out,
    k + (g - k) * (1 - Math.max(0, Math.cos(t * Q)) ** 1.15),
    z,
  ];
};
/** The deck at `z`, `a` from the gunwale (0) to its crown (1), `out` over it. */
export const deck = (z: number, a: number, out = 0): Vec3 => {
  const [, , w, , g, r] = row(z);
  return [
    (w * 0.94 + out) * pow(Math.max(0, Math.cos(a * Q)), 0.72),
    g + (r - g + out) * pow(Math.sin(a * Q), 0.78),
    z,
  ];
};
/** The stern's outline, right side up then left side down. */
export const sternLine = (): [number, number][] => {
  const right = [
    ...Array.from({ length: 6 }, (_, i) => side(HULL[0][0], i / 5)),
    ...Array.from({ length: 8 }, (_, i) => deck(HULL[0][0], (i + 1) / 8)),
  ].map(([x, y]): [number, number] => [x, y]);
  const left = right.slice(0, -1).map(([x, y]): [number, number] => [-x, y]);
  return [...right, ...left.reverse()];
};

const span = (a: number, b: number, t: number) => a + (b - a) * t;
const AFT = HULL[0][0];

const planks = (o: number[]) => {
  const cells = 18;
  const each = (AFT - STEM_Z) / cells;
  for (let s = 0; s < STRAKES.n; s++) {
    // Each strake's planks butt at their own places.
    const plank = (i: number) => Math.floor((i * each + s * 0.77) / STRAKES.long);
    panel(
      o,
      cells,
      2,
      (u, v) => {
        const z = span(AFT, STEM_Z, u);
        const thin = Math.min(1, (z - STEM_Z) / 1.2 + 0.25);
        const p = side(z, (s + v * 1.06) / STRAKES.n, STRAKES.lap * (1 - v) * thin);
        return [p[0], p[1] - 0.012 * (1 - v), z];
      },
      // Two streaks of grain to a plank.
      (i, j) => worn(worn(K.timber, plank(i) * 7 + s, 3, 0.16), plank(i) + 31 * s, j, 0.1),
      { from: [0, 2.4, 0], t: [-0.03, 0.03], edge: K.oak, rims: [true, false, false, false] },
    );
  }
  // The keel's planks under it.
  panel(
    o,
    16,
    1,
    (u, v) => {
      const z = span(AFT, STEM_Z, u);
      const [, b, , k] = row(z);
      return [b * v, k + 0.005, z];
    },
    i => worn(K.oak, i >> 2, 5),
    { from: [0, 3, 0], t: [0, 0.01], edge: false },
  );
};

const plates = (o: number[]) => {
  // What shows between the plates.
  panel(o, 10, 3, (u, v) => deck(span(AFT, STEM_Z, u), v), K.soot, {
    from: [0, 1.6, -0.5],
    t: [0, 0],
    edge: false,
  });
  const ends = [AFT, ...BANDS.slice(1), STEM_Z + 0.12];
  for (let k = 0; k + 1 < ends.length; k++) {
    for (const [r, [v0, v1]] of [
      [0.03, 0.47],
      [0.49, 0.985],
    ].entries()) {
      panel(
        o,
        2,
        4,
        (u, v) => deck(span(ends[k] - 0.03, ends[k + 1] + 0.03, u), span(v0, v1, v)),
        worn(K.iron, k, r, 0.14),
        {
          from: [0, 1.6, (ends[k] + ends[k + 1]) / 2],
          t: [0, 0.035 + 0.012 * r],
          edge: toned(K.steel, 0.9),
          rims: [true, false, true, true],
        },
      );
      // Rivets along the plate's lower edge.
      const n = Math.round((ends[k] - ends[k + 1]) / 0.5);
      for (let i = 0; i < n; i++) {
        const z = span(ends[k], ends[k + 1], (i + 0.5) / n);
        rivetOn(o, a => deck(z, a, 0.035), v0 + 0.045);
      }
    }
  }
};

/** A rivet on the section `f` at `a`, square to it. */
const rivetOn = (o: number[], f: (a: number) => Vec3, a: number, r: number = RIVET) => {
  const [p, q] = [f(a - 0.01), f(a + 0.01)];
  const [x, y] = [q[1] - p[1], p[0] - q[0]];
  const l = Math.hypot(x, y) || 1;
  stud(o, f(a), [x / l, y / l, 0], r, K.steel);
};

const bands = (o: number[]) => {
  for (const [k, z] of BANDS.entries()) {
    const w = k ? 0.11 : 0.17;
    const on = (f: (t: number) => Vec3, n: number, out: number) => {
      panel(
        o,
        1,
        n,
        (u, v) => {
          const p = f(v);
          return [p[0], p[1], z + (u * 2 - 1) * w];
        },
        K.iron,
        { from: [0, 2.2, z], t: [-0.03, out], edge: K.steel, rims: [false, false, true, true] },
      );
      // Rivets, one side then the other.
      for (let i = 0; i < n; i++) {
        rivetOn(
          o,
          t => {
            const p = f(t);
            return [p[0], p[1], z + (i % 2 ? 1 : -1) * w * 0.5];
          },
          (i + 0.5) / n,
        );
      }
    };
    on(t => side(z, t, STRAKES.lap), 5, 0.05);
    on(t => deck(z, t, 0.02), 6, 0.07);
  }
  // The gunwale: a heavy oak rail, iron shod, from the stern into the stem.
  const rail = Array.from({ length: 13 }, (_, i): Vec3 => {
    const p = side(span(AFT + 0.12, STEM_Z, i / 12), 1, 0.05);
    return [p[0], p[1] + 0.03, p[2]];
  });
  beam(o, rail, [0.13, 0.26], K.oak);
  beam(
    o,
    rail.map(([x, y, z]): Vec3 => [x + 0.01, y + 0.14, z]),
    [0.24, 0.05],
    K.steel,
    { laid: true },
  );
};

/** A round shield facing out to the right: planks, an iron rim, a boss. */
const shield = (o: number[], c: Vec3, r: number, coats: readonly Coat[]) => {
  const n = 12;
  const axis: Vec3 = [Math.cos(0.2), Math.sin(0.2), 0];
  const up: Vec3 = [-axis[1], axis[0], 0];
  const on = (a: number, q: number, out: number): Vec3 => [
    c[0] + axis[0] * out + up[0] * Math.sin(a) * q,
    c[1] + axis[1] * out + up[1] * Math.sin(a) * q,
    c[2] + Math.cos(a) * q,
  ];
  panel(
    o,
    n,
    2,
    (u, v) => on(u * 2 * Math.PI, r * (1 - 0.86 * v), 0.075 * Math.sin(v * Q)),
    // Quartered, its paint worn.
    i => worn(coats[Math.floor((i * 4) / n) % 2], i, 9, 0.1),
    { from: [c[0] - 3, c[1], c[2]], t: [0, 0.02], edge: false },
  );
  pipe(
    o,
    Array.from({ length: n + 1 }, (_, i) => on((i / n) * 2 * Math.PI, r, 0.005)),
    0.034,
    4,
    K.steel,
  );
  lathed(
    o,
    [
      [0.15, 0],
      [0.14, 0.03],
      [0.1, 0.1],
      [0, 0.14],
    ],
    7,
    on(0, 0, 0.07),
    axis,
    K.steel,
  );
  for (let i = 0; i < 4; i++) {
    stud(o, on((i / 4) * 2 * Math.PI, r * 0.84, 0.035), axis, 0.024, K.steel);
  }
};

/** The pilot's helm on the fore deck: an iron dome, a crest, a brow over two lit eyes and the guard between them. */
const helm = (out: number[]) => {
  const c: Vec3 = [0, 3.2, -2.55];
  const [rx, ry, rz] = [0.98, 1.12, 1.32];
  /** Round it from its nose (0) to the right (positive), up it from the deck (0) to its crown (1). */
  const at = (a: number, v: number, k = 1): Vec3 => [
    c[0] + rx * k * Math.sin(a) * Math.cos(v * Q),
    c[1] + ry * k * Math.sin(v * Q),
    c[2] - rz * k * Math.cos(a) * Math.cos(v * Q),
  ];
  const look = { from: c, t: [0, 0.03] as const, edge: K.steel };
  paired(out, o => {
    for (let k = 0; k < 3; k++) {
      const [a0, a1] = [k, k + 1].map(i => (i * Math.PI) / 3);
      panel(
        o,
        4,
        4,
        (u, v) => at(span(a0 + 0.02, a1 - 0.02, u), 0.36 + v * 0.6),
        worn(K.iron, k, 40),
        look,
      );
      beam(
        o,
        Array.from({ length: 6 }, (_, i) => at(a1, 0.02 + (i / 5) * 0.93, 1.03)),
        [0.13, 0.07],
        K.steel,
        {
          laid: true,
          open: true,
          up: [Math.sin(a1), 0.4, -Math.cos(a1)],
        },
      );
    }
    // Under the brow: the sides whole, the eye before them.
    panel(o, 6, 2, (u, v) => at(span(1.1, Math.PI, u), v * 0.34), worn(K.iron, 7, 41), look);
    panel(o, 3, 1, (u, v) => at(span(0, 1.1, u), v * 0.34, 0.9), K.soot, { ...look, edge: false });
    panel(
      o,
      3,
      1,
      (u, v) => at(span(0.18, 0.92, u), 0.1 + v * 0.13, 0.94),
      { rgb: [1.1, 0.5, 0.16], l: -2 },
      look,
    );
    // The spectacle round the eye.
    const ring = Array.from({ length: 13 }, (_, i) => {
      const t = (i / 12) * 2 * Math.PI;
      return at(0.55 + 0.47 * Math.cos(t), 0.165 + 0.14 * Math.sin(t), 1.02);
    });
    pipe(o, ring, 0.055, 4, K.steel);
  });
  const brow = Array.from({ length: 17 }, (_, i) => at(((i - 8) / 8) * Math.PI * 0.98, 0.35, 1.03));
  beam(out, brow, [0.2, 0.09], K.steel, { laid: true, up: [0, 0.2, -1] });
  beam(out, [at(0, 0.4, 1.1), at(0, 0.2, 1.1), at(0, 0, 1.06)], [0.18, 0.12], K.steel, {
    up: [0, 0, -1],
  });
  // The crest from the brow over the crown.
  const comb = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10;
    return t < 0.55
      ? at(0, 0.36 + (t / 0.55) * 0.63, 1.04)
      : at(Math.PI, 1 - ((t - 0.55) / 0.45) * 0.8, 1.04);
  });
  beam(out, comb, [0.12, 0.2], K.iron, { up: [0, 1, 0] });
};

export const hull = (out: number[]) => {
  paired(out, o => {
    planks(o);
    plates(o);
    bands(o);
    SHIELDS.z.forEach((z, k) => {
      const [x, y] = side(z, 1, 0.17);
      shield(o, [x, y - 0.1, z], SHIELDS.r, k % 2 ? [K.red, K.soot] : [K.hide, K.red]);
    });
    // A lamp on the stern's quarter.
    block(o, [1.62, 3.02, 4.62], [0.07, 0.1, 0.07], K.steel, 0.02);
    block(o, [1.62, 3.02, 4.7], [0.045, 0.07, 0.03], K.ember, 0.01);
  });
  // The ridge along the deck.
  beam(
    out,
    Array.from({ length: 5 }, (_, i) => deck(span(AFT + 0.05, -1.4, i / 4), 1, 0.07)),
    [0.34, 0.16],
    K.steel,
  );
  helm(out);
};
