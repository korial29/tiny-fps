import { hash } from '../../shared/maths/hash';
import { noise } from '../../shared/maths/noise';
import { smooth } from '../mesh';
import type { V, Mat } from './types';
import { ink, IRON, SKIN, SOOT, sm, sub, unit, mid, face, teeth, stand, RAW } from './common';
import { coat, sheet } from './hull';

// ---------------------------------------------------------------------------------------------
// The engine torn off the wing, lying awash in the lagoon: an airliner's turbofan nacelle.

/** The nacelle's radius, metres: its collision box is 2.5 m to each side and its back 2.5 m over its axis. */
const R = 2.5;
/** Its points round: the seam at the bottom, under the water. */
const ROUND = 24;
/** Where the fan stands along the axis, from the middle toward the intake; its blades, their hub's and their tips' radius. */
const [FAN, BLADES, HUB, TIP] = [3.05, 22, 0.58, 1.97];
/** The fire stands on its back near the intake (FIRES in shared/beach/camp.ts): across, along. */
const FIRE = [-1.5, 3.5];

/**
 * The nacelle from the nozzle's inside, out over its trailing edge, along the cowl, round the
 * intake's lip and into the duct to behind the fan: along the axis toward the intake, scale, how
 * flat its back is (1 the cowl's superellipse, 0 a circle) and how far its axis is raised. The
 * cowl's back stays at R over the axis: it is walked on, the armour lies on it.
 */
const ROWS = [
  [-3.5, 0.72, 0.2, 0.3],
  [-4.2, 0.8, 0.5, 0.33],
  [-4.5, 0.84, 0.8, 0.35],
  [-4.5, 0.86, 1, 0.35],
  [-3.9, 0.92, 1, 0.2],
  [-3, 0.98, 1, 0.05],
  [2.2, 1, 1, 0],
  [2.75, 1, 1, 0],
  [3.75, 1, 1, 0],
  [4.15, 0.985, 0.9, 0],
  [4.4, 0.95, 0.7, 0],
  [4.5, 0.9, 0.5, 0],
  [4.45, 0.855, 0.3, 0],
  [4.25, 0.83, 0.1, 0],
  [3.8, 0.82, 0, 0],
  [FAN + 0.05, 0.82, 0, 0],
  [2.5, 0.82, 0, 0],
];
/** Each row's light, from the nozzle's inside to behind the fan: the rest of the cowl's is 1. */
const LIGHT = [0.3, 0.45, 0.6, 0.85, 0.95, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.6, 0.45, 0.3, 0.2];
/** The rows of the outer cowl, of the team's band, the lip's front and the duct. */
const [COWL, BAND, LIP, DUCT] = [3, 6, 9, 13];

/** A point of the section at angle a (0 across, π/2 up), scaled k; f flattens its back to a superellipse of power 4. */
const section = (a: number, k: number, f: number) => {
  const [c, n] = [Math.cos(a), Math.sin(a)];
  const p = 2 + f * (0.6 + 1.4 * sm((n + 0.2) / 0.6));
  return [
    R * k * Math.sign(c) * Math.abs(c) ** (2 / p),
    R * k * Math.sign(n) * Math.abs(n) ** (2 / p),
  ];
};

/** Titanium of the fan's blades, bare metal of the lip, the duct's dark lining, the cores' burnt steel. */
const [TITAN, LIPS, LINING, CORE] = [
  ink([0.44, 0.45, 0.48]),
  ink([0.5, 0.51, 0.53]),
  ink([0.11, 0.115, 0.125]),
  ink([0.2, 0.18, 0.17]),
];

/**
 * The engine on its box (a to b), `t` its team's tint, `s` 1 in red's half: its intake toward +z
 * in red's, toward -z in blue's twin, so the fire stands by the fan in both.
 */
export const engine = (a: V, b: V, t: V, s: number) => {
  const [x, y, z] = [(a[0] + b[0]) / 2, b[1] - R, (a[2] + b[2]) / 2];
  /** A point across, up and along the nacelle, carried to the world. */
  const w = (h: number, v: number, u: number): V => [x + h, y + v, z + s * u];
  const back = w(0, 0, -20);
  // How burnt a point is: soot rises round the fire on the back by the intake, and round the nozzle.
  const burnt = (p: V) => {
    const [h, v, u] = [p[0] - x, p[1] - y, (p[2] - z) * s];
    const n = noise(h * 1.3 + 5, u * 1.1, 63);
    const fire = 1 - sm((Math.hypot(h - FIRE[0], u - FIRE[1]) - 0.6 - 1.6 * n) / 2.4);
    const nozzle = sm((-u - 2.2 - 1.4 * n) / 1.6);
    return Math.max(fire * sm((v + 1.5) / 2), nozzle);
  };
  // Each row's light: dark down the nozzle and the duct, the lip's front bright.
  const row = new Map<V, number>();
  const lit = (p: V) =>
    (LIGHT[row.get(p) ?? 4] ?? 1) * (0.6 + 0.4 * sm((p[1] - y + 2.3) / 1.8)) * (1 - 0.8 * burnt(p));

  // The shell, one sheet round the lip and the nozzle's edge, its normals smooth across both.
  const g = ROWS.map(([u, k, f, d], i) =>
    Array.from({ length: ROUND + 1 }, (_, j) => {
      const [h, v] = section(-Math.PI / 2 + (j * 2 * Math.PI) / ROUND, k, f);
      const p = w(h, v + d, u);
      row.set(p, i);
      return p;
    }),
  );
  const paint = (i: number): Mat =>
    i < COWL - 1 || i >= DUCT ? LINING : i >= LIP ? LIPS : i == BAND ? ink(t, 0.6) : SKIN;
  // The mirror of blue's twin turns the grid over: its normals with it.
  sheet(g, i => paint(i), lit, s > 0);
  // The duct shut dark behind the fan; the nozzle shut round its core.
  face(g[ROWS.length - 1].slice(0, ROUND), SOOT, back);
  face(g[0].slice(0, ROUND), SOOT, w(0, 0, 20));

  // The spinner on the fan's hub, burnt toward its tip.
  stand(
    coat(
      smooth(
        [
          [0, 0],
          [HUB + 0.04, 0],
          [HUB + 0.04, 0.2],
          [0.55, 0.45],
          [0.42, 0.75],
          [0.22, 0.98],
          [0.05, 1.08],
          [0, 1.1],
        ],
        12,
      ),
      ink([0.3, 0.3, 0.32]),
      p => 0.95 - 0.6 * sm((p[2] + 0.6) / -0.5),
    ),
    w(0, 0, FAN - 0.3),
    [0, 0, s],
  );

  // The fan: curved blades twisted from steep at the hub to flat at the tip, swept back at the
  // tip; a few bent forward by the crash, two snapped short.
  for (let i = 0; i < BLADES; i++) {
    const r0 = hash(i, 1, 64);
    const top = r0 > 0.88 ? 0.45 : 1;
    const bend = r0 > 0.7 && r0 <= 0.88 ? 0.7 * (r0 - 0.62) : 0;
    const w0 = (i * 2 * Math.PI) / BLADES + 0.1;
    const at = (m: number, c: number) => {
      const e = (m / 3) * top;
      const r = HUB + (TIP - HUB) * e;
      const pitch = 1.05 - 0.6 * e;
      const chord = 0.5 + 0.18 * e;
      const camber = 0.07 * chord * (1 - (2 * c - 1) ** 2);
      const a0 = w0 + 0.12 * e * e + ((0.5 - c) * chord * Math.cos(pitch)) / r;
      const u = FAN + (0.5 - c) * chord * Math.sin(pitch) + camber + bend * e * e * 1.6;
      const a1 = a0 + bend * e * e * 0.6;
      return w(r * Math.cos(a1), r * Math.sin(a1), u);
    };
    const k = (1 + 0.2 * hash(i, 2, 64)) * (1 - 0.5 * burnt(at(3, 0.5)));
    for (let m = 0; m < 3; m++) {
      for (let c = 0; c < 2; c++) {
        const q = [at(m, c / 2), at(m, (c + 1) / 2), at(m + 1, (c + 1) / 2), at(m + 1, c / 2)];
        face(q, TITAN, back, [
          k * (0.7 + 0.1 * m),
          k * (0.7 + 0.1 * m),
          k * (0.8 + 0.1 * m),
          k * (0.8 + 0.1 * m),
        ]);
      }
    }
  }

  // The exhaust: the core's nozzle, a ring of burnt steel, and its cone, sooted.
  const core = w(0, 0.3, -3.5);
  stand(
    coat(
      smooth(
        [
          [1.22, 0],
          [1.3, 0],
          [1.24, 0.5],
          [1.16, 0.5],
          [1.12, 0.1],
        ],
        12,
      ),
      CORE,
      () => 0.5,
    ),
    core,
    [0, 0, -s],
  );
  stand(
    coat(
      smooth(
        [
          [0, -0.2],
          [0.9, -0.2],
          [0.82, 0.3],
          [0.45, 0.75],
          [0, 0.95],
        ],
        10,
      ),
      CORE,
      p => 0.75 - 0.45 * sm((-p[2] - 0.2) / 0.7),
    ),
    core,
    [0, 0, -s],
  );

  // The cowl torn at the nozzle, over its upper flank: petals curling back off the edge.
  const edge = g[COWL];
  for (let j = 10; j < 15; j++) {
    const [p, q] = [edge[j], edge[j + 1]];
    const out = unit(sub(mid(p, q), w(0, 0.35, -4.5)));
    teeth(p, q, [out[0] * 0.15, out[1] * 0.15, -s * 0.3], 2, SKIN, 0.25, w(0, 0.35, -4.5), CORE);
  }

  // The pylon's stub on the back toward the nozzle, torn off the wing: a low fairing, its
  // ragged flanks; low enough to step over.
  const top = (h: number, v: number, u: number) => w(h, R + v, u);
  const ridge = [
    top(-0.32, 0.12, -3.6),
    top(-0.32, 0.12, -1.3),
    top(0.32, 0.12, -1.3),
    top(0.32, 0.12, -3.6),
  ];
  const foot = [
    top(-0.4, -0.01, -3.8),
    top(-0.4, -0.01, -1.1),
    top(0.4, -0.01, -1.1),
    top(0.4, -0.01, -3.8),
  ];
  const inside = top(0, -0.5, -2.4);
  face(ridge, IRON, inside);
  for (let e = 0; e < 4; e++) {
    const f = (e + 1) % 4;
    face([ridge[e], ridge[f], foot[f], foot[e]], IRON, inside);
  }
  teeth(ridge[0], ridge[1], [-0.05, 0.25, 0], 4, IRON, 0.6, top(0.5, 0, -2.4), RAW);
  teeth(ridge[3], ridge[2], [0.05, 0.22, 0], 4, IRON, 0.6, top(-0.5, 0, -2.4), RAW);
};
