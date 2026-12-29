// A pinch of dust and small stones from under the xenomorph that is about to drop on him (xeno/hang/dive.ts), for as
// long as it warns: what he sees of it when he does not look up. No DOM, no GL.
import { ALOFT } from '../../shared/caves/data';
import { CEILING } from '../../shared/constants/health';
import { lcg } from '../../shared/maths/rng';
import type { PlayerState } from '../../shared/types';
import { SIDE } from '../../shared/types';
import { basis, dress, place, smooth } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { diveOf } from '../xeno/hang/dive';
import { BROKEN, DUST, FLOOR, FROM, LOOSE, SPURTS, STONES } from './grit.data';

const STILL: Vec3 = [0, 0, 0];
const UPRIGHT: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** Smoke, layer -3, its thickness in green (vehicle/dust.ts). */
const PUFF = dress(
  smooth(
    [
      [0, -1],
      [0.8, -0.55],
      [0.8, 0.55],
      [0, 1],
    ],
    6,
  ),
  [0.4, 0.42, 0.41],
);
for (let i = 8; i < PUFF.length; i += 10) {
  PUFF[i] = -3;
}
const STONE = dress(
  smooth(
    [
      [0, -0.8],
      [1, 0.1],
      [0, 0.7],
    ],
    5,
  ),
  [1, 1, 1],
);

interface Bit {
  p: Vec3;
  v: Vec3;
  age: number;
  k: readonly number[];
  stone: boolean;
}

export interface Grit {
  /** Moves what falls by `dt` and lets more go from under whom of `others` is about to drop, then draws it. */
  draw(show: { v: Out; eye: Vec3; dt: number; others?: readonly PlayerState[] }): void;
  /** What is falling. */
  readonly count: number;
}

export const createGrit = (): Grit => {
  const rnd = lcg(11);
  let bits: Bit[] = [];
  /** Who warned at the last frame, for how long it has, and what is owed of each kind. */
  let [who, warned] = [-1, 0];
  const owed = [0, 0];
  const loosen = (p: PlayerState, stone: boolean) => {
    const [r, , f] = basis(p.yaw, 0);
    const along = (rnd() < 0.5 ? FROM.long[0] : -FROM.long[1]) * (0.7 + 0.5 * rnd());
    const side = (rnd() < 0.5 ? -1 : 1) * FROM.side * (0.6 + 0.7 * rnd());
    const up = p.wall === SIDE.CEILING ? CEILING.H - 0.04 : 0.6;
    const k = [rnd(), rnd(), rnd()];
    bits.push({
      p: [p.x + r[0] * side + f[0] * along, p.y + up, p.z + r[2] * side + f[2] * along],
      v: [
        STONES.aside * (2 * rnd() - 1),
        stone ? -0.6 * rnd() : -(DUST.sinks[0] + DUST.sinks[1] * k[0]),
        STONES.aside * (2 * rnd() - 1),
      ],
      age: 0,
      k,
      stone,
    });
  };
  return {
    draw({ v, eye, dt, others = [] }) {
      const by = others.find(p => diveOf(p.id) > 0);
      if (!by && !bits.length) {
        who = -1;
        return;
      }
      if (by) {
        const first = by.id !== who;
        [who, warned] = [by.id, first ? 0 : warned + dt];
        const spurt = Math.sin(3.14 * SPURTS.rate * warned + 1.3 * Math.sin(4.1 * warned)) ** 2;
        const much = SPURTS.least + (1 - SPURTS.least) * spurt;
        // The most as it is about to let go.
        const near = 1.3 - 0.6 * (diveOf(by.id) / ALOFT.WARN);
        [LOOSE.stones, LOOSE.dust].forEach(([once, rate], i) => {
          owed[i] = first ? once : owed[i] + 1.6 * rate * much * near * dt;
          for (; owed[i] >= 1; owed[i]--) {
            loosen(by, !i);
          }
        });
      } else {
        who = -1;
      }
      const floor = eye[1] - FLOOR;
      for (const b of bits) {
        b.age += dt;
        if (b.stone) {
          b.v[1] -= 9.8 * dt;
        } else {
          b.v = [b.v[0] * (1 - 2 * dt), b.v[1] * (1 - 0.9 * dt), b.v[2] * (1 - 2 * dt)];
        }
        b.p = b.p.map((x, i) => x + b.v[i] * dt) as Vec3;
      }
      bits = bits.filter(b => b.age < (b.stone ? STONES.lasts : DUST.lasts) && b.p[1] > floor);
      for (const { p, v: way, age, k, stone } of bits) {
        if (stone) {
          const r = STONES.r[0] + (STONES.r[1] - STONES.r[0]) * k[0] ** 2;
          const a = 6.283 * STONES.spins * (0.4 + k[1]) * age;
          // Drawn out a little along its fall, as the eye has it.
          const long = 1 + 0.12 * Math.min(8, Math.abs(way[1]));
          place(
            v,
            STONE,
            p,
            basis(a + 6 * k[2], 0.3 * a),
            STILL,
            [r, r * long, r * 0.8],
            BROKEN[Math.floor(3 * k[2]) % 3],
          );
          continue;
        }
        const u = age / DUST.lasts;
        const r = DUST.r * (0.7 + 0.6 * k[1]) + DUST.swells * u * (0.6 + 0.8 * k[2]);
        const thick = DUST.thick * Math.min(1, 8 * u) * (1 - u) ** 1.5;
        const [grey, blue] = DUST.tint;
        place(v, PUFF, p, UPRIGHT, STILL, [r, 1.7 * r, r], [grey, thick, blue]);
      }
    },
    get count() {
      return bits.length;
    },
  };
};
