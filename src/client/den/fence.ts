// The den's fence as drawn (docs/JARL.md), over the bounds of shared/den/level.ts: the palisade of
// sharpened trunks with skulls and hides on it, the burning barricade on the sea's side, low so that
// the sea is seen over it, and the gate red came in by, shut by burning wreckage.
import { FENCE, FLOOR, GATE, PYRE } from '../../shared/den/data';
import { hash } from '../../shared/maths/hash';
import { gy, off } from '../hulk/common';
import { KIND } from '../hulk/debris';
import type { V } from '../hulk/types';
import { BARRICADE, HIDES, LOGS, PORTAL } from './data';
import { CHAR, ROPE, bark, beast, hide, man, shield, trunk } from './shapes';

const range = ([a, b]: readonly number[], t: number) => a + (b - a) * t;
const [X0, Z0, X1, Z1] = FLOOR;

/**
 * A palisade from (ax, az) to (bx, bz), its face on that line, `n` out of it to the floor, its trunks
 * up to about `top` over y 0. Straightish: each leans, stands and is cut its own way.
 */
const palisade = (
  [ax, az]: readonly number[],
  [bx, bz]: readonly number[],
  n: V,
  top: number,
  seed: number,
) => {
  const l = Math.hypot(bx - ax, bz - az);
  const d: V = [(bx - ax) / l, 0, (bz - az) / l];
  const count = Math.round(l / LOGS.step);
  const g0 = gy((ax + bx) / 2, (az + bz) / 2);
  for (let i = 0; i <= count; i++) {
    const h = (k: number) => hash(i, seed * 16 + k, 313);
    const r = range(LOGS.r, h(0));
    const t = (l * i) / count;
    const [x, z] = [ax + d[0] * t - n[0] * (r + 0.02), az + d[2] * t - n[2] * (r + 0.02)];
    const g = gy(x, z);
    const high = (top - g0) * range(LOGS.high, h(1)) - LOGS.tip;
    const lean = off(off([0, 0, 0], d, 0.1 * (h(2) - 0.5)), n, -0.14 * h(3));
    const head = [x + lean[0], g + high, z + lean[2]];
    const skull = (i + seed) % LOGS.skull === 2;
    trunk([x, g - 0.4, z], head, r, r * 0.86, bark(0.5 + 0.28 * h(4)), {
      tip: skull ? 0.25 : LOGS.tip * (0.8 + 0.5 * h(5)),
      s: seed * 100 + i,
      k: [0.55, 1.05],
    });
    if (skull) {
      const yaw = Math.atan2(-n[0], -n[2]) + 0.7 * (h(6) - 0.5);
      const at = [head[0], head[1] - 0.02, head[2]];
      if (h(7) < 0.4) {
        beast(at, yaw, -0.25, 0.55 + 0.15 * h(8), 0.2 * (h(9) - 0.5));
      } else {
        man(at, yaw, -0.15, 1.5, 0.3 * (h(9) - 0.5));
      }
    }
  }
  // Two rails across, in lengths that overlap, lashed.
  LOGS.rails.forEach((v, row) => {
    const lengths = Math.max(1, Math.round(l / 5.5));
    for (let i = 0; i < lengths; i++) {
      const [t0, t1] = [
        Math.max((l * i) / lengths - 0.4, 0),
        Math.min((l * (i + 1)) / lengths + 0.4, l),
      ];
      const at = (t: number, dy: number): V => {
        const [x, z] = [ax + d[0] * t, az + d[2] * t];
        const y = gy(x, z) + (top - g0) * v + dy;
        return [x + n[0] * 0.05, y, z + n[2] * 0.05];
      };
      const w = (k: number) => 0.16 * (hash(i, seed * 8 + row * 2 + k, 317) - 0.5);
      trunk(at(t0, w(0)), at(t1, w(1)), 0.075, 0.065, bark(0.95), { n: 6, s: i + 9 * row + seed });
      for (let t = t0 + 0.7; t < t1; t += 1.76) {
        const c = at(t, 0);
        const y = w(0) + ((w(1) - w(0)) * (t - t0)) / (t1 - t0);
        trunk(
          off([c[0], c[1] + y, c[2]], d, -0.05),
          off([c[0], c[1] + y, c[2]], d, 0.05),
          0.1,
          0.1,
          ROPE,
          {
            n: 6,
          },
        );
      }
    }
  });
};

/** The barricade between the floor and the sea: driftwood stacked, sharpened stakes through it, shields hung on it, a burnt patch under each fire. */
const barricade = () => {
  const [z0, z1] = BARRICADE.z;
  BARRICADE.rows.forEach(([up, r], row) => {
    for (let z = z0 - 1.5 * row, i = 0; z < z1; i++) {
      const h = (k: number) => hash(i, row * 8 + k, 319);
      const long = 4.2 + 2.6 * h(0);
      const x = X0 - r - 0.04 - 0.24 * row - 0.1 * h(1);
      const [a, b] = [Math.max(z, z0 - 0.8), Math.min(z + long, z1 + 0.8)];
      trunk(
        [x - 0.12 * h(2), gy(x, a) + up + 0.08 * h(3), a],
        [x - 0.12 * h(4), gy(x, b) + up + 0.08 * h(5), b],
        r,
        r * (0.8 + 0.2 * h(6)),
        bark(0.75 + 0.35 * h(7)),
        { n: 9, s: row * 40 + i, k: [0.85, 1] },
      );
      z += long - 0.3;
    }
  });
  for (let z = z0, i = 0; z < z1; z += BARRICADE.stake, i++) {
    const h = (k: number) => hash(i, k, 323);
    const at = z + 0.5 * (h(0) - 0.5);
    const g = gy(X0, at);
    // Every other one crossed the other way.
    const side = (i % 2 ? 1 : -1) * (0.35 + 0.4 * h(1));
    trunk(
      [X0 - 1.5, g - 0.2, at - side],
      [X0 - 0.12 - 0.2 * h(2), g + 1.55 + 0.35 * h(3), at + side],
      0.1,
      0.075,
      bark(0.8 + 0.4 * h(4)),
      { n: 7, tip: 0.38, s: 60 + i, k: [0.7, 1] },
    );
  }
  for (let z = z0 + 1.4, i = 0; z < z1; z += BARRICADE.shield, i++) {
    const at = z + 1.1 * (hash(i, 1, 327) - 0.5);
    shield([X0 + 0.02, gy(X0, at) + 0.62 + 0.25 * hash(i, 2, 327), at], -Math.PI / 2, 0.12, i);
  }
};

/** The gate: two great posts and their beams, a horned skull over the way, and what shuts it. */
const gate = () => {
  const { x, half } = GATE;
  const z = Z1 + 0.6;
  const { r, high, beams, past, skull } = PORTAL;
  for (const s of [-1, 1]) {
    const px = x + s * half;
    const g = gy(px, z);
    trunk([px, g - 0.5, z], [px - s * 0.16, g + high, z], r, r * 0.8, bark(0.55), {
      n: 10,
      tip: 0.7,
      s: 80 + s,
      k: [0.6, 1],
    });
    // Its foot wound with rope, a skull at a man's height.
    for (const y of [2.5, 2.62, 2.74]) {
      trunk([px, g + y, z], [px, g + y + 0.1, z], r + 0.03, r + 0.03, ROPE, { n: 10 });
    }
    beast([px - s * 0.05, g + 2.85, z - r - 0.05], 0, -0.1, 0.75);
  }
  const g = gy(x, z);
  beams.forEach((y, k) =>
    trunk(
      [x - half - past, g + y + 0.12 * k, z - 0.1 * k],
      [x + half + past, g + y - 0.1 * k, z - 0.1 * k],
      0.24,
      0.2,
      bark(0.6),
      { n: 9, tip: 0.5, s: 90 + k, k: [0.9, 0.9] },
    ),
  );
  beast([x, g + beams[0] - 0.75, z - 0.75], 0, -0.12, skull);
  // What shuts it: trunks across, the ship's skin leant on them, stakes.
  const foot = Z1 + 0.35;
  [0.35, 0.95, 1.45].forEach((up, k) =>
    trunk(
      [x - half + 0.2, g + up + 0.1 * k, foot + 0.18 * k],
      [x + half - 0.3, g + up - 0.06 * k, foot + 0.2 * k],
      0.34 - 0.03 * k,
      0.28,
      k === 2 ? CHAR : bark(0.7),
      { n: 9, s: 95 + k, k: [0.9, 0.9] },
    ),
  );
  const plate = (x0: number, x1: number, top: number, z0: number) =>
    KIND.panel({ min: [x0, g - 0.4, z0], max: [x1, g + top, z0 + 0.3] }, undefined, 1);
  plate(x - 4.4, x - 1.1, 2.15, Z1 + 0.05);
  plate(x + 0.9, x + 3.4, 1.75, Z1 + 0.08);
  for (let i = 0; i < 9; i++) {
    const h = (k: number) => hash(i, k, 331);
    const at = x - half + 0.7 + (i * (2 * half - 1.4)) / 8;
    const side = (i % 2 ? 1 : -1) * 0.7 * h(0);
    trunk(
      [at - side, g - 0.2, Z1 + 1.6],
      [at + side, g + 2.1 + 0.4 * h(1), Z1 + 0.15],
      0.1,
      0.075,
      h(2) < 0.35 ? CHAR : bark(0.9),
      { n: 7, tip: 0.38, s: 100 + i },
    );
  }
  shield([x - 0.1, g + 1.05, Z1 - 0.02], 0, 0.1, 4);
  shield([x + 4.1, g + 0.9, Z1 - 0.02], 0, 0.1, 7);
};

/** The whole fence. The palisade opens behind him, round the great fire. */
export const fence = () => {
  const { north, east, south } = FENCE;
  const [w, e] = [PYRE.x - PYRE.r - 0.3, PYRE.x + PYRE.r + 0.3];
  const back = PYRE.z - PYRE.r - 0.6;
  palisade([X0 + 3, Z0], [w, Z0], [0, 0, 1], north, 1);
  palisade([w, Z0], [w, back], [1, 0, 0], north, 2);
  palisade([w, back], [e, back], [0, 0, 1], north + 0.6, 3);
  palisade([e, back], [e, Z0], [-1, 0, 0], north, 4);
  palisade([e, Z0], [X1 - 3, Z0], [0, 0, 1], north, 5);
  palisade([X1, Z0 + 3], [X1, Z1 - 3], [-1, 0, 0], east, 6);
  palisade([X0 + 3, Z1], [GATE.x - GATE.half - 0.5, Z1], [0, 0, -1], south, 7);
  palisade([GATE.x + GATE.half + 0.5, Z1], [X1 - 3, Z1], [0, 0, -1], south, 8);
  barricade();
  gate();
  HIDES.forEach(([wall, at, up, wide, tall], i) => {
    const c: V = wall ? [X1, gy(X1, at) + up, at] : [at, gy(at, Z0) + up, Z0];
    const [x, n]: [V, V] = wall
      ? [
          [0, 0, 1],
          [-1, 0, 0],
        ]
      : [
          [1, 0, 0],
          [0, 0, 1],
        ];
    hide(off(c, n, 0.06), x, n, wide, tall, i);
  });
};
