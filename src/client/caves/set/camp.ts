// The lost squad's camp in the nest: their beds round a dead fire, their packs, the wireless still on, the lamp that
// went out. All of it under a knee: nothing here stops a shot or hides a spider.
import { spanAt } from '../../../shared/caves/layout';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { frame, rod, slab } from '../../yard/kit';
import { PIECE } from '../rock/data';
import { glowing, lump, matt, rocky, turned } from '../dress/shapes';
import type { Spot } from '../dress/spot';
import type { Tint } from '../data';
import { CAMP } from './data';

type SpotAt = (p: Vec3, up: Vec3, l: number, seed: number) => Spot;

export const camp = (spot: SpotAt) => {
  const s = spot(CAMP.at, [0, 1, 0], 1.3, 8700);
  const whole = frame(CAMP.at, CAMP.yaw);
  /** A place of the camp, on the floor there, and what stands on it turned by `yaw`. */
  const put = (x: number, z: number, yaw: number) => {
    const p = whole([x, 0, z]);
    return frame([p[0], (spanAt(p[0], CAMP.at[1] + 1, p[2])?.[0] ?? CAMP.at[1]) + 0.01, p[2]], yaw);
  };
  /** Draws with the kit, then in the stone's program, which gives a tint its colour under the glows too. */
  const made = (
    tint: Tint,
    k: number,
    draw: (ink: { out: number[]; tex: number; w: number }) => void,
  ) => {
    const from = s.big.length;
    draw({ out: s.big, tex: TEX.ROCK, w: 2 * s.slot(tint) + k });
    for (let i = from; i < s.big.length; i += 10) {
      [s.big[i + 6], s.big[i + 7]] = [0, PIECE];
    }
  };
  // Three beds round the fire, one thrown over, each with its roll.
  for (const [x, z, yaw, tint] of [
    [-1.5, -0.3, 0.2, 'cloth'],
    [0.1, 1, 1.75, 'film'],
    [1.6, 0.1, -0.5, 'cloth'],
  ] as const) {
    const to = put(x, z, yaw);
    made(tint, 1.7, ink => {
      slab({ ...ink, to }, [-0.34, 0, -0.95], [0.34, 0.07, 0.95], 0.03);
      slab({ ...ink, to }, [-0.36, 0.06, -0.1], [0.35, 0.12, 0.97], 0.04);
      rod({ ...ink, to }, [-0.3, 0.13, -0.8], [0.3, 0.13, -0.8], 0.1, 9);
    });
  }
  // Their packs, straps and a roll on top.
  for (const [x, z, yaw] of [
    [-2.1, 0.9, 0.7],
    [0.9, 1.55, 2.6],
    [2.3, -0.5, -1.2],
  ]) {
    const to = put(x, z, yaw);
    made('cloth', 1.8, ink => {
      slab({ ...ink, to }, [-0.18, 0, -0.12], [0.18, 0.36, 0.12], 0.05);
      slab({ ...ink, to }, [-0.13, 0.04, 0.1], [0.13, 0.22, 0.2], 0.03);
    });
    made('film', 1.6, ink => rod({ ...ink, to }, [-0.24, 0.41, 0], [0.24, 0.41, 0], 0.07, 8));
    made('root', 1.6, ink => {
      for (const k of [-0.09, 0.09]) {
        slab({ ...ink, to }, [k - 0.015, 0.02, -0.135], [k + 0.015, 0.47, -0.115], 0.004);
      }
    });
  }
  // The fire: a ring of stones, charred ends.
  const fire = put(0.1, -0.25, 0);
  for (let i = 0; i < 9; i++) {
    const a = 0.7 * i + 0.2 * s.r(i);
    const at = fire([0.3 * Math.cos(a), 0, 0.3 * Math.sin(a)]);
    lump(s.big, at, [0, 1, 0], 0.075 + 0.04 * s.r(20 + i), rocky(s.slot('rock'), 1.2), s.r(30 + i));
  }
  made('dark', 0.5, ink => {
    for (let i = 0; i < 4; i++) {
      const a = 1.6 * i + 0.5;
      rod(
        { ...ink, to: fire },
        [0.24 * Math.cos(a), 0.02, 0.24 * Math.sin(a)],
        [-0.05 * Math.cos(a), 0.13, -0.05 * Math.sin(a)],
        0.026,
        6,
        0.02,
      );
    }
  });
  // The wireless, its lamp still on: nobody answers.
  const set = put(1, -1.05, 0.5);
  made('film', 1.5, ink => {
    slab({ ...ink, to: set }, [-0.2, 0, -0.1], [0.2, 0.26, 0.1], 0.02);
  });
  made('dark', 1.2, ink => {
    slab({ ...ink, to: set }, [-0.17, 0.04, -0.115], [0.05, 0.22, -0.095], 0.008);
    rod({ ...ink, to: set }, [0.15, 0.25, 0.05], [0.24, 1.15, 0.1], 0.008, 5, 0.004);
    rod({ ...ink, to: set }, [0.12, 0.17, -0.1], [0.12, 0.17, -0.13], 0.025, 8);
  });
  turned(
    s.big,
    [
      [set([0.12, 0.08, -0.1]), 0.02],
      [set([0.12, 0.08, -0.13]), 0],
    ],
    6,
    glowing([1.9, 0.2, 0.1], [1.9, 0.3, 0.2]),
  );
  // Two crates of rations, one open and fallen, tins about.
  const box = put(-0.9, -1.35, -0.25);
  made('root', 1.7, ink => {
    slab({ ...ink, to: box }, [-0.28, 0, -0.2], [0.28, 0.3, 0.2], 0.02);
    slab({ ...ink, to: put(-0.25, -1.5, 0.5) }, [-0.28, 0, -0.03], [0.28, 0.02, 0.2], 0.008);
  });
  made('dark', 1.3, ink => {
    for (const x of [-0.2, 0.2]) {
      slab({ ...ink, to: box }, [x - 0.02, -0.01, -0.21], [x + 0.02, 0.31, 0.21], 0.006);
    }
  });
  for (let i = 0; i < 5; i++) {
    const tin = put(-0.5 + 1.2 * s.r(40 + i), -0.9 - 0.5 * s.r(50 + i), 0);
    turned(
      s.out,
      [
        [tin([0, 0, 0]), 0.035],
        [tin([0, 0.09, 0]), 0.035],
        [tin([0, 0.092, 0]), 0],
      ],
      8,
      matt(s.slot('pale'), 0.7, TEX.STEEL),
    );
  }
  // The lamp on its three feet, knocked down.
  const lamp = put(-2.2, -0.9, 1.2);
  made('dark', 1.5, ink => {
    for (const x of [-0.25, 0, 0.25]) {
      rod({ ...ink, to: lamp }, [0, 0.12, 0.1], [x, 0.03, 0.95], 0.014, 5);
    }
    rod({ ...ink, to: lamp }, [0, 0.12, 0.1], [0, 0.13, -0.35], 0.02, 6);
    slab({ ...ink, to: lamp }, [-0.17, 0.02, -0.5], [0.17, 0.25, -0.36], 0.03);
  });
};
