// A shore crab, its shell 12 cm across and some 28 cm from foot to foot. It faces -z, the ground under it at y 0.
import type { Vec3 } from '../../mesh';
import { CRAB } from '../data';
import { PART, limb, put, tube } from './tube';
import type { Pt } from './tube';

const SHELL: Vec3 = [0.6, 0.2, 0.09];
const RIDGE: Vec3 = [0.72, 0.32, 0.15];
const BELLY: Vec3 = [0.85, 0.66, 0.45];
const LIMB: Vec3 = [0.66, 0.29, 0.14];
const PALE: Vec3 = [0.7, 0.56, 0.4];
const DARK: Vec3 = [0.05, 0.04, 0.04];

/** How high the shell's rim rides. */
const RIDE = CRAB.ride;
const ROUND = 10;
/** Its outline seen from over it: wide shoulders at the front, narrowing behind. */
const rim = (j: number): [number, number] => {
  const t = (2 * Math.PI * (j + 0.5)) / ROUND;
  const [x, z] = [Math.sin(t), -Math.cos(t)];
  return [0.062 * x * (1 - 0.16 * z), z < 0 ? 0.036 * z : 0.044 * z];
};

/** Each side's legs, front to back: the hip's z, the foot's from it, how long. */
const LEGS = [
  [-0.018, -0.04, 0.96],
  [-0.002, -0.012, 1.06],
  [0.014, 0.022, 1.02],
  [0.028, 0.052, 0.86],
];

/** The triangles its shade is drawn on (SHADE_VERT): the place, a corner that holds the unit circle, its radii and dark. */
export const crabShade = (): number[] => {
  const o: number[] = [];
  const spot = (part: number, at: Vec3, rx: number, rz: number, dark: number) => {
    for (const [x, y] of [
      [-1.733, -1],
      [1.733, -1],
      [0, 2],
    ]) {
      put(o, { a: at, c: [rx, rz, dark] }, part, [x, y, 0], [0, 1, 0]);
    }
  };
  spot(PART.SHELL, [0, 0.004, 0], 0.115, 0.085, CRAB.shade[0]);
  for (let i = 0; i < 8; i++) {
    const [z, dz, l] = LEGS[i % 4];
    const s = i < 4 ? 1 : -1;
    spot(PART.STEP + i, [s * (0.036 + 0.092 * l), 0.004, z + dz], 0.026, 0.02, CRAB.shade[1]);
  }
  return o;
};

export const crab = (): number[] => {
  const o: number[] = [];
  tube(
    o,
    PART.SHELL,
    (
      [
        [0.02, 0.034, RIDGE],
        [0.55, 0.029, SHELL],
        [0.9, 0.012, SHELL],
        [1, 0, RIDGE],
        [0.8, -0.014, BELLY],
        [0.05, -0.021, BELLY],
      ] as [number, number, Vec3][]
    ).map(([k, y, c]) =>
      Array.from({ length: ROUND }, (_, j): Pt => {
        const [x, z] = rim(j);
        return { a: [x * k, RIDE + y, z * k], c };
      }),
    ),
  );
  for (const s of [1, -1]) {
    // An eye on its stalk.
    limb(
      o,
      PART.SHELL,
      [
        { a: [s * 0.018, RIDE + 0.006, -0.034], r: 0.004, c: LIMB },
        { a: [s * 0.0205, RIDE + 0.022, -0.04], r: 0.0035, c: LIMB },
        { a: [s * 0.021, RIDE + 0.026, -0.0412], r: 0.006, c: DARK },
        { a: [s * 0.0215, RIDE + 0.032, -0.042], r: 0.006, c: DARK },
        { a: [s * 0.022, RIDE + 0.037, -0.0425], r: 0.002, c: DARK },
      ],
      4,
    );
    // The claw's arm, out and round before it, its palm swollen, two fingers; the right one larger.
    const k = s > 0 ? 1.15 : 0.9;
    const at = (x: number, y: number, z: number): Vec3 => [s * x, RIDE + y, z];
    limb(
      o,
      PART.CLAW,
      [
        { a: at(0.044, -0.004, -0.026), r: 0.009, u: 0, c: LIMB },
        { a: at(0.076, 0.004, -0.044), r: 0.011, u: 0.5, c: LIMB },
        { a: at(0.074, 0.006, -0.062), r: 0.012 * k, u: 0.8, c: SHELL },
        { a: at(0.058, 0.007, -0.082), r: 0.019 * k, u: 1, c: SHELL },
        { a: at(0.042, 0.008, -0.098), r: 0.0125 * k, u: 1, c: RIDGE },
      ],
      5,
    );
    limb(o, PART.CLAW, [
      { a: at(0.047, 0.014, -0.093), r: 0.009 * k, u: 1, c: RIDGE },
      { a: at(0.027, 0.02, -0.116), r: 0.006 * k, u: 1, c: PALE },
      { a: at(0.009, 0.01, -0.124), r: 0.001, u: 1, c: PALE },
    ]);
    limb(o, PART.CLAW, [
      { a: at(0.042, 0.002, -0.094), r: 0.008 * k, u: 1, c: RIDGE },
      { a: at(0.024, -0.002, -0.11), r: 0.005 * k, u: 1, c: PALE },
      { a: at(0.009, 0.004, -0.12), r: 0.001, u: 1, c: PALE },
    ]);
    // Four walking legs, up to the knee and down to a point; the last pair shorter, set back.
    for (let i = 0; i < 4; i++) {
      const [z, dz, l] = LEGS[i];
      limb(o, PART.STEP + i + (s > 0 ? 0 : 4), [
        { a: [s * 0.042, RIDE - 0.008, z], r: 0.008, u: 0, c: LIMB },
        { a: [s * (0.042 + 0.052 * l), RIDE + 0.024, z + dz * 0.6], r: 0.0075, u: 0.5, c: SHELL },
        { a: [s * (0.042 + 0.078 * l), RIDE - 0.012, z + dz * 0.9], r: 0.005, u: 0.85, c: LIMB },
        { a: [s * (0.042 + 0.092 * l), 0, z + dz], r: 0.001, u: 1, c: PALE },
      ]);
    }
  }
  return o;
};
