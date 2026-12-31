// The man's cuts with a shape of their own (the user, 2026-12-31): the short crop and the full cut,
// after the woman's styles in SHELLS. The shaved head and the buzz are his painted scalp alone. A
// shell that sinks into the painted hair all round its edge, under solid locks (locks.ts) close up.
import { bell } from '../../shape/bell';
import { lerp } from '../../shape/vec';
import type { Vec3 } from '../../mesh';
import { TOP } from '../../skin/head';
import { FALL } from '../data';
import { curve, ease } from '../maths';
import type { Shell } from '../shells';
import {
  CROWN,
  FULL,
  FULL_HEM,
  LIGHT,
  LOCKS,
  MATTE,
  NAPE_IN,
  PART,
  RELIEF,
  SHORT,
  SHORT_HEM,
  UNDER,
} from './data';
import { locksOf } from './locks';
import type { Cut } from './locks';

/** How far off the skull `shape` stands at the height `y`, `over` its edge; `cs` the cosine from the front. */
const swell = (shape: typeof SHORT, y: number, over: number, cs: number) => {
  const behind = ease(0.2, -0.8, cs);
  const up = ease(
    lerp(shape.from[0], shape.from[1], behind),
    lerp(shape.to[0], shape.to[1], behind),
    y,
  );
  const body = shape.top * up + shape.ahead * ease(0.45, 0.95, cs) * ease(1.76, 1.785, y);
  // Behind, the painted nape bulges less than the skull it is laid on: deeper under it.
  return (
    shape.edge - NAPE_IN * behind * ease(0.032, 0.004, over) + body * ease(-0.002, shape.rise, over)
  );
};
const short: Cut = {
  low: a => curve(SHORT_HEM, Math.abs(a)),
  off: (a, y) => swell(SHORT, y, y - short.low(a), Math.cos(a)),
  // Forward over the top, down the sides and the back.
  way: ([x, y, z]) => {
    const top = ease(1.755, 1.785, y);
    return [2 * x * (1 - top), -1.2 * (1 - top), lerp(z > 0 ? 0.3 : -0.35, -1, top)];
  },
  size: LOCKS.SHORT,
};
const full: Cut = {
  low: a => curve(FULL_HEM, Math.abs(a)),
  off: (a, y, [x, , z]) => {
    const run = 1 - ease(PART.back[0], PART.back[1], z);
    const beyond = run * ease(PART.x, PART.x + PART.wide, x);
    return (
      swell(FULL, y, y - full.low(a), Math.cos(a)) * (1 - PART.flat * beyond) -
      PART.deep * run * ease(1.75, 1.77, y) * bell(x - PART.x, PART.wide)
    );
  },
  // Off the forehead, back and over to his left from the parting; down behind.
  way: ([x, y, z]) => {
    const behind = ease(0.015, 0.075, z);
    const top = ease(1.75, 1.785, y);
    const over = x > PART.x && z < PART.back[1] ? 0.25 : -0.75 * top;
    return [over * (1 - behind), -0.75 * (1 - top) - 1.2 * behind, 1 - 0.9 * behind];
  },
  size: LOCKS.FULL,
};

/** The shell under (or, further off, instead of) the locks of `cut`; `ridge` draws them on it. */
const shell = (cut: Cut, seed: number, ridge: Shell['ridge']): Shell => {
  const top = TOP - CROWN;
  return {
    low: cut.low,
    // The height its row `t` of the way down lies at (make()), and about where on the head.
    off: (a, t) => {
      const y = top + (cut.low(a) - top) * t ** FALL;
      const r = 0.085 * Math.sqrt(Math.max(1 - ((y - 1.71) / 0.093) ** 2, 0));
      const at: Vec3 = [Math.sin(a) * r, y, -Math.cos(a) * r * 1.15];
      return cut.off(a, y, at);
    },
    ridge,
    ...{ tip: 0, light: LIGHT, crown: CROWN, relief: RELIEF, under: UNDER, matte: MATTE },
    locks: () => locksOf(cut, seed),
  };
};

export const MEN: Shell[] = [
  // Tufts, no two alike.
  shell(short, 11, (a, t) =>
    Math.abs(Math.sin(a * 6 + 2.2 * Math.sin(t * 9 + a * 2)) * Math.cos(t * 7 + a * 3)),
  ),
  // Locks from the forehead back, across from the parting.
  shell(full, 23, (a, t) => {
    const [x, z] = [Math.sin(a) * t, -Math.cos(a) * t];
    return Math.abs(Math.sin((x + 0.6 * z) * 6.5 + 0.7 * Math.sin(z * 5 + 1)));
  }),
];
