// A leg of the Dreadnought: the thigh and its hip disc, the shin behind its plate, the splayed foot.
import type { Vec3 } from '../mesh';
import { armour, hideOf, hull, layOn } from './barrel';
import { bar, block, bolts, drum, loft } from './forge';
import type { Ink } from './forge';
import { by, limb, sized, twin } from './bench';
import type { Build } from './bench';
import { JOINT as J, JOINTS } from './data/joints';
import { ANKLE, HUB, KNEE, SHIN, THIGH, TOE } from './data/limbs';
import { COBALT, GUNMETAL, IRON, SLATE, STEEL } from './data/paint';
import { coat, metal } from './paint';
import { hazard } from './marks';
import { studs } from './hull';

const [HIP, KNEES, FOOT] = [J.HIP_R, J.KNEE_R, J.ANKLE_R].map(j => JOINTS[j].at);

/** An axle across x at `c`: its bearing, and the caps out of its ends. */
const axle = (
  o: number[],
  c: Vec3,
  [r, w]: readonly [number, number],
  [r2, w2]: readonly [number, number],
  n: number,
  a: Ink,
  z: Ink,
) => {
  drum(
    o,
    [c[0] - w, c[1], c[2]],
    [1, 0, 0],
    [
      [r * 0.86, 0],
      [r, r * 0.14],
      [r, 2 * w - r * 0.14],
      [r * 0.86, 2 * w],
    ],
    n,
    a,
  );
  if (!a.q) {
    return;
  }
  drum(
    o,
    [c[0] - w2, c[1], c[2]],
    [1, 0, 0],
    [
      [r2 * 0.8, 0],
      [r2, 0.02],
      [r2, 2 * w2 - 0.02],
      [r2 * 0.8, 2 * w2],
    ],
    n,
    z,
  );
};

/** A piece of the foot going out along `deg` (0 ahead): rows of metres out, half width, bottom and top. */
const wedge = (
  o: number[],
  deg: number,
  rows: readonly (readonly [number, number, number, number])[],
  k: number,
  cut: number,
  ink: Ink,
) => {
  const a = (deg * Math.PI) / 180;
  const [s, c] = [Math.sin(a), -Math.cos(a)];
  loft(
    o,
    (ink.q ? rows : [rows[0], rows[rows.length - 1]]).map(([l, w, lo, hi]) =>
      block(w, (hi - lo) / 2, Math.min(cut, (hi - lo) * 0.4), ink.q).map(([u, v]): Vec3 => [
        FOOT[0] + s * l * k - c * u,
        (lo + hi) / 2 + v,
        FOOT[2] - 0.06 + c * l * k + s * u,
      ]),
    ),
    ink,
  );
};

const leg: Build = b => {
  const n = by(b, 6, 10, 18);
  const [t, s, f] = [J.HIP_R, J.KNEE_R, J.ANKLE_R].map(j => b.on(j));
  const [steel, iron, gun] = [metal(STEEL, b, true), metal(IRON, b), metal(GUNMETAL, b, true)];
  (
    [
      [t, THIGH, HIP, KNEES],
      [s, SHIN, KNEES, FOOT],
    ] as const
  ).forEach(([o, l, from, to]) => {
    // Its 0 degrees ahead, square to the bone.
    const body = limb(l, from, to, to[2] > from[2] ? [0, 0.6, -0.8] : [0, -0.5, -0.86]);
    hull(o, body, n, by(b, 3, 5, 9), iron);
    const hide = hideOf(body);
    // Far off the shin's calf plates are lost in its shade.
    l.plates.slice(0, by(b, 2, 4, 4)).forEach(({ at, thick, dark }, i) => {
      armour(o, hide, at, sized(b, thick), coat(dark ? SLATE : COBALT, b, 2 + i));
      if (b.q > 1 && !i) {
        studs(o, hide, at, thick, metal(STEEL, b));
      }
    });
    if (b.q && l === SHIN) {
      hazard(o, layOn(hide, 0, 0.13), 0.24, 0.08, 3, 0.089, b);
    }
  });
  // The hip's disc on the outside.
  drum(
    t,
    [0.7, HIP[1], HIP[2]],
    [1, 0, 0],
    [
      [0.27, 0],
      [0.28, 0.06],
      [0.25, 0.1],
      [0.17, 0.1],
      [0.15, 0.07],
    ],
    by(b, 8, 14, 24),
    coat(COBALT, b, 5),
    [0, 1],
  );
  if (b.q) {
    drum(
      t,
      [0.76, HIP[1], HIP[2]],
      [1, 0, 0],
      [
        [0.1, 0],
        [0.1, 0.05],
        [0.07, 0.07],
      ],
      n,
      steel,
      [0, 1],
    );
  }
  axle(s, KNEES, KNEE.axle, KNEE.hub, n, gun, steel);
  axle(f, FOOT, ANKLE.axle, ANKLE.hub, n, gun, steel);
  if (b.q > 1) {
    const ring = Array.from(
      { length: 8 },
      (_, i) => [0.215 * Math.cos((i * Math.PI) / 4), 0.215 * Math.sin((i * Math.PI) / 4)] as const,
    );
    bolts(t, (u, v, h) => [0.8 + h, HIP[1] + v, HIP[2] + u], ring, 0.018, 0, metal(STEEL, b));
  }
  // The spur over the knee's back.
  bar(
    s,
    [KNEES[0], KNEES[1] - 0.02, KNEES[2] + 0.12],
    [0, 0.42, 0.9],
    [0, 0.9, -0.42],
    [
      [0.2, 0.13, 0],
      [0.19, 0.12, 0.08],
      [0.13, 0.07, 0.17],
      [0.06, 0.03, 0.23],
    ],
    0.05,
    coat(COBALT, b, 6),
    [0, 1],
  );
  // The foot: its hub, the ankle's fork, the toes and the heel, each with a guard and a claw.
  drum(f, [FOOT[0], 0, FOOT[2] - 0.06], [0, 1, 0], HUB, n, iron);
  for (const x of [1, -1]) {
    bar(
      f,
      [FOOT[0] + x * 0.215, 0.2, FOOT[2] - 0.02],
      [0, 1, 0.12],
      [1, 0, 0],
      [
        [0.13, 0.035, 0],
        [0.12, 0.04, 0.1],
        [0.07, 0.035, 0.24],
      ],
      0.02,
      coat(SLATE, b, 3),
    );
  }
  for (const deg of [...TOE.turns, TOE.heel]) {
    const k = deg === TOE.heel ? TOE.short : 1;
    // Far off the guard is the toe's own colour.
    wedge(f, deg, TOE.rows, k, 0.04, b.q ? iron : coat(COBALT, b, 4));
    // Far off the heel has none.
    if (b.q || k === 1) {
      wedge(f, deg, TOE.claw, k, 0.03, metal(STEEL, b, true));
    }
    if (b.q) {
      wedge(f, deg, TOE.guard, k, 0.035, coat(COBALT, b, 4 + deg));
    }
  }
};
export const legs: Build = twin(leg, [
  [J.HIP_R, J.HIP_L],
  [J.KNEE_R, J.KNEE_L],
  [J.ANKLE_R, J.ANKLE_L],
]);
