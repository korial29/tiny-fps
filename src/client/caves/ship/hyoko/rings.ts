// The Hyoko ship's four rings, lacquer lipped in gold, hung under two red gate beams whose ends turn up past them; and
// one rotor, a fan's nine ivory leaves.
import type { Vec3 } from '../../../mesh';
import { basis } from '../../../mesh';
import type { Axes } from '../../../dropship/parts';
import { along } from '../../../shape/vec';
import { HYOKO as H } from '../data';
import { about, beam, bent, block, lathed, paired, panel, sides, toned } from '../kit';
import type { Rotor } from '../types';
import { RING, RINGS } from './data';

const [T, S] = [Math.cos(RING.tilt), Math.sin(RING.tilt)];
const AXES: Axes = [
  [1, 0, 0],
  [0, T, -S],
  [0, S, T],
];
const UP = AXES[1];
const TAU = 2 * Math.PI;

const ring = (o: number[], c: Vec3) => {
  const { r, in: q, h } = RING;
  const k = h / 2;
  // The wall swells to its lip; the inside red.
  lathed(
    o,
    [
      [q + 0.04, -k],
      [r - 0.06, -k],
      [r, -k * 0.5],
      [r, k * 0.5],
      [r - 0.04, k * 0.9],
    ],
    16,
    c,
    UP,
    H.lacquer,
  );
  lathed(
    o,
    [
      [q, k],
      [q, -k],
    ],
    16,
    c,
    UP,
    H.red,
  );
  lathed(
    o,
    [
      [r - 0.05, k * 0.86],
      [r + 0.015, k * 0.96],
      [r - 0.02, k + 0.05],
      [q - 0.015, k * 0.92],
    ],
    16,
    c,
    UP,
    H.gold,
  );
  lathed(
    o,
    [
      [q - 0.01, -k * 0.86],
      [(q + r) / 2, -k - 0.04],
      [r - 0.02, -k * 0.8],
    ],
    16,
    c,
    UP,
    H.gold,
  );
  const at = (a: number, m: number, y: number) =>
    along(along(along(c, AXES[0], m * Math.cos(a)), AXES[2], m * Math.sin(a)), UP, y);
  // Red plates round the wall between gilt pins.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    panel(o, 3, 1, (u, v) => at(a + (u - 0.5) * 0.55, r, (v - 0.5) * h * 0.42), H.red, {
      from: c,
      t: [0, 0.02],
      edge: H.gold,
      rims: [false, false, true, true],
    });
  }
  // The vanes that turn the wind down, the hub's lantern under them.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    beam(o, [at(a, 0.1, -k * 0.7), at(a, q + 0.01, -k * 0.7)], [0.035, 0.12], H.lacquer, {
      up: UP,
      open: true,
    });
  }
  lathed(
    o,
    [
      [0, -k - 0.3],
      [0.05, -k - 0.27],
      [0.05, -k - 0.2],
      [0.15, -k - 0.16],
      [0.17, -k * 0.7],
      [0, -k * 0.2],
    ],
    8,
    c,
    UP,
    H.gold,
  );
};

/** A gate's two beams across the ship over a pair of rings: the upper sweeps up at its ends, capped in gold. */
const gate = (out: number[], z: number) => {
  const top = 2.86;
  // The aft one from the bay's walls out, clear of the way in.
  const half: Vec3[] = [
    [z > 0 ? 1.3 : 0, top, z],
    [1.6, top, z],
    [2.9, top + 0.05, z],
    [3.8, top + 0.2, z],
    [4.4, top + 0.46, z],
  ];
  paired(out, o => {
    const sweep = bent(half, 2);
    beam(o, sweep, [0.27, 0.17], H.red);
    beam(
      o,
      sweep.map(([x, y, d]): Vec3 => [x, y + 0.105, d]),
      [0.33, 0.06],
      H.lacquer,
      { laid: true },
    );
    beam(
      o,
      sweep.slice(7).map(([x, y, d]): Vec3 => [x + 0.02, y, d]),
      [0.36, 0.27],
      H.gold,
    );
    // The lower beam into the ring's wall, the struts between them.
    beam(
      o,
      [
        [1.2, 2.34, z],
        [2.16, 2.34, z],
      ],
      [0.22, 0.17],
      H.red,
    );
    beam(
      o,
      [
        [1.98, 2.34, z],
        [2.09, 2.34, z],
      ],
      [0.27, 0.22],
      H.gold,
    );
    for (const x of [2.16, 4.17]) {
      const y = top + (x > 3 ? 0.3 : 0);
      beam(
        o,
        [
          [x, 2.44, z],
          [x, y, z],
        ],
        [0.14, 0.14],
        H.red,
        { up: [0, 0, 1] },
      );
      block(o, [x, 2.6, z], [0.09, 0.035, 0.09], H.gold, 0.02);
    }
  });
};

/** The four rings, each about its rotor's middle, in rotors()' order. */
export const rings = (): number[][] =>
  RINGS.flatMap(c => sides(o => ring(o, c))).map((v, i) => about(v, rotors()[i].c));

/** The two gates over them. */
export const gates = (out: number[]) => {
  RINGS.forEach(([, , z]) => gate(out, z));
};

export const rotors = (): Rotor[] =>
  RINGS.flatMap(([x, y, z]) =>
    ([1, -1] as const).map(s => ({ c: along([s * x, y, z], UP, 0.04), axes: AXES, way: s })),
  );

export const rotor = (): number[] => {
  const out: number[] = [];
  const tip = RING.in - 0.04;
  for (let i = 0; i < RING.blades; i++) {
    const [X, , F] = basis((i / RING.blades) * TAU, 0);
    const leaf = (u: number, v: number): Vec3 => {
      const q = 0.12 + (tip - 0.12) * u;
      const w = 0.03 + 0.15 * u;
      const s = (v * 2 - 1) * w;
      return along(along([0, -0.42 * s, 0], X, q * (1 - 0.06 * (v * 2 - 1) ** 2 * u)), F, s);
    };
    panel(out, 3, 1, leaf, j => (j === 2 ? H.red : H.ivory), {
      from: [0, -4, 0],
      t: [-0.006, 0.006],
      back: toned(H.ivory, 0.8),
      edge: H.ivory,
    });
  }
  lathed(
    out,
    [
      [0.13, -0.05],
      [0.13, 0.06],
      [0.06, 0.1],
      [0, 0.2],
    ],
    12,
    [0, 0, 0],
    [0, 1, 0],
    H.gold,
  );
  return out;
};
