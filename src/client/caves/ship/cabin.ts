// The inside of an evacuation ship, seen up its ramp: a floor of treads, ribs, a bench along each side with its
// harnesses, a door at the far end, a lamp under the ceiling that lights it all.
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { CABIN, MOUTH, RAMP } from './data';
import { beam, block, lathed, lit, paired, quads, toned } from './kit';
import type { Coat } from './kit';

export interface CabinLook {
  floor: Coat;
  wall: Coat;
  rib: Coat;
  seat: Coat;
  strap: Coat;
  frame: Coat;
  door: Coat;
  /** The lamp's own colour, and what it adds to the walls round it. */
  lamp: readonly number[];
  /** Its bays, from the ramp in. */
  bays: number;
  /** What the faction puts in it. */
  more?: (out: number[], end: number) => void;
}

export const cabin = (out: number[], look: CabinLook) => {
  const from = out.length;
  const { x, y, lean, top, in: inner, bay } = CABIN;
  const z0 = RAMP.z;
  const end = z0 - look.bays * bay;
  /** The section, from the floor's middle up the right side: each side with the way it faces, inward. */
  const side: [number, number][] = [
    [0, y],
    [x, y],
    [x, lean],
    [inner, top],
    [0, top],
  ];
  paired(out, o => {
    for (let k = 0; k < look.bays; k++) {
      const [a, b] = [z0 - k * bay, z0 - (k + 1) * bay];
      for (let i = 0; i + 1 < side.length; i++) {
        const [p, q] = [side[i], side[i + 1]];
        const n = unit([p[1] - q[1], q[0] - p[0], 0]);
        const at: Vec3[] = [
          [...p, a],
          [...q, a],
          [...q, b],
          [...p, b],
        ];
        quads(o, at, [n, n, n, n], toned(i ? look.wall : look.floor, k % 2 ? 1 : 0.93));
      }
      // The rib between two bays.
      const z = b + (k + 1 === look.bays ? 0.06 : 0);
      beam(
        o,
        side.slice(1, 5).map(([u, v]): Vec3 => [u - 0.03, v - (v === top ? 0.03 : 0), z]),
        [0.12, 0.1],
        look.rib,
        { up: [-1, 0, 0], open: true },
      );
      // The bench's bay: its seat, its back, the harness over it.
      const m = (a + b) / 2;
      const w = bay / 2 - 0.09;
      block(o, [x - 0.25, y + 0.43, m], [0.23, 0.055, w], look.seat, 0.035);
      block(o, [x - 0.07, y + 0.88, m], [0.05, 0.32, w], look.seat, 0.035);
      block(o, [x - 0.24, y + 0.2, m], [0.18, 0.17, 0.03], look.rib, 0.01);
      for (const s of [-0.16, 0.16]) {
        beam(
          o,
          [
            [x - 0.1, y + 1.34, m + s],
            [x - 0.15, y + 1.1, m + s * 0.9],
            [x - 0.15, y + 0.62, m + s * 0.4],
            [x - 0.28, y + 0.5, m + s * 0.2],
          ],
          [0.05, 0.014],
          look.strap,
          { up: [-1, 0, 0], laid: true, open: true },
        );
      }
    }
  });
  // The treads across the floor.
  for (let k = 0; k < 2 * look.bays; k++) {
    block(out, [0, y + 0.01, z0 - (k / 2 + 0.25) * bay], [0.66, 0.015, 0.035], look.rib, 0);
  }
  // The end wall, its door and the door's window.
  const wall: Vec3[] = [
    [-x, y, end],
    [x, y, end],
    [x, top, end],
    [-x, top, end],
  ];
  quads(out, wall, Array<Vec3>(4).fill([0, 0, 1]), look.wall);
  block(out, [0, y + 0.88, end + 0.03], [0.44, 0.88, 0.04], look.door, 0.03);
  const jamb: Vec3[] = [
    [-0.52, y, end + 0.05],
    [-0.52, y + 1.72, end + 0.05],
    [-0.4, y + 1.84, end + 0.05],
    [0.4, y + 1.84, end + 0.05],
    [0.52, y + 1.72, end + 0.05],
    [0.52, y, end + 0.05],
  ];
  beam(out, jamb, [0.1, 0.1], look.frame, { up: [0, 0, 1] });
  look.more?.(out, end);
  // The lamps under the ceiling, in their cages.
  const lamps = Array.from(
    { length: Math.ceil(look.bays / 2) },
    (_, k) => z0 - (2 * k + 0.6) * bay,
  );
  for (const z of lamps) {
    block(out, [0, top - 0.03, z], [0.15, 0.04, 0.3], look.frame, 0.02);
    block(out, [0, top - 0.08, z], [0.09, 0.03, 0.22], { rgb: look.lamp, l: -2 }, 0.02);
  }
  // Darker the deeper, but where a lamp lights it.
  const [r, g, b] = look.lamp;
  lit(out, from, p => {
    const deep = Math.min(1, Math.max(0, (z0 - p[2]) / (z0 - end)));
    const near = lamps.reduce(
      (s, z) => s + 1 / (1 + 1.6 * ((p[2] - z) ** 2 + (top - p[1]) ** 2)),
      0,
    );
    const day = 0.95 - 0.55 * deep;
    return [r, g, b].map(c => day + 0.42 * near * c);
  });
};

/** The mouth's frame, round the opening on the stern's face, the sill left to the ramp's hinge. */
export const mouthFrame = (out: number[], z: number, frame: Coat, hinge: Coat, w = 0.16) => {
  const [x, top] = [MOUTH[0] + 0.02, MOUTH[1]];
  beam(
    out,
    [
      [-x, RAMP.y + 0.02, z],
      [-x, top - 0.16, z],
      [-x + 0.18, top + 0.02, z],
      [x - 0.18, top + 0.02, z],
      [x, top - 0.16, z],
      [x, RAMP.y + 0.02, z],
    ],
    [w, 0.12],
    frame,
    { up: [0, 0, 1] },
  );
  paired(out, o => {
    for (const s of [0.2, 0.75]) {
      lathed(
        o,
        [
          [0, 0],
          [0.075, 0],
          [0.075, 0.3],
          [0, 0.3],
        ],
        8,
        [s, RAMP.y - 0.06, RAMP.z + 0.02],
        [1, 0, 0],
        hinge,
      );
    }
  });
};
