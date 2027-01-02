// The trenches as the drawing reads them: how far a point is from their floors, how high the turned earth
// stands over the banks' boxes (shared/beachhead/parapet.ts), and the floors' outline, which the
// revetments follow. The boxes are the solid; this is a smooth surface through their tops.
import { HALLS, RISES, RUNS } from '../../../shared/beachhead/dig';
import { gy } from '../../../shared/beachhead/ground';
import { BANKS, stepRects } from '../../../shared/beachhead/parapet';
import { ROUNDS } from '../../../shared/beachhead/trenches';
import { fbm } from '../../../shared/maths/noise';
import type { Brush } from '../../../shared/world';
import { ease } from '../../shape/ease';
import { REVET, SPOIL } from './data';

const RECTS = [...RUNS, ...RISES, ...HALLS, ...stepRects];

/** offFloor() is right up to this (m), and this past it. */
const FAR = 6;
/** The floors by squares of FAR m: those within FAR m of each. */
const by = new Map<number, typeof RECTS>();
const square = (x: number, z: number) => Math.floor(x / FAR) * 256 + Math.floor(z / FAR);
for (const r of RECTS) {
  for (let i = Math.floor(r[0] / FAR) - 1; i <= Math.floor(r[2] / FAR) + 1; i++) {
    for (let j = Math.floor(r[1] / FAR) - 1; j <= Math.floor(r[3] / FAR) + 1; j++) {
      by.set(i * 256 + j, [...(by.get(i * 256 + j) ?? []), r]);
    }
  }
}

/** Metres from (x, z) to the edge of the floors and the fire steps, FAR at most: under 0 inside them. */
export const offFloor = (x: number, z: number): number => {
  let d = FAR;
  for (const [x0, z0, x1, z1] of by.get(square(x, z)) ?? []) {
    const [a, b] = [Math.max(x0 - x, x - x1), Math.max(z0 - z, z - z1)];
    d = Math.min(d, a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b));
  }
  for (const { at, r } of ROUNDS) {
    d = Math.min(d, Math.hypot(x - at[0], z - at[1]) - r);
  }
  return d;
};

/** The banks' boxes by the metre square. */
const near = new Map<number, Brush[]>();
for (const b of BANKS) {
  for (let x = Math.floor(b.min[0]); x < b.max[0]; x++) {
    for (let z = Math.floor(b.min[2]); z < b.max[2]; z++) {
      const k = x * 256 + z;
      near.set(k, [...(near.get(k) ?? []), b]);
    }
  }
}
/** The top of the bank's box over (x, z), or nothing. */
export const bankTop = (x: number, z: number): number | undefined => {
  let top: number | undefined;
  for (const { min, max } of near.get(Math.floor(x) * 256 + Math.floor(z)) ?? []) {
    if (x >= min[0] && x <= max[0] && z >= min[2] && z <= max[2]) {
      top = Math.max(top ?? -Infinity, max[1]);
    }
  }
  return top;
};

/** The places looked at round a point: its own, and two rings. */
const LOOK = [
  [0, 0],
  ...[0.45, 1].flatMap(r =>
    Array.from({ length: 8 }, (_, k) => [
      r * Math.cos((k * Math.PI) / 4 + r),
      r * Math.sin((k * Math.PI) / 4 + r),
    ]),
  ),
];

/** The turned earth at (x, z): its height, and how much of a bank it is there, 0 (none) to 1. */
export const spoilAt = (x: number, z: number): [y: number, share: number] => {
  let [sum, on, all] = [0, 0, 0];
  for (const [u, v] of LOOK) {
    const [px, pz] = [x + u * SPOIL.blur, z + v * SPOIL.blur];
    const top = bankTop(px, pz);
    if (top !== undefined) {
      sum += top;
      on++;
      all++;
    } else if (offFloor(px, pz) > 0.02) {
      all++;
    }
  }
  const low = gy(x, z);
  if (!on) {
    return [low - SPOIL.under, 0];
  }
  const d = offFloor(x, z);
  const rough = fbm(x / 2.3 + 40, z / 2.3 + 40, 311, 2) - 0.5;
  // Never ragged by the wall: the revetment holds it.
  const share = ease((on / all + SPOIL.ragged * rough * ease((d - 0.4) / 0.8) - 0.12) / 0.62);
  const wide = fbm(x / SPOIL.size + 9, z / SPOIL.size + 9, 313, 2) - 0.45;
  const fine = fbm(x / SPOIL.grit + 9, z / SPOIL.grit + 9, 317, 2) - 0.5;
  const lumps =
    ((SPOIL.lump * wide + SPOIL.clod * fine) * ease(d / 0.8) - SPOIL.lip * (1 - ease(d / 0.5))) *
    // Less of them on a low bank, where it comes down to a ramp's mouth.
    Math.min(Math.max((sum / on - low) / 1.5, 0), 1);
  return [low - SPOIL.under + (sum / on + lumps - low + SPOIL.under) * share, share];
};

/** The lattice the earth is drawn on: its first node and how many each way. */
const [X0, Z0] = [103, 1];
const [NX, NZ] = [60 / SPOIL.cell, 118 / SPOIL.cell];

/** A corner of the lattice's triangles: its place. */
export type P = [x: number, z: number];

/**
 * The lattice cut along the floors' outline, REVET.back m out of them: `earth` each triangle outside it,
 * `floor` each inside, and `edge` each piece of the outline, the floor on its right going from x toward z.
 */
export const cut = (
  earth: (t: P[]) => void,
  floor: (t: P[]) => void,
  edge: (a: P, b: P) => void,
) => {
  const c = SPOIL.cell;
  const d: number[] = [];
  for (let j = 0; j <= NZ; j++) {
    for (let i = 0; i <= NX; i++) {
      d.push(offFloor(X0 + i * c, Z0 + j * c) - REVET.back);
    }
  }
  const node = (i: number, j: number): [P, number] => [
    [X0 + i * c, Z0 + j * c],
    d[j * (NX + 1) + i],
  ];
  /** Where the outline crosses a side. */
  const cross = ([p, a]: [P, number], [q, b]: [P, number]): P => {
    const t = a / (a - b);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  };
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const q = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)];
      if (q.every(([, v]) => v > 4)) {
        continue;
      }
      // The diagonal the other way from one square to the next: no grain across the banks.
      const [a, b] = (i + j) % 2 ? [0, 2] : [1, 3];
      for (const t of [
        [q[a], q[a + 1], q[b]],
        [q[a], q[b], q[(b + 1) % 4]],
      ]) {
        const out: P[] = [];
        const inn: P[] = [];
        const line: P[] = [];
        t.forEach((v, k) => {
          const w = t[(k + 1) % 3];
          (v[1] > 0 ? out : inn).push(v[0]);
          if (v[1] > 0 !== w[1] > 0) {
            // Always from the lower to the higher corner: the same float either side.
            const swap = v[0][0] > w[0][0] || (v[0][0] === w[0][0] && v[0][1] > w[0][1]);
            const p = swap ? cross(w, v) : cross(v, w);
            out.push(p);
            inn.push(p);
            line.push(p);
            if (v[1] > 0) {
              line.reverse();
            }
          }
        });
        for (const [l, put] of [
          [out, earth],
          [inn, floor],
        ] as const) {
          if (l.length >= 3) {
            put(l.slice(0, 3));
          }
          if (l.length === 4) {
            put([l[0], l[2], l[3]]);
          }
        }
        if (line.length === 2) {
          edge(line[0], line[1]);
        }
      }
    }
  }
};
