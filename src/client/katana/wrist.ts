import { tri } from '../flag/flag';
import { STRIDE, TWILL, cross, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { ORIGIN, mesh } from '../render/store';
import type { Pieces } from '../render/store';
import { facets } from '../shape/sweep';
import { clamp } from '../../shared/maths/clamp';
import { ease } from '../shape/ease';
import { sum } from './maths';
import {
  BLADE_DROP,
  BLADE_LENGTH,
  BOXY,
  DORSAL_LIFT,
  HOUSING,
  HOUSING_BED,
  HOUSING_CROWN,
  HOUSING_END,
  HOUSING_FALL,
  HOUSING_FAR,
  HOUSING_HALF,
  HOUSING_NARROW,
  HOUSING_NEAR,
  HOUSING_RUN,
  HOUSING_YS,
  RAIL,
  RAIL_CREST,
  RAIL_PLAIN,
  RAIL_RIDGES,
  RAIL_TROUGH,
  SLOT,
  WRIST_EDGE,
  WRIST_GAP,
  WRIST_PROFILE,
  WRIST_SINK,
  WRIST_SPLAY,
  WRIST_STEEL,
} from './data';

const wristBuilt: number[][] = [];
/** Where the blades start in wristBlade(lod): the housing comes first. */
const wristSplit: number[] = [];
/** The float of wristBlade(lod) its two blades start at, after the housing. */
export const bladesAt = (lod: number): number => {
  wristBlade(lod);
  return wristSplit[lod];
};
const wristTip: Vec3 = [0.05 - BLADE_DROP, -0.343 * BLADE_LENGTH, 0];

/** Right wrist space: +x over the knuckles, -y along the fingers, z across the hand. */
export const wristBlade = (lod: number): number[] => {
  if (wristBuilt[lod]) {
    return wristBuilt[lod];
  }
  const out: number[] = [];
  // The housing (the user's model, 2026-11-24): a low casing over the blades' heels, its top flat
  // and its sides steep, in the bracer's brushed silver (TWILL); a blunt nose over the wrist with
  // a slot for each blade, and its back sloping gently down onto the bracer's back. A ribbed
  // rail runs along each of its shoulders. It is posed on the forearm, so its brushing holds
  // still (wristHousing()).
  // Its sides and its sloped end sink into the bracer (whose back is some 4.2 cm up), so the two
  // meet in one crease of the same metal, no edge between them.
  // Low (the user, 2026-11-23: a lower block under the blades).
  // Lower still (the user, 2026-11-24): its crown 4 mm over the blades' spines, and the blades no
  // deeper than it at any station, so that they stay within it folded and clear of the hand out.
  const [bed, crown, end] = [HOUSING_BED, HOUSING_CROWN, HOUSING_END];
  const height = (y: number) => crown - (crown - end) * ease((y - HOUSING_FALL) / HOUSING_RUN);
  // Wide enough to hold both blades' heels (WRIST_GAP) under its flat top.
  const halfWidth = (y: number) =>
    HOUSING_HALF - HOUSING_NARROW * clamp((y - HOUSING_FALL) / HOUSING_RUN);
  const nose = (y: number) =>
    Math.max(0, 1 - ((-0.012 - Math.min(y, -0.012)) / 0.014) ** 16) ** 0.0625;
  const dome = (angle: number, y: number): Vec3 => {
    const k = nose(y);
    const [c, si] = [Math.cos(angle), Math.sin(angle)];
    // A superellipse's upper half: a flat top and steep sides joined by tight shoulders.
    return [
      bed + (height(y) - bed) * k * Math.abs(si) ** BOXY,
      y,
      halfWidth(y) * k * Math.sign(c) * Math.abs(c) ** BOXY,
    ];
  };
  const spot = (angle: number, y: number): [Vec3, Vec3] => {
    const h = 1e-4;
    const p = dome(angle, y);
    const u = sum([dome(angle + h, y), 1], [dome(angle - h, y), -1]);
    const v = sum([dome(angle, y + h), 1], [dome(angle, y - h), -1]);
    let n = cross(u, v);
    const away = sum([p, 1], [[bed - 0.01, Math.min(Math.max(y, -0.004), 0.12), 0], -1]);
    if (n[0] * away[0] + n[1] * away[1] + n[2] * away[2] < 0) {
      n = [-n[0], -n[1], -n[2]];
    }
    const l = Math.hypot(...n) || 1;
    return [p, [n[0] / l, n[1] / l, n[2] / l]];
  };
  const steps = lod ? HOUSING_NEAR : HOUSING_FAR;
  const angles = Array.from({ length: steps + 1 }, (_, i) => (Math.PI * i) / steps);
  const grid = HOUSING_YS.map(y => angles.map(a => spot(a, y)));
  const vertex = ([p, n]: [Vec3, Vec3]) =>
    out.push(...p, ...n, HOUSING[0], HOUSING[1], TWILL, HOUSING[2]);
  for (let j = 1; j < grid.length; j++) {
    for (let i = 0; i < steps; i++) {
      const [a, b, c, d] = [grid[j - 1][i], grid[j - 1][i + 1], grid[j][i + 1], grid[j][i]];
      for (const t of [
        [a, b, c],
        [a, c, d],
      ]) {
        const f = cross(sum([t[1][0], 1], [t[0][0], -1]), sum([t[2][0], 1], [t[0][0], -1]));
        if (Math.hypot(...f) < 1e-12) {
          continue;
        }
        const n = t[0][1];
        (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0 ? [t[0], t[2], t[1]] : t).forEach(vertex);
      }
    }
  }
  /** A flat face through `q`, turned away from `mid`. */
  const face = (q: Vec3[], mid: Vec3, rgb: number[]) => {
    for (const [p, r, t] of [
      [q[0], q[1], q[2]],
      [q[0], q[2], q[3]],
    ]) {
      const n = cross(sum([r, 1], [p, -1]), sum([t, 1], [p, -1]));
      const away = n[0] * (p[0] - mid[0]) + n[1] * (p[1] - mid[1]) + n[2] * (p[2] - mid[2]) > 0;
      tri(out, p, away ? r : t, away ? t : r, rgb);
    }
  };
  const inside: Vec3 = [bed, 0.07, 0];
  // A ribbed rail along each shoulder: ridges up to a crest and down again, seen close; a plain
  // rail from afar.
  const rails = out.length;
  const ridges = lod ? RAIL_RIDGES : 1;
  for (const side of [-1, 1]) {
    const ring = (y: number, r: number): Vec3[] =>
      [-0.3, 0.8, 1.9].map(a => [
        height(y) - 0.0045 + r * Math.cos(a),
        y,
        side * (halfWidth(y) + 0.0005 + r * Math.sin(a)),
      ]);
    for (let i = 0; i < 2 * ridges; i++) {
      const [y0, y1] = [i, i + 1].map(k => 0.002 + (0.148 * k) / (2 * ridges));
      const [r0, r1] = lod
        ? i % 2
          ? [RAIL_CREST, RAIL_TROUGH]
          : [RAIL_TROUGH, RAIL_CREST]
        : [RAIL_PLAIN, RAIL_PLAIN];
      const [a, b] = [ring(y0, r0), ring(y1, r1)];
      for (let k = 0; k < 2; k++) {
        face([a[k], a[k + 1], b[k + 1], b[k]], inside, RAIL);
      }
    }
  }
  for (let i = rails + 8; i < out.length; i += STRIDE) {
    out[i] = TWILL;
  }
  // The slot each blade comes out of, within the nose's flat face.
  for (const side of [-1, 1]) {
    const z = side * WRIST_GAP;
    face(
      [
        [0.031, -0.0262, z - 0.0035],
        [0.0548, -0.0262, z - 0.0035],
        [0.0548, -0.0262, z + 0.0035],
        [0.031, -0.0262, z + 0.0035],
      ],
      inside,
      SLOT,
    );
  }
  wristSplit[lod] = out.length;
  // The blades (data.ts WRIST_PROFILE).
  for (const side of [-1, 1]) {
    const rings = WRIST_PROFILE.map(([along, depth]): Vec3[] => {
      // The two splay a little toward their points: each reads apart from the other in the own view.
      const z = side * (WRIST_GAP + WRIST_SPLAY * Math.max(0, along / 0.343));
      // The spine runs straight from under the housing's crown (the user's model, 2026-11-24:
      // straight blades; a talon's hook before) and drops a little to the point.
      const spine =
        DORSAL_LIFT + 0.082 - BLADE_DROP - WRIST_SINK - 0.008 * clamp((along - 0.26) / 0.083) ** 2;
      const y = -along * BLADE_LENGTH;
      if (!depth) {
        return [[spine, y, z]];
      }
      const ridge = spine - depth * 0.3;
      return [
        [spine, y, z],
        [ridge, y, z + 0.003],
        [spine - depth, y, z],
        [ridge, y, z - 0.003],
      ];
    });
    facets(out, rings, (_, facet) => {
      return facet === 0 || facet === 3 ? WRIST_EDGE : WRIST_STEEL;
    });
  }
  return (wristBuilt[lod] = out);
};

/** The time (s) the blades take to slide out of their housing when they are taken in hand. */
export const BLADE_EXTEND = 0.3;

/**
 * The right wrist's housing at `pos`, turned as the forearm `q`: always on the bracer. Into `list`
 * (kept on the GPU, its brushed metal holding still) when given.
 */
export const wristHousing = (out: Out, pos: Vec3, q: Quat, lod: number, list?: Pieces) => {
  const all = wristBlade(lod);
  const part = all.slice(0, wristSplit[lod]);
  if (list) {
    list.push({ m: mesh(`wrist housing ${lod}`, o => o.push(...part)), q, t: pos, k: 1 });
  } else {
    place(out, part, pos, [turn(q, [1, 0, 0]), turn(q, [0, 1, 0]), turn(q, [0, 0, -1])], ORIGIN, 1);
  }
};

/**
 * The two blades `out` of the housing by `extend` (0 in it, 1 out): they slide out of its nose,
 * drawn along the fingers from a stub hidden under its crown to their full length.
 */
export const wristBlades = (
  out: Out,
  pos: Vec3,
  q: Quat,
  lod: number,
  extend = 1,
  list?: Pieces,
  /** The mount's own scale: the Hunter's sculpted one, as the others see him. */
  [kx, ky, kz]: Vec3 = [1, 1, 1],
) => {
  const all = wristBlade(lod);
  const part = all.slice(wristSplit[lod]);
  if (list && extend === 1) {
    list.push({ m: mesh(`wrist blades only ${lod}`, o => o.push(...part)), q, t: pos, k: 1 });
  } else {
    const axes = [turn(q, [1, 0, 0]), turn(q, [0, 1, 0]), turn(q, [0, 0, -1])];
    place(out, part, pos, axes, ORIGIN, [kx, ky * (0.08 + 0.92 * extend), kz]);
  }
};

export const wristEnds = (pos: Vec3, q: Quat): Vec3[] =>
  [[0.071 - BLADE_DROP, -0.015, 0] as Vec3, wristTip].map(p =>
    sum([pos, 1], [turn(q, [p[0] + DORSAL_LIFT, p[1], p[2]]), 1]),
  );
