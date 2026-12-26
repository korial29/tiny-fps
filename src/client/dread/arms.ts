// The Dreadnought's shoulders under their guards, and the rotary gun that is its right arm.
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { armour, hideOf, hull, layOn } from './barrel';
import type { Barrel } from './barrel';
import { bar, drum, hose, mirrored } from './forge';
import { by, limb, sized, twin } from './bench';
import type { Build } from './bench';
import { BARREL_R, JOINT as J, JOINTS } from './data/joints';
import { BARRELS, DRUM, GUNARM, PAULDRON, UPPER } from './data/limbs';
import { COBALT, GUNMETAL, IRON, SLATE, RUBBER, STEEL } from './data/paint';
import { coat, metal } from './paint';
import { bars, hazard, star } from './marks';
import { studs } from './hull';

const AT = JOINTS.map(j => j.at);
const guard: Barrel = {
  ...PAULDRON,
  at: [...PAULDRON.at] as Vec3,
  dir: [0, 1, 0],
  front: [0, 0, -1],
};

/** What both shoulders have: the ball, the upper arm, the guard. */
const shoulder: Build = b => {
  const o = b.on(J.SHOULDER_R);
  const c = AT[J.SHOULDER_R];
  drum(
    o,
    [0.9, c[1], c[2]],
    [1, 0, 0],
    [
      [0.23, 0],
      [0.27, 0.05],
      [0.27, 0.3],
      [0.2, 0.36],
    ],
    by(b, 6, 11, 20),
    metal(GUNMETAL, b, true),
  );
  const arm = limb(UPPER, c, AT[J.ELBOW_R], [0, 0, -1]);
  hull(o, arm, by(b, 7, 12, 20), by(b, 2, 4, 8), metal(IRON, b));
  UPPER.plates
    .slice(0, b.q)
    .forEach(p => armour(o, hideOf(arm), p.at, sized(b, p.thick), coat(SLATE, b, 2)));
  const hide = hideOf(guard);
  PAULDRON.plates.forEach(({ at, thick, dark }, i) => {
    // It turns half round the shoulder: short steps, however far off.
    const size = sized(b, thick, true);
    armour(
      o,
      hide,
      at,
      { ...size, step: Math.min(size.step, 0.27) },
      coat(dark ? SLATE : COBALT, b, 1 + i),
    );
    if (b.q > 1 && !i) {
      studs(o, hide, at, thick, metal(STEEL, b));
    }
  });
  if (b.q) {
    hazard(o, layOn(hide, 90, 2.55), 0.8, 0.09, 6, 0.074, b);
  }
};
export const shoulders: Build = b => {
  twin(shoulder, [[J.SHOULDER_R, J.SHOULDER_L]])(b);
  const [deg, t, r] = PAULDRON.crest;
  const lay = layOn(hideOf(guard), deg, t);
  bars(b.on(J.SHOULDER_R), lay, 2, 0.06, 0.24, 0.094, b);
  // The star laid on the left one: on the right one's place, then across with its own left kept.
  const crest: number[] = [];
  star(crest, (u, v, h) => lay(-u, v, h), r, 0.094, b);
  mirrored(crest).forEach(v => b.on(J.SHOULDER_L).push(v));
};

export const gun: Build = b => {
  const [o, e] = [b.on(J.ELBOW_R), AT[J.ELBOW_R]];
  const n = by(b, 6, 11, 20);
  const [x, y, z] = AT[J.SPIN];
  const body = limb(GUNARM, [x, y, GUNARM.back], [x, y, 0], [0, 1, 0]);
  hull(o, body, by(b, 9, 16, 26), by(b, 3, 6, 10), metal(IRON, b));
  const hide = hideOf(body);
  GUNARM.plates.forEach(({ at, thick, dark }, i) => {
    armour(o, hide, at, sized(b, thick), coat(dark ? SLATE : COBALT, b, 3 + i));
    if (b.q > 1 && !i) {
      studs(o, hide, at, thick, metal(STEEL, b));
    }
  });
  if (b.q) {
    hazard(o, layOn(hide, 0, 0.82), 0.26, 0.09, 3, 0.074, b);
  }
  drum(
    o,
    [e[0] - 0.24, e[1], e[2]],
    [1, 0, 0],
    [
      [0.15, 0],
      [0.18, 0.03],
      [0.18, 0.45],
      [0.15, 0.48],
    ],
    n,
    metal(GUNMETAL, b, true),
  );
  // The shroud the barrels turn in.
  drum(
    o,
    [x, y, z + 0.06],
    [0, 0, -1],
    [
      [0.24, 0],
      [0.25, 0.03],
      [0.25, 0.1],
      [0.22, 0.12],
      [0.2, 0.12],
      [0.19, 0.06],
    ],
    n,
    metal(STEEL, b, true),
    [0, 1],
  );
  // The belt's drum under it, and the chute from it.
  const { at, r, wide } = DRUM;
  drum(
    o,
    [at[0] - wide, at[1], at[2]],
    [1, 0, 0],
    [
      [r * 0.8, 0],
      [r, 0.03],
      [r, 0.09],
      [r * 0.95, 0.1],
      [r * 0.95, 2 * wide - 0.1],
      [r, 2 * wide - 0.09],
      [r, 2 * wide - 0.03],
      [r * 0.8, 2 * wide],
    ],
    by(b, 8, 16, 26),
    coat(SLATE, b, 6),
  );
  if (b.q) {
    drum(
      o,
      [at[0] + wide - 0.01, at[1], at[2]],
      [1, 0, 0],
      [
        [r * 0.45, 0],
        [r * 0.45, 0.03],
        [r * 0.3, 0.045],
      ],
      n,
      metal(STEEL, b, true),
      [0, 1],
    );
  }
  const links = by(b, 3, 6, 11);
  for (let i = 0; i < links; i++) {
    const k = (i + 0.5) / links;
    const a = k * 1.9;
    const p: Vec3 = [
      at[0],
      at[1] - 0.02 + 0.22 * Math.sin(a * 0.75) - 0.02,
      at[2] - 0.18 - 0.5 * k,
    ];
    bar(
      o,
      p,
      [0, 0.4 - 0.5 * k, -1],
      [0, 1, 0],
      [
        [0.12, 0.045, 0],
        [0.12, 0.045, (0.46 / links) * 1.02],
      ],
      0.012,
      metal(i & 1 ? STEEL : GUNMETAL, b),
    );
  }

  const s = b.on(J.SPIN);
  const { r: thin, long, clamps, shaft, n: six } = BARRELS;
  drum(
    s,
    [x, y, z + 0.05],
    [0, 0, -1],
    [
      [shaft, 0],
      [shaft, long * 0.88],
      [shaft * 0.5, long * 0.94],
    ],
    by(b, 6, 10, 16),
    metal(IRON, b),
  );
  for (let i = 0; i < six; i++) {
    const a = (i * TAU) / six;
    const p: Vec3 = [x + BARREL_R * Math.sin(a), y + BARREL_R * Math.cos(a), z + 0.03];
    const end = long + 0.03;
    drum(
      s,
      p,
      [0, 0, -1],
      [
        [thin, 0],
        [thin, end - 0.17],
        [thin * 1.22, end - 0.15],
        [thin * 1.22, end],
        [thin * 0.72, end],
        ...(b.q ? [[thin * 0.66, end - 0.08] as const] : []),
      ],
      by(b, 4, 6, 11),
      metal(GUNMETAL, b, true),
      [0, 1],
    );
  }
  for (const l of clamps) {
    const w = BARREL_R + thin * 0.75;
    drum(
      s,
      [x, y, z - l],
      [0, 0, -1],
      [
        [w * 0.95, 0],
        [w * 1.02, 0.015],
        [w * 1.02, 0.055],
        [w * 0.95, 0.07],
      ],
      n,
      metal(STEEL, b, true),
    );
  }
  if (b.q) {
    const side = e[0] + 0.28;
    hose(
      o,
      [
        [side, 2.12, 0.42],
        [side + 0.1, 2.0, 0.3],
        [side + 0.1, 1.86, 0.1],
        [side - 0.02, 1.76, -0.1],
      ],
      0.032,
      by(b, 4, 6, 9),
      by(b, 6, 10, 24),
      metal(RUBBER, b),
    );
  }
};
