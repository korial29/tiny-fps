// What the dropship carries on its back: the power plant between its two intakes, its exhausts, the tail's canted fins.
import type { Vec3 } from '../mesh';
import { block, paired, pipe } from '../caves/ship/kit';
import { lerp } from '../shape/vec';
import { BACK, BRIGHT, BURNT, DARK, FIN, FRAME, HIDE, IRON, PALE, PLATE, RIVETS } from './data';
import { bar, cut } from './lathe';
import { box, drawn, plateOn, wedge } from './solid';
import type { Quad } from './solid';

export const back = (out: number[], lod: number, paint: number[]) => {
  const { hump, w, strip, stripW, intake, intakeX } = BACK;
  const fine = lod > 2;
  // What lies on the roof has no underside.
  drawn(out, hump, 'x', -w, w, FRAME, { bevel: fine ? 0.05 : 0, but: [5] });
  drawn(out, strip, 'x', -stripW, stripW, paint, { bevel: fine ? 0.02 : 0, but: [5], foot: 1 });
  if (!lod) {
    paired(out, o => fin(o, lod, paint));
    return;
  }
  paired(out, o => {
    // The hump's armour, three plates a side.
    const sides = [
      [3.3, 1.75],
      [1.65, 0.1],
      [0.0, -1.25],
    ];
    for (const [k, [a, b]] of (fine ? sides : []).entries()) {
      const x = w - 0.01;
      const q: Quad = [
        [x, 3.4, a],
        [x, 3.4, b],
        [x, 3.76, b],
        [x, 3.76, a],
      ];
      plateOn(o, q, PLATE, { from: [0, 3.5, 0], t: 0.035, lod, seed: 71 + k, wear: 0.4 });
    }
    // An intake, its mouth ahead, its slats.
    const [x0, x1] = intakeX;
    drawn(o, intake, 'x', x0, x1, FRAME, { bevel: fine ? 0.035 : 0, but: [6] });
    const front = intake[3][0];
    const mid = (x0 + x1) / 2;
    box(o, [mid, 3.55, front - 0.02], [0.175, 0.115, 0.03], DARK, { foot: 1 });
    if (fine) {
      for (const y of [3.47, 3.55, 3.63]) {
        box(o, [mid, y, front - 0.055], [0.18, 0.014, 0.02], PALE, { foot: 1 });
      }
      plateOn(
        o,
        [
          [x0 + 0.05, 3.625, 0.95],
          [x0 + 0.05, 3.775, -0.55],
          [x1 - 0.05, 3.775, -0.55],
          [x1 - 0.05, 3.625, 0.95],
        ],
        PLATE,
        { from: [0, 2, 0], t: 0.03, lod, seed: 83, rivets: RIVETS, wear: 0.8 },
      );
    }
    exhaust(o, lod);
    fin(o, lod, paint);
  });
  if (fine) {
    details(out);
  }
};

const exhaust = (o: number[], lod: number) => {
  const { x, y, z, r } = BACK.exhaust;
  const sides = lod > 2 ? 14 : 7;
  const [a, b] = z;
  const at = (d: number): Vec3 => [x, y, d];
  bar(o, at(a), at(b - 0.32), [r[0], r[0]], sides, IRON);
  // Its nozzle flares, burnt; dark inside.
  cut(
    o,
    [
      [r[0] + 0.015, 0],
      [r[1] + 0.01, 0.32],
      [r[1] - 0.05, 0.33],
      [r[0] - 0.08, 0.1],
      [0, 0.1],
    ],
    sides,
    at(b - 0.32),
    [0, 0, 1],
    k => (k < 2 ? BURNT : DARK),
  );
  if (lod < 3) {
    return;
  }
  // From the hump into it.
  box(o, [x - 0.12, y - 0.05, a], [0.2, 0.17, 0.16], FRAME, { bevel: 0.04 });
  for (const d of [0.34, 0.62, 0.9]) {
    bar(o, at(a + d), at(a + d + 0.06), [r[0] + 0.025, r[0] + 0.015], sides, FRAME);
    box(o, [x, y - 0.2, a + d + 0.03], [0.06, 0.1, 0.035], FRAME);
  }
};

/** A fin: its foot faired into the shoulder, its blade swept back and leaning out, the team's paint at its tip. */
const fin = (o: number[], lod: number, paint: number[]) => {
  const { x, half, root, y, mid, tip, paint: from } = FIN;
  /** Its section, `k` proud: t 0 at its foot, 1 where it clears the ramp's swing, 2 at its tip. */
  const at = (t: number, k: number): Quad => {
    const u = Math.max(0, t - 1);
    const h = t < 1 ? lerp(y[0], y[1], t) : lerp(y[1], y[2], u);
    const s = (h - y[0]) / (y[2] - y[0]);
    const [c, w] = [lerp(x[0], x[1], s), lerp(half[0], half[1], s) + k];
    const [a, b] = [0, 1].map(i => (t < 1 ? lerp(root[i], mid[i], t) : lerp(mid[i], tip[i], u)));
    return [
      [c - w, h, b + k],
      [c + w, h, b + k],
      [c + w, h, a - k],
      [c - w, h, a - k],
    ];
  };
  const bevel = lod > 2 ? 0.02 : 0;
  if (lod) {
    wedge(o, at(0, 0.035), at(1, 0.02), FRAME, { bevel, but: [0] });
  }
  wedge(o, at(lod ? 1 : 0, 0), at(2, 0), PLATE, { bevel, but: [0] });
  wedge(o, at(1 + from, 0.012), at(2, 0.02), paint, { bevel: bevel / 2, foot: 0.95, but: [0] });
  if (lod > 2) {
    // The rudder's two hinges.
    for (const t of [1.2, 1.5]) {
      const [p, q] = at(t, 0.012);
      const m: Vec3 = [(p[0] + q[0]) / 2, p[1], p[2] - 0.2];
      block(o, m, [(q[0] - p[0]) / 2, 0.035, 0.09], { rgb: IRON }, 0);
    }
  }
};

/** Seen from over it or up close: its hatch, its grilles, its pipes, its aerials. */
const details = (out: number[]) => {
  const top = BACK.hump[1][1];
  // A grille behind the strip's head, across the hump.
  for (let k = 0; k < 6; k++) {
    const c = k % 2 ? IRON : DARK;
    box(out, [0, top + 0.005, -0.82 - 0.075 * k], [0.4, 0.02, 0.022], c, { foot: 1 });
  }
  // A crew hatch on the roof ahead of the plant.
  box(out, [0, 3.46, -2.18], [0.34, 0.05, 0.2], PLATE, { bevel: 0.025 });
  box(out, [0, 3.53, -2.3], [0.12, 0.018, 0.02], IRON);
  paired(out, o => {
    // Coolant from the plant down over the roof's edge into the shoulder.
    const way: Vec3[] = [
      [0.55, 3.62, 1.6],
      [0.98, 3.48, 1.6],
      [1.3, 3.36, 1.6],
      [1.44, 3.0, 1.6],
    ];
    pipe(o, way, 0.045, 5, { rgb: BURNT });
    // Lifting eyes, and an aerial, raked.
    for (const z of [3.05, -1.05]) {
      box(o, [0.5, top + 0.02, z], [0.03, 0.05, 0.07], BRIGHT, { bevel: 0.012 });
    }
    bar(o, [0.42, top, 0.0], [0.46, top + 0.4, 0.3], [0.022, 0.012], 5, HIDE);
  });
};
