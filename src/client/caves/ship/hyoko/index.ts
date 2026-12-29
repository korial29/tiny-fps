// The Hyoko's evacuation ship (docs/CAVES.md, The way out).
import { ROLE } from '../../../../shared/kit';
import { piece } from '../../../emblem/emit';
import type { Vec3 } from '../../../mesh';
import type { Slices } from '../../../shape/slices';
import { cabin, mouthFrame } from '../cabin';
import { CABIN, HYOKO as H, MOUTH, RAMP } from '../data';
import { beam, bent, block, crest, lathed, paired, pipe, sternWall, toned, worn } from '../kit';
import type { EvacShip } from '../types';
import { HOOD, ROOF, SKI } from './data';
import { hull, sternLine } from './hull';
import { gates, rings, rotor, rotors } from './rings';
import { roof } from './roof';

/** The skis, their tips curled up in gold, on red legs. */
const skis = (out: number[]) =>
  paired(out, o => {
    const { x, w } = SKI;
    const ski = [
      [x, 0.07, 4.1],
      ...bent(
        [
          [x, 0.07, -2.4],
          [x, 0.09, -3.9],
          [x, 0.42, -4.75],
          [x, 0.86, -4.86],
          [x, 0.92, -4.58],
        ],
        4,
      ),
    ] as Vec3[];
    beam(o, ski, [w, 0.14], H.lacquer, { k: t => 1 - 0.45 * t ** 3 });
    beam(
      o,
      ski.map(([a, b, c]): Vec3 => [a, b + (c > -4 ? 0.08 : 0.05), c + (c > -4 ? 0 : 0.05)]),
      [0.07, 0.04],
      H.gold,
      { laid: true },
    );
    lathed(
      o,
      [
        [0.05, -0.05],
        [0.075, 0],
        [0.05, 0.05],
        [0, 0.06],
      ],
      8,
      ski[ski.length - 1],
      [0, 0, 1],
      H.gold,
    );
    for (const z of [2.7, -1.9]) {
      const top = z > 0 ? 1.16 : 1.0;
      for (const s of [-0.5, 0.5]) {
        const leg = bent(
          [
            [x, 0.12, z + s],
            [x - 0.02, 0.6, z + s * 0.75],
            [top, 1.14, z + s * 0.3],
          ],
          4,
        );
        beam(o, leg, [0.11, 0.13], H.red, { up: [0, 0, 1] });
        beam(o, leg.slice(0, 2), [0.15, 0.17], H.gold, { up: [0, 0, 1] });
      }
    }
  });

/** Lacquered boards between red rails, gilt at the corners, straw laid up its middle. */
const ramp = () => {
  const out: number[] = [];
  const [w, l] = [RAMP.w / 2, RAMP.l];
  block(out, [0, -0.08, l / 2], [w, 0.065, l / 2], H.lacquer, 0.03);
  block(out, [0, -0.005, l / 2], [w - 0.3, 0.018, l / 2 - 0.08], H.straw, 0.01);
  for (let i = 0; i < 7; i++) {
    block(out, [0, 0.018, 0.2 + (i * (l - 0.4)) / 6], [w - 0.3, 0.012, 0.028], H.timber, 0.006);
  }
  paired(out, o => {
    block(o, [w - 0.26, 0, l / 2], [0.025, 0.03, l / 2 - 0.05], H.gold, 0.012);
    block(o, [w - 0.06, -0.03, l / 2], [0.06, 0.08, l / 2], H.red, 0.03);
    for (const z of [0.1, l - 0.1]) {
      block(o, [w - 0.06, -0.03, z], [0.07, 0.09, 0.1], H.gold, 0.025);
    }
    // Its outer face, seen when it is shut: two red panels in gilt.
    for (const z of [0.68, 1.82]) {
      block(o, [0.56, -0.15, z], [0.5, 0.014, 0.48], H.gold, 0.01);
      block(o, [0.56, -0.16, z], [0.46, 0.014, 0.44], H.red, 0.01);
    }
  });
  return out;
};

/** A paper lantern hung at `p`, its ribs, its gilt cap and foot. */
const lantern = (o: number[], [x, y, z]: Vec3) => {
  const h = [
    [0.09, 0.2],
    [0.14, 0.13],
    [0.16, 0],
    [0.14, -0.13],
    [0.09, -0.2],
  ] as const;
  lathed(o, [...h].reverse(), 12, [x, y, z], [0, 1, 0], H.paper);
  for (const [r, up] of h.slice(1, 4)) {
    pipe(
      o,
      Array.from({ length: 13 }, (_, i): Vec3 => [
        x + (r + 0.004) * Math.cos(i * 0.5236),
        y + up,
        z + (r + 0.004) * Math.sin(i * 0.5236),
      ]),
      0.009,
      4,
      H.red,
    );
  }
  for (const s of [-1, 1]) {
    lathed(
      o,
      [
        [0, -0.03],
        [0.1, -0.03],
        [0.1, 0.03],
        [0, 0.03],
      ],
      10,
      [x, y + s * 0.215, z],
      [0, 1, 0],
      H.gold,
    );
  }
  pipe(
    o,
    [
      [x, y + 0.24, z],
      [x, y + 0.5, z],
    ],
    0.012,
    4,
    H.timber,
  );
};

const hold = (out: number[], end: number) => {
  paired(out, o => {
    // Cushions on the benches; a small lantern by the door.
    for (let i = 0; i < 4; i++) {
      block(
        o,
        [CABIN.x - 0.27, CABIN.y + 0.52, RAMP.z - 0.46 - i * CABIN.bay],
        [0.18, 0.04, 0.27],
        worn(H.red, i, 70, 0.1),
        0.03,
      );
    }
    block(o, [0.85, CABIN.y + 1.35, end + 0.08], [0.09, 0.15, 0.05], H.paper, 0.015);
    for (const s of [-1, 1]) {
      block(o, [0.85, CABIN.y + 1.35 + s * 0.16, end + 0.08], [0.11, 0.02, 0.07], H.timber, 0.01);
    }
  });
};

export function* hyoko(): Slices<EvacShip> {
  const still: number[] = [];
  hull(still);
  yield;
  roof(still, ROOF, 12);
  yield;
  roof(still, HOOD, 6);
  const pods = rings();
  gates(still);
  yield;
  skis(still);
  sternWall(still, sternLine(), RAMP.z, MOUTH, H.lacquer);
  mouthFrame(still, RAMP.z + 0.03, H.red, H.gold, 0.18);
  // The gable: a lacquer wall between the slopes, the emblem on it.
  const gable: [number, number][] = [
    [-1.4, 3.1],
    [1.4, 3.1],
    [1.2, 3.38],
    [0.6, 3.66],
    [0, 4.0],
    [-0.6, 3.66],
    [-1.2, 3.38],
  ];
  sternWall(still, gable, RAMP.z + 0.02, [0, 0], H.lacquer);
  // The fore gable's boards, over the hood.
  const boards = [
    [-1.45, 3.0],
    [-1.15, 3.42],
    [-0.6, 3.68],
    [0, 4.08],
    [0.6, 3.68],
    [1.15, 3.42],
    [1.45, 3.0],
  ];
  piece(
    still,
    boards.map(([x, y]): Vec3 => [x, y, -2.85]),
    [0, 0, -1],
    [...H.red.rgb],
  );
  crest(still, ROLE.NINJA, [0, 3.45, RAMP.z + 0.04], [1, 0, 0], [0, 1, 0], 0.27);
  paired(still, o => {
    lantern(o, [1.72, 2.86, 5]);
    beam(
      o,
      [
        [1.44, 3.13, 4.66],
        [1.2, 3.13, 4.68],
        [0, 3.13, 4.68],
      ],
      [0.06, 0.1],
      H.gold,
    );
  });
  cabin(still, {
    floor: H.straw,
    wall: toned(H.timber, 1.25),
    rib: H.red,
    seat: H.timber,
    strap: H.ivory,
    frame: H.gold,
    door: H.ivory,
    lamp: [1.75, 1.05, 0.48],
    bays: 5,
    more: hold,
  });
  const lights: number[] = [];
  paired(lights, o => {
    for (const z of [-2.9, 3.55]) {
      block(o, [4.36, 3.5, z], [0.06, 0.07, 0.06], { rgb: [2, 0.5, 0.2], l: -2 }, 0.02);
    }
  });
  return { still, pods, ramp: ramp(), rotor: rotor(), rotors: rotors(), lights };
}
