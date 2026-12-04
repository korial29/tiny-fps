// The Hunter's wrist laser on his right forearm: its mesh and its muzzle, one exported function each.
// A plain placeholder for now: a modeller replaces these two alone. No DOM.
import { tri } from '../../flag';
import { add } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { turn } from '../../rig';
import type { Quat } from '../../rig';

/**
 * Both are in the right wrist's space, as the wrist blades are (katana/wrist.ts): the hand's joint is
 * the origin, +x stands over the back of the forearm, -y runs along the fingers, -z is the thumb's
 * side. The blades' housing takes x over 0.03 and |z| under 0.04: the laser lies beside it, on the
 * thumb's side.
 */
const BOXES: [lo: Vec3, hi: Vec3, rgb: number[]][] = [
  // The body, then the barrel ahead of it.
  [
    [-0.022, 0.02, -0.1],
    [0.02, 0.17, -0.05],
    [0.42, 0.45, 0.44],
  ],
  [
    [-0.011, -0.06, -0.088],
    [0.011, 0.02, -0.066],
    [0.16, 0.17, 0.18],
  ],
];
const MUZZLE: Vec3 = [0, -0.06, -0.077];

/** The six faces of a box as corners of the unit cube, each anticlockwise seen from outside. */
const FACES: Vec3[][] = [0, 1, 2].flatMap(k => {
  const at = (n: number, a: number, b: number): Vec3 => {
    const p: Vec3 = [0, 0, 0];
    [p[k], p[(k + 1) % 3], p[(k + 2) % 3]] = [n, a, b];
    return p;
  };
  return [
    [at(1, 0, 0), at(1, 1, 0), at(1, 1, 1), at(1, 0, 1)],
    [at(0, 0, 0), at(0, 0, 1), at(0, 1, 1), at(0, 1, 0)],
  ];
});

let built: number[] | undefined;
/** The wrist laser's vertices (the renderer's format), made once. */
export const repeaterModel = (): number[] => {
  if (!built) {
    built = [];
    for (const [lo, hi, rgb] of BOXES) {
      for (const face of FACES) {
        const [a, b, c, d] = face.map(p => p.map((v, i) => (v ? hi[i] : lo[i])) as Vec3);
        tri(built, a, b, c, rgb);
        tri(built, a, c, d, rgb);
      }
    }
  }
  return built;
};

/** Its muzzle, with the right hand's joint at `hand` and the forearm turned by `q`. */
export const repeaterMuzzle = (hand: Vec3, q: Quat): Vec3 => add(hand, turn(q, MUZZLE));
