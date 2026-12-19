// The scorch, soot and crumble of a damaged vehicle (wreck.ts char) as drawn: a float32 hash of the
// rover's and the ship's vertices over their health and wreck states and levels of detail.
import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { VEHICLE } from '../../shared/constants/core';
import { ROVER } from '../../shared/rover/constants';
import { SHIP } from '../../shared/ship/constants';
import { NOBODY, TEX } from '../../shared/types';
import type { Rover } from '../../shared/types';
import { build } from '../../shared/world';
import { craft } from '../craft/assembly';
import { rover } from '../rover/draw';

const flat = build({
  brushes: [{ min: [-100, -5, -100], max: [100, 0, 100], top: TEX.STONE, side: TEX.STONE }],
  teams: duo([[0, 0, 0, 0]]),
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
const TEAM = [0.9, 0.2, 0.1];
const state = (o: Partial<Rover>): Rover => ({
  x: 0,
  y: o.ship ? SHIP.DROP : ROVER.WR + ROVER.L0 - 0.08,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: 0.4,
  pitch: 0,
  roll: 0,
  wy: 0,
  wp: 0,
  wr: 0,
  steer: 0,
  driver: NOBODY,
  rider: NOBODY,
  hp: VEHICLE.HP,
  wreck: 0,
  ...o,
});
/** FNV-1a over the float32 bytes: the GPU reads float32, and doubles differ in their last bits across platforms. */
const fnv = (a: number[]) => {
  const b = new Uint8Array(Float32Array.from(a).buffer);
  let h = 0x811c9dc5;
  for (let i = 0; i < b.length; i++) {
    h = Math.imul(h ^ b[i], 0x01000193);
  }
  return h >>> 0;
};
const STATES: Partial<Rover>[] = [
  {},
  { hp: VEHICLE.HP * 0.7 },
  { hp: VEHICLE.HP * 0.4 },
  { hp: 1 },
  { hp: 0, wreck: 5 },
  { hp: 0, wreck: VEHICLE.FADE },
  { hp: 0, wreck: Math.floor(VEHICLE.FADE / 2) },
  { wreck: -10 },
];

describe('a damaged vehicle drawn', () => {
  it('keeps its vertices through the health and wreck states and levels of detail', () => {
    const hashes: number[] = [];
    for (const ship of [false, true]) {
      for (const lod of [0, 1, 2]) {
        for (const s of STATES) {
          const out: number[] = [];
          const r = state({ ...s, ship, nades: ship ? 0 : undefined });
          if (ship) {
            craft(out, r, TEAM, 0.5, lod, 1);
          } else {
            rover(out, r, flat, 0, TEAM, lod, 1);
          }
          hashes.push(fnv(out));
        }
      }
    }
    // Taken from master's build before the speed-up (3326bf9d).
    expect(hashes).toEqual([
      2435892090, 2611190133, 1135352056, 1021271951, 562732486, 708525786, 3938558716, 840862757,
      2421338512, 4191913465, 1561858246, 2858832794, 1600116302, 4163085719, 2855434407, 262579389,
      244035336, 249326293, 464087614, 4135973470, 1141480595, 3836200006, 3649117118, 1327648487,
      2145439828, 1410563644, 3827967661, 4071352297, 1574404786, 2167381991, 581588971, 1091051707,
      1308994455, 1150074987, 2123620644, 33626204, 4157320778, 3853700796, 3813182653, 3126761188,
      578030482, 2119832595, 2755573328, 780943106, 858162790, 2119396282, 3433045328, 1031513273,
    ]);
  });
});
