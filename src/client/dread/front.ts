// The Dreadnought's front plates, which tear off before CORE, and what is under them.
import type { Vec3 } from '../mesh';
import { armour, hideOf, layOn } from './barrel';
import { hose } from './forge';
import type { Outline } from './forge';
import { by, sized } from './bench';
import type { Build } from './bench';
import { JOINT as J } from './data/joints';
import { FRONT, HULL, STUBS } from './data/hull';
import { COBALT, GUNMETAL, RED, RUBBER, STEEL } from './data/paint';
import { coat, metal } from './paint';
import { bars, hazard, star } from './marks';
import { studs } from './hull';

const skin = hideOf(HULL);
/** A front plate, whole or as it comes off. */
export const breast = (b: Parameters<Build>[0], i: number, out: number[], back = false) => {
  const { at, thick } = FRONT[i];
  // Finer than the rest far off: it is what faces the player.
  const size = sized(b, thick, back);
  armour(out, skin, at, b.q > 1 ? size : { ...size, step: 0.2, rings: 2 }, coat(COBALT, b, 1 + i));
  const lift = thick + 0.004;
  if (i === 1) {
    star(out, layOn(skin, -26, 2.74), 0.16, lift, b);
  }
  if (!b.q) {
    return;
  }
  if (i === 2) {
    hazard(out, layOn(skin, 0, 2.18), 0.72, 0.1, 6, lift, b);
  } else if (i === 0) {
    bars(out, layOn(skin, 26, 2.72), 3, 0.05, 0.2, lift, b);
  }
  if (b.q > 1) {
    studs(out, skin, at, thick, metal(STEEL, b));
  }
};
export const front: Build = b => FRONT.forEach((_, i) => breast(b, i, b.on(J.HULL)));

/** What the torn plates leave on it. */
export const stubs: Build = b => {
  const o = b.on(J.HULL);
  for (const q of STUBS) {
    armour(
      o,
      skin,
      q,
      { ...sized(b, 0.1), rings: 1, step: by(b, 0.7, 0.3, 0.16) },
      coat(COBALT, b, 2),
    );
  }
  if (b.q) {
    // The frames the plates were bolted to, bare now.
    for (const t of by(b, [2.6], [2.48, 2.7], [2.36, 2.5, 2.68, 2.82])) {
      for (const s of [1, -1]) {
        const q: Outline = [
          [27 * s, t],
          [49 * s, t],
          [49 * s, t + 0.05],
          [27 * s, t + 0.05],
        ];
        armour(o, skin, q, { ...sized(b, 0.045), rings: 1 }, metal(GUNMETAL, b, true));
      }
    }
    // Torn cables out of the hollow's rim.
    const ends: Vec3[][] = [
      [
        [0.36, 2.46, -0.7],
        [0.4, 2.36, -0.92],
        [0.37, 2.2, -0.96],
        [0.4, 2.06, -0.9],
      ],
      [
        [-0.3, 2.36, -0.74],
        [-0.33, 2.28, -0.95],
        [-0.27, 2.12, -0.97],
        [-0.3, 1.99, -0.99],
      ],
      [
        [-0.38, 2.84, -0.68],
        [-0.45, 2.82, -0.86],
        [-0.47, 2.68, -0.9],
        [-0.44, 2.58, -0.88],
      ],
      [
        [0.18, 2.24, -0.8],
        [0.19, 2.16, -0.95],
        [0.15, 2.06, -0.96],
        [0.17, 1.98, -0.92],
      ],
    ];
    ends.forEach((p, i) =>
      hose(
        o,
        p,
        i & 1 ? 0.02 : 0.03,
        by(b, 4, 4, 6),
        by(b, 4, 6, 10),
        metal(i & 1 ? RED : RUBBER, b),
      ),
    );
  }
};
