// The Krigare's evacuation ship (docs/CAVES.md, The way out).
import { ROLE } from '../../../../shared/kit';
import type { Vec3 } from '../../../mesh';
import type { Slices } from '../../../shape/slices';
import { cabin, mouthFrame } from '../cabin';
import { CABIN, KRIGARE as K, MOUTH, RAMP } from '../data';
import {
  beam,
  bent,
  block,
  crest,
  lathed,
  paired,
  pipe,
  sternWall,
  stud,
  toned,
  worn,
} from '../kit';
import type { EvacShip } from '../types';
import { RUNNER } from './data';
import { carriers, drums, rotor, rotors } from './drums';
import { hull, sternLine } from './hull';
import { prow, sternPosts } from './prow';

/** The sledge runners, turned up at the bow, and their legs. */
const runners = (out: number[]) =>
  paired(out, o => {
    const { x, w } = RUNNER;
    const line = (y: number, end: number): Vec3[] => [
      [x, y, 4],
      ...bent(
        [
          [x, y, -3.8],
          [x, y + 0.24, -4.75],
          [x, y + 0.85, -5.05 + end],
          [x, y + 1.06, -4.72 + end],
        ],
        3,
      ),
    ];
    beam(o, line(0.18, 0), [w, 0.2], K.oak, { up: [0, 1, 0] });
    beam(o, line(0.04, -0.12), [w + 0.05, 0.08], K.steel);
    for (const z of [3, 0.6, -2.4]) {
      for (const s of [-0.42, 0.42]) {
        beam(
          o,
          [
            [x, 0.24, z + s],
            [1.18, 1.1, z + s * 0.35],
          ],
          [0.135, 0.17],
          K.oak,
          { up: [0, 0, 1], open: true },
        );
      }
      beam(
        o,
        [
          [x, 0.2, z - 0.56],
          [x, 0.2, z + 0.56],
        ],
        [w + 0.07, 0.27],
        K.iron,
      );
      stud(o, [x + w / 2 + 0.03, 0.2, z - 0.4], [1, 0, 0], 0.045, K.steel);
      stud(o, [x + w / 2 + 0.03, 0.2, z + 0.4], [1, 0, 0], 0.045, K.steel);
    }
  });

/** Oak planks in an iron frame, its studs, the bars a boot holds on, its outer face banded. */
const ramp = () => {
  const out: number[] = [];
  const [w, l] = [RAMP.w / 2, RAMP.l];
  for (let i = 0; i < 6; i++) {
    const x = -w + 0.12 + ((i + 0.5) * (2 * w - 0.24)) / 6;
    block(
      out,
      [x, -0.07, l / 2],
      [(w - 0.12) / 6 - 0.008, 0.06, l / 2 - 0.05],
      worn(K.timber, i, 20, 0.18),
      0.012,
    );
  }
  // Dark boards behind the joints.
  block(out, [0, -0.1, l / 2], [w - 0.1, 0.02, l / 2 - 0.05], K.soot, 0);
  for (const [k, z] of [0.08, 0.68, 1.28, 1.88, l - 0.07].entries()) {
    block(out, [0, 0.005, z], [w - 0.1, 0.025, 0.05], k % 4 ? K.iron : K.steel, 0.015);
    block(out, [0, -0.145, z], [w - 0.02, 0.025, 0.09], K.iron, 0.015);
    paired(out, o => {
      for (const x of [0.25, 0.65, 1.05]) {
        stud(o, [x, -0.17, z], [0, -1, 0], 0.045, K.steel);
      }
    });
  }
  paired(out, o => block(o, [w - 0.06, -0.05, l / 2], [0.06, 0.1, l / 2], K.iron, 0.03));
  return out;
};

/** What hangs in the bay: a hide over each bench, shields and axes on the end wall. */
const hold = (out: number[], end: number) => {
  paired(out, o => {
    for (const [i, z] of [3.7, 1.9].entries()) {
      block(
        o,
        [CABIN.x - 0.27, CABIN.y + 0.5, z],
        [0.25, 0.03, 0.36],
        worn(K.hide, i, 90, 0.2),
        0.025,
      );
      block(
        o,
        [CABIN.x - 0.5, CABIN.y + 0.36, z + 0.05],
        [0.025, 0.15, 0.3],
        worn(K.hide, i, 91, 0.2),
        0.02,
      );
    }
    const c: Vec3 = [0.88, CABIN.y + 1.2, end + 0.06];
    lathed(
      o,
      [
        [0, 0],
        [0.27, 0],
        [0.27, 0.03],
        [0.08, 0.06],
        [0.07, 0.11],
        [0, 0.13],
      ],
      16,
      c,
      [0, 0, 1],
      K.red,
    );
    pipe(
      o,
      Array.from(
        { length: 17 },
        (_, i) =>
          [
            c[0] + 0.27 * Math.cos((i / 8) * Math.PI),
            c[1] + 0.27 * Math.sin((i / 8) * Math.PI),
            c[2] + 0.02,
          ] as Vec3,
      ),
      0.022,
      5,
      K.steel,
    );
  });
};

export function* krigare(): Slices<EvacShip> {
  const still: number[] = [];
  hull(still);
  yield;
  prow(still);
  sternPosts(still);
  yield;
  const pods = drums();
  carriers(still);
  yield;
  runners(still);
  sternWall(still, sternLine(), RAMP.z, MOUTH, K.oak);
  mouthFrame(still, RAMP.z + 0.03, K.steel, K.iron, 0.2);
  crest(still, ROLE.HUNTER, [0, 3.25, RAMP.z + 0.06], [1, 0, 0], [0, 1, 0], 0.2);
  cabin(still, {
    floor: K.oak,
    wall: toned(K.timber, 0.85),
    rib: K.iron,
    seat: K.oak,
    strap: K.hide,
    frame: K.steel,
    door: K.timber,
    lamp: [1.9, 0.75, 0.22],
    bays: 5,
    more: hold,
  });
  const lights: number[] = [];
  paired(lights, o => {
    block(o, [1.9, 4.2, 5.17], [0.06, 0.06, 0.06], K.eye, 0.02);
    block(o, [2.86, 3.45, -2.79], [0.07, 0.05, 0.07], K.eye, 0.02);
  });
  return { still, pods, ramp: ramp(), rotor: rotor(), rotors: rotors(), lights };
}
