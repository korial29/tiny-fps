// The Dreadnought's left arm: the crushing fist and its three fingers.
import type { Vec3 } from '../mesh';
import { armour, hideOf, hull, layOn } from './barrel';
import { block, drum, loft } from './forge';
import { by, limb, sized } from './bench';
import type { Bench, Build } from './bench';
import { BEND, FINGERS, JOINT as J, JOINTS, REACH, ROOT, inFist } from './data/joints';
import { CLAW, FISTARM, PALM } from './data/limbs';
import { COBALT, GUNMETAL, IRON, SLATE, STEEL } from './data/paint';
import { coat, metal } from './paint';
import { hazard } from './marks';
import { studs } from './hull';

const AT = JOINTS.map(j => j.at);
/** A piece along the fist's finger `deg`, on the numbers `rows`: out of the axis, along it, half width and half thickness. */
const phalanx = (
  o: number[],
  deg: number,
  rows: readonly (readonly [number, number, number, number])[],
  ink: ReturnType<typeof metal>,
) => {
  const side = JOINTS[J.FINGER_A + 2 * FINGERS.indexOf(deg as 0)].hinge!;
  loft(
    o,
    rows.map(([r, l, w, h], i) => {
      const [p, q] = [rows[Math.max(i - 1, 0)], rows[Math.min(i + 1, rows.length - 1)]];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      // Square to its way, in the plane of the finger.
      const [nr, nl] = [(q[1] - p[1]) / d, -(q[0] - p[0]) / d];
      return block(w, h, Math.min(w, h) * 0.45, ink.q).map(([u, v]) => {
        const m = inFist([r + nr * v, l + nl * v], deg);
        return [m[0] + side[0] * u, m[1] + side[1] * u, m[2] + side[2] * u] as Vec3;
      });
    }),
    ink,
  );
};
/** The knuckle of a finger, across it. */
const knuckle = (b: Bench, o: number[], j: number, r: number, w: number) => {
  if (!b.q) {
    return;
  }
  const { at, hinge } = JOINTS[j];
  const h = hinge!;
  drum(
    o,
    [at[0] - h[0] * w, at[1] - h[1] * w, at[2] - h[2] * w],
    h,
    [
      [r * 0.8, 0],
      [r, 0.02],
      [r, 2 * w - 0.02],
      [r * 0.8, 2 * w],
    ],
    by(b, 6, 8, 12),
    metal(STEEL, b, true),
  );
};

export const fist: Build = b => {
  const [o, e, w] = [b.on(J.ELBOW_L), AT[J.ELBOW_L], AT[J.WRIST]];
  const n = by(b, 6, 11, 20);
  const body = limb(FISTARM, e, w, [0, 0.468, -0.884]);
  hull(o, body, by(b, 9, 16, 26), by(b, 3, 6, 10), metal(IRON, b));
  const hide = hideOf(body);
  FISTARM.plates.slice(0, by(b, 2, 4, 4)).forEach(({ at, thick, dark }, i) => {
    armour(o, hide, at, sized(b, thick), coat(dark ? SLATE : COBALT, b, 3 + i));
    if (b.q > 1 && !i) {
      studs(o, hide, at, thick, metal(STEEL, b));
    }
  });
  if (b.q) {
    hazard(o, layOn(hide, 0, 0.52), 0.34, 0.1, 4, 0.084, b);
  }
  drum(
    o,
    [e[0] - 0.27, e[1], e[2]],
    [1, 0, 0],
    [
      [0.15, 0],
      [0.18, 0.03],
      [0.18, 0.51],
      [0.15, 0.54],
    ],
    n,
    metal(GUNMETAL, b, true),
  );
  drum(
    o,
    w,
    REACH,
    [
      [0.24, -0.1],
      [0.25, -0.07],
      [0.25, -0.03],
      [0.2, -0.01],
    ],
    n,
    metal(STEEL, b, true),
  );

  const p = b.on(J.WRIST);
  drum(p, w, REACH, PALM, n, metal(GUNMETAL, b, true));
  drum(
    p,
    w,
    REACH,
    [
      [0.31, 0.12],
      [0.34, 0.15],
      [0.34, 0.23],
      [0.31, 0.26],
    ],
    n,
    coat(COBALT, b, 5),
  );
  // The pad the fingers crush against.
  drum(
    p,
    w,
    REACH,
    [
      [0.13, 0.34],
      [0.13, 0.38],
      [0.09, 0.4],
    ],
    n,
    metal(STEEL, b),
    [0, 1],
  );
  FINGERS.forEach((deg, i) => {
    const [f, t] = [J.FINGER_A + 2 * i, J.TIP_A + 2 * i];
    // The lug on the palm, the first piece, the claw.
    phalanx(
      p,
      deg,
      [
        [0.2, 0.1, 0.14, 0.07],
        [0.24, 0.22, 0.13, 0.09],
      ],
      metal(IRON, b),
    );
    knuckle(b, b.on(f), f, 0.085, 0.14);
    const [r0, l0] = ROOT;
    const [r1, l1] = BEND;
    phalanx(
      b.on(f),
      deg,
      [
        [r0, l0, 0.095, 0.07],
        [r0 + 0.05, l0 + 0.07, 0.11, 0.09],
        [r1, l1, 0.1, 0.07],
      ],
      metal(IRON, b),
    );
    phalanx(
      b.on(f),
      deg,
      [
        [r0 + 0.11, l0 + 0.02, 0.09, 0.03],
        [r0 + 0.135, l0 + 0.06, 0.115, 0.045],
        [r1 + 0.075, l1 - 0.06, 0.11, 0.045],
        [r1 + 0.085, l1, 0.08, 0.025],
      ],
      coat(COBALT, b, 7 + i),
    );
    knuckle(b, b.on(t), t, 0.085, 0.13);
    phalanx(b.on(t), deg, b.q ? CLAW : [CLAW[0], CLAW[2], CLAW[4]], metal(STEEL, b, true));
    phalanx(
      b.on(t),
      deg,
      [
        [0.45, 0.55, 0.085, 0.025],
        [0.46, 0.62, 0.11, 0.04],
        [0.42, 0.78, 0.1, 0.035],
        [0.34, 0.88, 0.07, 0.015],
      ],
      coat(SLATE, b, 7 + i),
    );
  });
};
