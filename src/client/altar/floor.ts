// The nave's floor (docs/KAZEHIME.md, "The nave"): flags of limestone, the slate way from the gate to the
// altar, the altar's disc with the wind carved in it, a ring round each shrine's place, all flush: nothing to trip on. Under
// it the courses that step in to the seraph's back, stones torn off its edge. And the fallen leaves.
import { ALTAR_AT, COVERS, DECK, FLOOR, SHRINES_AT, SLAB } from '../../shared/altar/data';
import type { Vec3 } from '../mesh';
import { flat, quad, taper } from '../open/kit';
import { block, turned } from '../seraph/ruins/block';
import { stone } from '../seraph/ruins/frame';
import { BLOCKY, STONY } from '../seraph/matter';
import { noise, rnd } from '../seraph/mesh';
import {
  ALTAR,
  FALLEN,
  FLAGS,
  GOLD,
  LEAF,
  LIFT,
  LIMESTONE,
  PALE,
  ROOTS,
  SITE,
  SLATE,
  WAY,
} from './data';

const [X0, Z0, X1, Z1] = FLOOR;
const [AX, AZ] = ALTAR_AT;
const P = SLAB.past;

/** Flags over the rectangle `q`, rows across z, each row's joints its own. */
const paved = (
  o: number[],
  [x0, z0, x1, z1]: number[],
  rgb: readonly number[],
  long: number,
  wide: number,
  seed: number,
) => {
  const g = FLAGS.joint;
  flat(
    o,
    [x0, z0, x1, z1],
    DECK - 0.012,
    rgb.map(v => v * FLAGS.dark),
    -1,
  );
  const rows = Math.round((z1 - z0) / wide);
  const w = (z1 - z0) / rows;
  for (let j = 0; j < rows; j++) {
    const from = x0 - long * rnd(seed + j, 3);
    for (let i = 0; from + i * long < x1; i++) {
      const [a, b] = [
        Math.max(x0, from + i * long + g / 2),
        Math.min(x1, from + (i + 1) * long - g / 2),
      ];
      if (b - a < 0.05) {
        continue;
      }
      const id = seed * 131 + j * 57 + i;
      const at: Vec3 = [(a + b) / 2, 0, z0 + (j + 0.5) * w];
      const k = (1 + FLAGS.stray * (2 * rnd(id, 1) - 1)) * (0.8 + 0.4 * noise(at, 0.13));
      // A few are newer, a few near black.
      const own = rnd(id, 2) < 0.05 ? 0.72 : 1;
      flat(
        o,
        [a, z0 + j * w + g / 2, b, z0 + (j + 1) * w - g / 2],
        DECK,
        rgb.map(v => v * k * own),
        BLOCKY,
      );
    }
  }
};

/** A flat ring round (x, z), `up` layers over the floor. */
const ring = (
  o: number[],
  x: number,
  z: number,
  r: number,
  wide: number,
  rgb: readonly number[],
  up: number,
  layer = -1,
) => {
  const n = ALTAR.sides;
  const at = (i: number, q: number): Vec3 => {
    const a = (2 * Math.PI * i) / n;
    return [x + q * Math.cos(a), DECK + up * LIFT, z + q * Math.sin(a)];
  };
  for (let i = 0; i < n; i++) {
    quad(
      o,
      [at(i, r - wide), at(i + 1, r - wide), at(i + 1, r), at(i, r)],
      [0, 1, 0],
      [...rgb],
      layer,
    );
  }
};

const altar = (o: number[]) => {
  ring(
    o,
    AX,
    AZ,
    ALTAR.r,
    ALTAR.r,
    SLATE.map(v => v * 0.62),
    1,
    BLOCKY,
  );
  for (const [r, wide] of ALTAR.rings) {
    ring(o, AX, AZ, r, wide, GOLD, 2);
  }
  // The wind: three arms that turn out from the middle, each thinning to a point, a thinner one inside it.
  const { arms, from, to, turn, wide } = ALTAR;
  for (let k = 0; k < 2 * arms; k++) {
    const thin = k % 2 ? 0.45 : 1;
    const at = (t: number, s: number): Vec3 => {
      const a = (Math.PI * k) / arms + turn * t;
      const r =
        from +
        (to - from) * Math.sqrt(t) +
        (s * wide * thin * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1))) / 2;
      return [AX + r * Math.cos(a), DECK + 2 * LIFT, AZ + r * Math.sin(a)];
    };
    for (let i = 0; i < 18; i++) {
      const [t0, t1] = [i / 18, (i + 1) / 18];
      quad(o, [at(t0, -1), at(t1, -1), at(t1, 1), at(t0, 1)], [0, 1, 0], [...PALE], -1);
    }
  }
};

/** Whether (x, z) is on the open floor. */
const open = (x: number, z: number) =>
  x > X0 &&
  x < X1 &&
  z > Z0 &&
  z < Z1 &&
  !COVERS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);

const leaves = (o: number[]) => {
  const n = FALLEN.edge + FALLEN.open;
  for (let i = 0; i < n; i++) {
    let [x, z] = [X0 + (X1 - X0) * rnd(i, 1), Z0 + (Z1 - Z0) * rnd(i, 2)];
    if (i < FALLEN.edge) {
      // Blown against a wall or a cover's foot.
      const off = 0.1 + 1.6 * rnd(i, 3) ** 2;
      const side = i % 5;
      if (side < 2) {
        z = side ? Z1 - off : Z0 + off;
      } else if (side < 4) {
        x = side === 2 ? X1 - off : X0 + off;
      } else {
        const [a, b, c, d] = COVERS[i % COVERS.length];
        const t = rnd(i, 4);
        [x, z] =
          i % 2
            ? [a + (c - a) * t, i % 4 < 2 ? b - off : d + off]
            : [i % 4 < 2 ? a - off : c + off, b + (d - b) * t];
      }
    }
    if (!open(x, z)) {
      continue;
    }
    const s = FALLEN.size[0] + (FALLEN.size[1] - FALLEN.size[0]) * rnd(i, 5);
    const a = 2 * Math.PI * rnd(i, 6);
    const [c, d] = [Math.cos(a) * s, Math.sin(a) * s];
    const y = DECK + 3 * LIFT;
    // A kite, one tip curled up.
    quad(
      o,
      [
        [x + c, y, z + d],
        [x - d * 0.7, y, z + c * 0.7],
        [x - c, y + 0.05 * rnd(i, 7), z - d],
        [x + d * 0.7, y, z - c * 0.7],
      ],
      [0, 1, 0],
      LEAF[i % LEAF.length].map(v => v * (0.7 + 0.5 * rnd(i, 8))),
      -1,
    );
  }
};

/** Under the floor: its cornice, the courses under it, and the stones its edge has lost. */
const roots = (o: number[]) => {
  let y = DECK;
  let was: number = 0;
  for (const [down, inset] of ROOTS) {
    const r = (d: number) => [X0 - P + d, Z0 - P + d, X1 + P - d, Z1 + P - d];
    taper(
      o,
      r(inset),
      DECK - down,
      r(was || inset),
      y,
      stone([X0, y, Z0], [1, 0, 0], false, 0.1),
      STONY,
      false,
    );
    [y, was] = [DECK - down, inset];
  }
  for (let i = 0; i < 150; i++) {
    const t = rnd(i, 21);
    const side = i % 4;
    const out = P + 0.1 + 0.25 * rnd(i, 22);
    const c: Vec3 =
      side < 2
        ? [X0 - P + t * (X1 - X0 + 2 * P), 0, side ? Z1 + out : Z0 - out]
        : [side === 2 ? X0 - out : X1 + out, 0, Z0 - P + t * (Z1 - Z0 + 2 * P)];
    const size = 0.35 + 0.65 * rnd(i, 23);
    c[1] = DECK - 0.35 - 2.4 * rnd(i, 24);
    block(
      o,
      {
        c,
        ...turned(
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          3 * rnd(i, 25),
          0.5 * rnd(i, 26),
          0.4 * rnd(i, 27),
        ),
        half: [size, size * 0.6, size * 0.7],
        bevel: 0.07,
        flanks: true,
        back: true,
      },
      (p, m) => stone(p, m, false, 0.4),
      BLOCKY,
    );
  }
};

export const floor = (o: number[]) => {
  const { half, kerb } = WAY;
  const [za, zb] = [AZ - half, AZ + half];
  const end = AX;
  paved(o, [X0 - P, Z0 - P, X1 + P, za], LIMESTONE, FLAGS.long, FLAGS.wide, 1);
  paved(o, [X0 - P, zb, X1 + P, Z1 + P], LIMESTONE, FLAGS.long, FLAGS.wide, 2);
  paved(o, [end, za, X1 + P, zb], LIMESTONE, FLAGS.long, FLAGS.wide, 3);
  paved(o, [X0 - P, za, end, zb], SLATE, 1.7, 1.3, 4);
  for (const z of [za, zb]) {
    flat(
      o,
      [X0 - P, z - kerb / 2, end, z + kerb / 2],
      DECK + LIFT / 2,
      PALE.map(v => v * 0.8),
      BLOCKY,
    );
  }
  altar(o);
  for (const [x, z] of SHRINES_AT) {
    ring(
      o,
      x,
      z,
      SITE.r,
      SITE.r,
      SLATE.map(v => v * 0.7),
      1,
      BLOCKY,
    );
    ring(o, x, z, SITE.r, SITE.wide, GOLD, 2);
  }
  leaves(o);
  roots(o);
};
