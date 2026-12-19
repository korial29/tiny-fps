// The barge's hull (docs/ASSAULT.md "The barges"): one closed section swept from the transom to the
// bow, the flared sides, the hard chine and the vee bottom outside, the bulwarks' inner faces and
// the ribbed well deck inside, the raised stern deck behind a bevelled step; its open ends filled.
// On it the gunwale caps, the rub strakes, the stiffeners, the tyre fenders, the number plates and
// the bow's hinge knuckles and sheaves. In the model's frame (data.ts).
import { aim, basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { lathe, ring, rod } from '../../shape/lathe';
import { ease } from '../../shape/ease';
import { skin, tube } from '../../shape/sweep';
import type { Paint } from '../../shape/sweep';
import {
  BOOT,
  DECK_RIBS,
  FENDERS,
  FRAMES,
  GRAB,
  GUNWALE,
  HULL,
  NUMBERS,
  PAINT,
  PLATE,
  RAMP,
  STIFF,
  STRAKE,
} from './data';
import { flat, slab, zipper } from './kit';

/** The well deck's height at `z`: 0, then the stern deck's, up a bevelled step. */
export const deckAt = (z: number) => HULL.raised * ease((z - HULL.well) / HULL.step);

/** How far the sides rise at `z` toward the bow: the sheer. */
export const sheerAt = (z: number) => HULL.sheer * (1 - ease((z - HULL.bow) / HULL.sheerLen));

/** The rail's height at `z`. */
export const railAt = (z: number) => GUNWALE.y + sheerAt(z);

/** How far the bottom rises at `z`: the forefoot. */
const liftAt = (z: number) => HULL.lift * (1 - ease((z - HULL.bow) / HULL.rise));

/** The side's x at height `y` on the half-section, between its points. */
export const sideX = (y: number) => {
  const s = HULL.side;
  for (let i = 1; i < s.length; i++) {
    if (y >= s[i][1]) {
      const [[x0, y0], [x1, y1]] = [s[i - 1], s[i]];
      return x1 + ((x0 - x1) * (y - y1)) / (y0 - y1 || 1);
    }
  }
  return s[s.length - 1][0];
};

/** The half-section with the boot top's edges in it, each twice a hair apart: its colour changes sharply. */
const HALF: [number, number][] = (() => {
  const cuts = [BOOT[0] + 0.004, BOOT[0] - 0.004, BOOT[1] + 0.004, BOOT[1] - 0.004];
  const all = [...HULL.side, ...cuts.map((y): [number, number] => [sideX(y), y])];
  return all.sort((p, q) => q[1] - p[1]);
})();

/** The outer half-section at `z`, top to keel, the bottom lifted at the bow. */
const outerAt = (z: number): [number, number][] => {
  const [lift, sheer] = [liftAt(z), sheerAt(z)];
  return HALF.map(([x, y]) => [
    x,
    y < 0 ? y + (lift * -y) / 0.8 : y + (sheer * y) / HULL.side[0][1],
  ]);
};

/** The hull's paint: the olive sides, the boot top at the waterline, the red-brown bottom, the deck. */
const hullPaint: Paint = (p, n) => {
  const deck = n[1] > 0.7 && Math.abs(p[1] - deckAt(p[2])) < 0.02 && Math.abs(p[0]) < HULL.inner[1];
  const outside = Math.abs(p[0]) > HULL.inner[0] + 0.02 || p[1] < -0.01;
  const rgb = deck
    ? PAINT.deck
    : outside && p[1] < BOOT[1]
      ? PAINT.bottom
      : outside && p[1] < BOOT[0]
        ? PAINT.boot
        : PAINT.hull;
  return [rgb[0], rgb[1], -1, rgb[2]];
};

/** The inner chain at `z`, from the port rail's inner edge down, across the deck and up to starboard's. */
const innerAt = (z: number): Vec3[] => {
  const d = deckAt(z);
  const [top, foot] = HULL.inner;
  const f = HULL.fillet;
  return [
    [-top, railAt(z) - 0.02, z],
    [-foot, d + f, z],
    [-foot + f, d, z],
    [foot - f, d, z],
    [foot, d + f, z],
    [top, railAt(z) - 0.02, z],
  ];
};

/** The outer chain at `z`, from the port rail down to the keel and up to starboard's. */
const outerChain = (z: number): Vec3[] => {
  const h = outerAt(z);
  return [
    ...h.map(([x, y]): Vec3 => [-x, y, z]),
    ...h
      .slice(0, -1)
      .reverse()
      .map(([x, y]): Vec3 => [x, y, z]),
  ];
};

/** The hull's shell: each station's closed section (outside, then inside back), transom to bow, and both ends. */
const shell = (o: number[], lod: Lod) => {
  // Far, every other station, but the stern deck's step and the ends.
  const at = HULL.stations.filter(
    (z, i, a) => lod > 0 || i % 2 == 0 || i == a.length - 1 || (z > 8.4 && z < 8.8),
  );
  const rings = [...at].reverse().map(z => [...outerChain(z), ...innerAt(z).reverse()]);
  skin(o, rings, hullPaint);
  // The open ends: the bow under the ramp, the transom. Outer chain port to starboard, inner too.
  zipper(o, outerChain(HULL.bow), innerAt(HULL.bow), [0, 0, -1], hullPaint);
  zipper(o, outerChain(HULL.stern), innerAt(HULL.stern), [0, 0, 1], hullPaint);
};

/** A rail along z at `x`, at the height `y(z)`, half `up` high and `out` wide, its ends rounded. */
const rail = (
  o: number[],
  x: number,
  y: (z: number) => number,
  up: number,
  out: number,
  sides: number,
  z0 = HULL.bow,
  z1 = HULL.stern,
) => {
  const mid = [0.7, 1.4, 2.2, 3.1, 4.2, 5.5].filter(z => z > z0 + 0.1 && z < z1 - 0.1);
  const zs = [z0 - 0.03, z0, z0 + 0.04, ...mid, z1 - 0.04, z1, z1 + 0.03];
  const k = (i: number) =>
    i == 0 || i == zs.length - 1 ? 0.45 : i == 1 || i == zs.length - 2 ? 0.85 : 1;
  tube(
    o,
    zs.map((z): Vec3 => [x, y(Math.max(z0, Math.min(z1, z))), z]),
    i => [up * k(i), out * k(i)],
    sides,
    () => PAINT.hull,
  );
};

/** The grab rail along the bulwark's inner face on side `s`, on standoffs at the frames. */
const grab = (o: number[], s: number, lod: Lod) => {
  const [top, foot] = HULL.inner;
  const y = GRAB.y;
  const x = s * (foot + ((top - foot) * y) / GUNWALE.y - GRAB.off);
  const zs = [GRAB.from, GRAB.to];
  rod(
    o,
    lod,
    [x, y, zs[0]],
    [x, y, zs[1]],
    [0, 1, 0],
    GRAB.r,
    PAINT.hull.map(v => v * 0.8),
  );
  for (let z = STIFF.from; z <= GRAB.to; z += STIFF.every) {
    rod(
      o,
      1,
      [x, y, z],
      [x + s * GRAB.off, y, z],
      [0, 1, 0],
      GRAB.r * 0.8,
      PAINT.hull.map(v => v * 0.8),
    );
  }
};

/** The frames inside the bulwarks on side `s`, from the deck up under the rail. */
const frames = (o: number[], s: number) => {
  const [top, foot] = HULL.inner;
  for (let z = STIFF.from; z < HULL.stern - 0.3; z += STIFF.every) {
    const d = deckAt(z);
    const path: Vec3[] = [
      [s * (top - FRAMES.in * 0.5), railAt(z) - 0.03, z],
      [s * ((top + foot) / 2 - FRAMES.in * 0.5), (railAt(z) + d) / 2, z],
      [s * (foot - FRAMES.in * 0.3), d + 0.02, z],
    ];
    tube(
      o,
      path,
      () => [FRAMES.wide, FRAMES.in],
      4,
      () => PAINT.hull,
      [0, 0, 1],
    );
  }
};

/** The stiffeners on one side (`s` = ±1): half-round bars up the plating every STIFF.every m. */
const stiffeners = (o: number[], s: number, sides: number) => {
  for (let z = STIFF.from; z < HULL.stern - 0.3; z += STIFF.every) {
    const h = outerAt(z);
    // Down to the chine: the half-section's first point under STIFF.low, lifted with the bottom.
    const end = HALF.findIndex(([, y]) => y <= STIFF.low);
    // The plating is near straight: a bend at two of its points is enough.
    const at = (i: number): Vec3 => [s * (h[i][0] + STIFF.out * 0.4), h[i][1], z];
    const path: Vec3[] = [
      [s * (h[0][0] - 0.02), railAt(z) - 0.02, z],
      at(HALF.indexOf(HULL.side[1])),
      at(HALF.indexOf(HULL.side[3])),
      [s * (h[end][0] + 0.01), h[end][1], z],
    ];
    tube(
      o,
      path,
      () => [STIFF.wide, STIFF.out],
      sides,
      () => PAINT.hull,
      [0, 0, 1],
    );
  }
};

/** A tyre fender on side `s` at `z`, hung on a short rope from the gunwale. */
const fender = (o: number[], s: number, z: number, lod: Lod) => {
  const { y, R, r } = FENDERS;
  const c: Vec3 = [s * (sideX(y) + r + 0.012), y, z];
  ring(o, R, r, lod > 1 ? 1 : 0, c, aim([s, 0, 0], [0, 0, 1]), PAINT.tyre);
  if (lod > 0) {
    rod(
      o,
      lod,
      [s * (GUNWALE.x + 0.04), railAt(z), z],
      [c[0], y + R + r * 0.6, z],
      [0, 0, 1],
      0.016,
      PAINT.rope,
    );
  }
};

/** The 7-segment strokes of digit `d`: which of a b c d e f g are lit. */
const SEGS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];

/** The plating's outward normal at height `y` on side `s`, and where the plate's face is. */
const plating = (s: number, y: number) => {
  const nx = sideX(y + 0.2) - sideX(y - 0.2);
  const hn = Math.hypot(0.4, nx);
  const out: Vec3 = [(s * 0.4) / hn, -nx / hn, 0];
  const up: Vec3 = [(s * nx) / hn, 0.4 / hn, 0];
  const c: Vec3 = [s * sideX(y), y, PLATE.z];
  const face = (k: number): Vec3 => [c[0] + out[0] * k, c[1] + out[1] * k, c[2]];
  return { out, up, face };
};

/** The number plate on side `s`. */
const plate = (o: number[], s: number, lod: Lod) => {
  const { face } = plating(s, PLATE.y);
  slab(
    o,
    face(-0.01),
    face(PLATE.thick),
    [0, 0, 1],
    PLATE.half[0],
    PLATE.half[1],
    flat(PAINT.plate),
    lod ? 12 : 8,
    0.25,
    0.012,
  );
};

/** The lane's number `n` on both plates, read from outside: text runs toward the bow on starboard. */
export const numbers = (o: number[], n: number) => {
  for (const s of [-1, 1]) {
    const { out, up, face } = plating(s, PLATE.y);
    const [h, w] = [NUMBERS.h, NUMBERS.h * 0.5];
    const digits = String(n).split('').map(Number);
    const f = face(PLATE.thick + 0.004);
    digits.forEach((dg, i) => {
      const mid = (i - (digits.length - 1) / 2) * w * 1.6;
      const at = (u: number, v: number): Vec3 => [
        f[0] + up[0] * v,
        f[1] + up[1] * v,
        f[2] - s * (mid + u),
      ];
      const [L, R, T, M, B] = [-w / 2, w / 2, h / 2, 0, -h / 2];
      const strokes: [Vec3, Vec3][] = [
        [at(L, T), at(R, T)],
        [at(R, T), at(R, M)],
        [at(R, M), at(R, B)],
        [at(L, B), at(R, B)],
        [at(L, M), at(L, B)],
        [at(L, T), at(L, M)],
        [at(L, M), at(R, M)],
      ];
      strokes.forEach(([a, b], k) => {
        if (SEGS[dg] & (1 << k)) {
          rod(o, 1, a, b, out, [0.004, NUMBERS.w / 2], PAINT.ink);
        }
      });
    });
  }
};

/** The well deck's ribs across it. */
const ribs = (o: number[]) => {
  const x = HULL.inner[1] - HULL.fillet;
  for (let z = DECK_RIBS.from; z <= DECK_RIBS.to; z += DECK_RIBS.every) {
    rod(
      o,
      1,
      [-x, 0, z],
      [x, 0, z],
      [0, 0, 1],
      [DECK_RIBS.along, DECK_RIBS.up],
      PAINT.deck.map(v => v * 0.8),
    );
  }
};

/** The hinge knuckles at the bow's corners, round the ramp's drum, and the sheaves on the gunwale ends. */
const bow = (o: number[], lod: Lod) => {
  const [, y, z] = RAMP.hinge;
  const r = RAMP.knuckle;
  for (const s of [-1, 1]) {
    // A drum along x: lathed along -z of axes whose forward is +x.
    const x0 = s < 0 ? -HULL.inner[0] : RAMP.half + 0.01;
    lathe(
      o,
      [
        [0, 0],
        [r * 0.8, 0],
        [r, 0.04],
        [r, 0.08],
        [r * 0.8, 0.12],
        [0, 0.12],
      ],
      lod,
      [x0, y, z],
      PAINT.hull.map(v => v * 0.8),
      -1,
      basis(-Math.PI / 2, 0),
    );
    if (!lod) {
      continue;
    }
    // The sheave the winch cable runs over, on a bracket at the rail's end.
    const sh = sheave(s);
    slab(
      o,
      [sh[0], railAt(sh[2]) - 0.04, sh[2]],
      [sh[0], sh[1] + 0.02, sh[2]],
      [0, 0, 1],
      0.09,
      0.04,
      flat(PAINT.hull),
      8,
      0.4,
      0.02,
    );
    lathe(
      o,
      [
        [0, 0],
        [0.08, 0],
        [0.1, 0.03],
        [0.08, 0.06],
        [0, 0.06],
      ],
      lod,
      [sh[0] - 0.03, sh[1] - 0.09, sh[2]],
      PAINT.gun,
      -1,
      basis(-Math.PI / 2, 0),
    );
  }
};

/** Where the cable leaves the sheave on side `s`, toward the ramp. */
export const sheave = (s: number): Vec3 => [
  s * (GUNWALE.x - 0.12),
  railAt(HULL.bow + 0.16) + 0.14,
  HULL.bow + 0.16,
];

/** The hull and everything fixed on it but the stern's kit and the numbers, at a level of detail. */
export const hull = (o: number[], lod: Lod) => {
  const sides = [4, 6, 8][lod];
  shell(o, lod);
  for (const s of [-1, 1]) {
    rail(o, s * GUNWALE.x, railAt, GUNWALE.up, GUNWALE.out, sides);
    rail(
      o,
      s * (sideX(STRAKE.y) + STRAKE.off),
      () => STRAKE.y,
      STRAKE.up,
      STRAKE.out,
      sides,
      HULL.bow + 0.1,
      HULL.stern - 0.05,
    );
    if (lod > 0) {
      stiffeners(o, s, 4);
      // Inside, seen from aboard or close by only.
      if (lod > 1) {
        frames(o, s);
        grab(o, s, lod);
      }
      FENDERS.z.forEach(z => fender(o, s, z, lod));
    }
    if (lod > 0) {
      plate(o, s, lod);
    }
  }
  if (lod > 1) {
    ribs(o);
  }
  bow(o, lod);
};
