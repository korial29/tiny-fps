// The field gun's round (shared/beachhead/gear.ts): a towed howitzer laid to the sea, its muzzle and breech covered,
// its shells and charges, and the camouflage net over its rear half.
import { GEAR, gearFloor } from '../../../../shared/beachhead/gear';
import { hash } from '../../../../shared/maths/hash';
import type { Vec3 } from '../../../mesh';
import { flat } from '../../paint';
import { always, bar, face, plank } from '../kit';
import { spoilAt } from '../field';
import { CRATE, GUN, NET, PAINTS } from './data';
import { block, cable, casing, crate, pole, shell, stand, turned } from './kit';
import type { Steps } from '../../../render/detail/steps';

const howitzer = (o: Steps) => {
  const at = stand(GEAR.howitzer);
  const { olive, drab, steel, dark, rubber, canvas } = PAINTS;
  const [c, s] = [Math.cos(GUN.up), Math.sin(GUN.up)];
  /** `d` m ahead of the trunnions along the barrel, `up` m over its axis, `z` to a side. */
  const on = (d: number, up = 0, z = 0) => at(-c * d + s * up, GUN.trunnion + s * d + c * up, z);
  const [r0, r1] = GUN.r;
  // The barrel, its sleeve, the muzzle brake's two baffles; the cover laced over it.
  const L = GUN.ahead + GUN.back;
  const t = (d: number) => (d + GUN.back) / L;
  turned(
    o,
    on(-GUN.back),
    on(GUN.ahead),
    [
      [0, r0],
      [t(0.95), r0],
      [t(0.96), 0.082],
      [t(2.9), r1],
      [t(2.95), r1],
      [t(2.96), 0.115],
      [t(3.12), 0.115],
      [t(3.13), 0.075],
      [t(3.2), 0.075],
      [t(3.21), 0.115],
      [t(3.38), 0.115],
      [1, 0.09],
    ],
    flat(olive),
    14,
  );
  turned(
    o,
    on(3.0),
    on(3.62),
    [
      [0, 0.118],
      [0.1, 0.13],
      [0.16, 0.12],
      [0.8, 0.132],
      [1, 0.08],
    ],
    flat(canvas),
    14,
  );
  // The breech ring and its block, closed; the cradle under the barrel, the recoil cylinders over it.
  bar(o, on(-GUN.back - 0.02), on(-GUN.back + 0.34), [0, 0, 1], 0.17, 0.17, flat(drab), 0.04);
  bar(o, on(-0.55, -0.16), on(1.35, -0.13), [0, 0, 1], 0.13, 0.06, flat(drab), 0.02);
  for (const z of [-0.09, 0.09]) {
    turned(
      o,
      on(-0.45, 0.17, z),
      on(1.3, 0.15, z),
      [
        [0, 0.055],
        [0.9, 0.055],
        [0.92, 0.065],
        [1, 0.05],
      ],
      flat(olive),
      10,
    );
  }
  bar(o, on(1.18, 0.02), on(1.3, 0.02), [0, 0, 1], 0.17, 0.2, flat(drab), 0.03);
  // The saddle: two cheeks holding the trunnions, on the bottom carriage.
  for (const z of [-0.27, 0.27]) {
    bar(
      o,
      at(0.16, 0.55, z),
      at(0, GUN.trunnion + 0.08, z),
      [1, 0, 0],
      0.2,
      0.045,
      flat(olive),
      0.03,
    );
    turned(
      o,
      at(0, GUN.trunnion, z * 0.6),
      at(0, GUN.trunnion, z * 1.35),
      [
        [0, 0.09],
        [0.8, 0.09],
        [1, 0.06],
      ],
      flat(steel),
      10,
    );
    // The equilibrators, forward and up to the cradle.
    pole(o, at(-0.36, 0.6, z * 1.2), on(0.62, -0.1, z * 0.75), 0.045, drab, 8);
    pole(o, at(-0.36, 0.6, z * 1.2), at(-0.42, 0.92, z * 1.05), 0.062, olive, 8);
  }
  block(o, at, [-0.48, 0.36, -0.42], [0.48, 0.62, 0.42], flat(olive), 0.05);
  turned(
    o,
    at(-0.05, 0.02, 0),
    at(-0.05, 0.38, 0),
    [
      [0, 0.4],
      [0.14, 0.4],
      [0.2, 0.16],
      [1, 0.16],
    ],
    flat(drab),
    14,
  );
  // The axle and its wheels.
  const w = GUN.wheel;
  pole(o, at(w.x, w.r, -w.z), at(w.x, w.r, w.z), 0.06, steel, 8);
  for (const q of [-1, 1]) {
    const [i, e] = [q * (w.z - w.half), q * (w.z + w.half)];
    turned(
      o,
      at(w.x, w.r, i),
      at(w.x, w.r, e),
      [
        [0, 0.27],
        [0.01, w.r - 0.05],
        [0.16, w.r],
        [0.46, w.r],
        [0.47, w.r - 0.02],
        [0.53, w.r - 0.02],
        [0.54, w.r],
        [0.84, w.r],
        [0.99, w.r - 0.05],
        [1, 0.27],
      ],
      flat(rubber),
      20,
    );
    turned(
      o,
      at(w.x, w.r, e - q * 0.02),
      at(w.x, w.r, e + q * 0.045),
      [
        [0, 0.265],
        [0.3, 0.25],
        [0.4, 0.16],
        [0.8, 0.1],
        [1, 0.07],
      ],
      flat(olive),
      14,
    );
    // The trail, its spade dug in, its handles and lunette.
    const [a, b] = [at(0.36, 0.46, 0.34 * q), at(2.4, 0.16, 1.16 * q)];
    bar(o, a, b, [0, 1, 0], 0.115, 0.085, flat(olive), 0.03);
    bar(
      o,
      at(2.32, 0.34, 1.12 * q),
      at(2.48, -0.18, 1.2 * q),
      [0, 0, 1],
      0.24,
      0.025,
      flat(steel),
      0,
    );
    cable(
      o,
      [
        at(1.6, 0.36, 0.84 * q),
        at(1.62, 0.45, 0.85 * q),
        at(1.9, 0.41, 0.96 * q),
        at(1.92, 0.32, 0.97 * q),
      ],
      0.014,
      dark,
      5,
    );
    // The rammer lashed along one, a tool chest on the other.
    if (q > 0) {
      pole(o, at(0.75, 0.55, 0.52), at(2.2, 0.34, 1.1), 0.02, PAINTS.sand, 6);
    } else {
      bar(o, at(0.95, 0.46, -0.58), at(1.45, 0.4, -0.78), [0, 1, 0], 0.1, 0.1, flat(drab), 0.02);
    }
  }
  // The hand wheels, plain and bare of a sight: it is laid, and left.
  for (const [x, y, z] of [
    [0.12, 0.86, -0.4],
    [0.3, 0.72, 0.38],
  ]) {
    pole(o, at(x, y, z * 0.7), at(x, y, z), 0.018, steel, 6);
    turned(
      o,
      at(x, y, z),
      at(x, y, z + Math.sign(z) * 0.025),
      [
        [0, 0.1],
        [1, 0.1],
      ],
      flat(dark),
      12,
    );
  }
};

/** Shells standing in a timber rack against the wall. */
const gunShells = (o: Steps) => {
  const at = stand(GEAR.gunShells);
  const [w, d] = GEAR.gunShells.half;
  for (const z of [-0.2, 0, 0.2]) {
    plank(o, at(-w, 0.05, z), at(w, 0.05, z), [0, 0, 1], 0.09, 0.03, CRATE.light, 200 + z * 10);
  }
  for (const x of [-w + 0.03, -w / 3, w / 3, w - 0.03]) {
    for (const z of [-d + 0.03, d - 0.03]) {
      plank(o, at(x, -0.05, z), at(x, 0.62, z), [1, 0, 0], 0.035, 0.03, CRATE.batten, 210 + x * 3);
    }
  }
  for (const z of [-d + 0.012, d - 0.012]) {
    plank(o, at(-w, 0.42, z), at(w, 0.42, z), [0, 1, 0], 0.05, 0.012, CRATE.light, 220 + z * 10);
  }
  for (let i = 0; i < 10; i++) {
    for (const z of [-0.12, 0.1]) {
      if (hash(i, z > 0 ? 1 : 0, 451) > 0.12) {
        shell(
          o,
          at,
          [-w + 0.13 + i * 0.205, 0.08, z],
          0.082,
          0.76,
          i % 5 === 3 ? PAINTS.sand : PAINTS.olive,
        );
      }
    }
  }
};
const charges = (o: Steps) => {
  const at = stand(GEAR.charges);
  const [w] = GEAR.charges.half;
  crate(o, at, [-w, -0.6, w, 0.05], 0, 0.4, 91);
  crate(o, at, [-w + 0.02, 0.07, w, 0.6], 0, 0.4, 92);
  casing(o, at, [-w + 0.03, -0.55, w - 0.02, 0.0], 0.41, 0.36, PAINTS.drab);
  // Charges in their tubes, lying across the other.
  for (const [z, y] of [
    [0.16, 0.48],
    [0.33, 0.48],
    [0.5, 0.48],
    [0.25, 0.63],
    [0.42, 0.63],
  ]) {
    turned(
      o,
      at(-w + 0.03, y, z),
      at(w - 0.02, y, z),
      [
        [0, 0.07],
        [0.02, 0.082],
        [0.12, 0.082],
        [0.13, 0.074],
        [0.98, 0.074],
        [1, 0.06],
      ],
      flat(PAINTS.sand),
      9,
    );
  }
};

/** The net's height over the floor at the shares (u, v) of what it covers: propped in its middle, sagging between. */
const netAt = (u: number, v: number): number => {
  const [a, b] = [Math.sin(Math.PI * u), Math.sin(Math.PI * v)];
  return (
    NET.edge +
    (NET.high - NET.edge) * (a * b) ** 0.7 -
    0.12 * Math.abs(Math.sin(2 * Math.PI * u) * Math.sin(3 * Math.PI * v))
  );
};
/** The camouflage net: cords, scraps of cloth on them with the light between, its poles and its ropes to the bank. */
export const net = (o: Steps) => {
  const [x0, z0, x1, z1] = NET.over;
  const y0 = gearFloor(GEAR.howitzer);
  const at = (u: number, v: number, up = 0): Vec3 => [
    x0 + (x1 - x0) * u,
    y0 + netAt(u, v) + up,
    z0 + (z1 - z0) * v,
  ];
  // Round at its corners.
  const inside = (u: number, v: number) => (2 * u - 1) ** 4 + (2 * v - 1) ** 4 < 1.05;
  const [n, m] = [Math.round((x1 - x0) / NET.cell), Math.round((z1 - z0) / NET.cell)];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const h = (k: number) => hash(i, j, 460 + k);
      const [u, v] = [(i + 0.2 + 0.6 * h(1)) / n, (j + 0.2 + 0.6 * h(2)) / m];
      if (!inside(u, v)) {
        continue;
      }
      // Holes in patches and singly.
      if (h(0) < NET.open * (0.5 + 1.5 * hash(i >> 2, j >> 2, 459))) {
        continue;
      }
      for (const q of [0, 1]) {
        const r = NET.scrap[0] + (NET.scrap[1] - NET.scrap[0]) * h(3 + q);
        const a = 6.28 * h(5 + q);
        const [cx, cy, cz] = at(u, v, 0.03 * q);
        const lean = 0.5 * (h(7 + q) - 0.5);
        const p = [
          [1, 0],
          [0.1, 0.55],
          [-1, 0.1],
          [-0.1, -0.6],
        ].map(([e, f], k): Vec3 => {
          const w = r * (0.8 + 0.4 * h(9 + k));
          const [dx, dz] = [
            (e * Math.cos(a) - f * Math.sin(a)) * w,
            (e * Math.sin(a) + f * Math.cos(a)) * w,
          ];
          return [cx + dx * 0.62, cy + lean * dx - 0.06 * k * h(13), cz + dz * 0.62];
        });
        const rgb = NET.tones[Math.floor(4 * h(14 + q))].map(c => c * (0.85 + 0.3 * h(16)));
        // One face, lit from the sky: the sun comes through thin cloth (drawn from both sides).
        always(o, p[0], v => face(v, p, [0, 1, 0], flat(rgb)));
      }
    }
  }
  const cord = (pts: Vec3[]) => cable(o, pts, 0.009, PAINTS.rope, 3);
  const steps = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => k / 10);
  for (const c of [0.12, 0.31, 0.5, 0.69, 0.88]) {
    cord(steps.filter(k => inside(c, k)).map(k => at(c, k)));
    cord(steps.filter(k => inside(k, c)).map(k => at(k, c)));
  }
  // Its poles stand on the bank, out of everybody's way, a rope out from each.
  for (const [u, v] of [
    [0.02, 0.2],
    [0.06, 0.88],
    [0.5, 0.0],
    [0.97, 0.18],
    [0.98, 0.84],
    [0.5, 1],
  ]) {
    const [x, y, z] = at(u, v);
    const [mx, mz] = [136, 102];
    const l = Math.hypot(x - mx, z - mz);
    const [dx, dz] = [(x - mx) / l, (z - mz) / l];
    const [px, pz] = [mx + dx * 5.45, mz + dz * 5.45];
    const foot = spoilAt(px, pz)[0];
    const top = Math.max(y + 0.1, foot + 0.9);
    pole(o, [px, foot - 0.2, pz], [px, top, pz], 0.03, PAINTS.drab, 6);
    cord([
      [px, top, pz],
      [x, y, z],
    ]);
    const [ex, ez] = [mx + dx * 6.9, mz + dz * 6.9];
    cord([
      [px, top, pz],
      [ex, spoilAt(ex, ez)[0], ez],
    ]);
  }
};

/** The round's large pieces. */
export const gun = (o: Steps) => {
  for (const piece of [howitzer, gunShells, charges]) {
    piece(o);
  }
};
