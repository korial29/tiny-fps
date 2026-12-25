import { GLOSS, SHINE, STRIDE, TWILL, add, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { HEAD_AHEAD, HEAD_RISE, HELM_WIDTH, bronze, graphite, leather, light } from '../constants';
import { DREADS, alloy, rim } from './constants';
import { HELMED } from '../data/hair';
import { JAW_FLOOR, POD, RAIL, RIM, ROOTED } from '../data/helmet';
import type { Strand } from './locks';
import { belt, down, edge, shellAt, shellUp } from './shell';
import type { Model, Surface } from './types';
import { limb, panel, part, sweep } from './surface';

export function maskLining(m: Model) {
  part(m, 'Mask lining');
  limb(m, [0, 1.51, 0], [0, 1.68, 0], [0.085, 0.077, 0.097], [0.35, 0.25, 0.18], 0.97);
  const lining = m.out.length;
  limb(m, [0, 1.59, 0], [0, 1.86, 0.01], [0.084, 0.112, 0.144, 0.13, 0.058], graphite, 1, TWILL);
  for (let i = lining; i < m.out.length; i += STRIDE) {
    m.out[i] *= HELM_WIDTH;
  }
}

/** Where the knots of lock `j` of DREADS are on his side `s`: a cubic Bezier from its root under the rim. */
export const knotsOf = (s: number, j: number): Vec3[] => {
  const [degrees, length, reach, , chest] = DREADS[j];
  const a = (degrees * Math.PI) / 180,
    dx = s * Math.cos(a),
    dz = Math.sin(a);
  const root: Vec3 = [0.13 * HELM_WIDTH * dx, 1.795, 0.035 + 0.165 * dz];
  // The left ones stay inside the shoulder cannon's post.
  const out = s < 0 && degrees < 40 ? Math.min(reach, 0.045) : reach;
  const sway = j % 2 ? 0.02 : -0.015;
  // Out from under the rim, over, then straight down.
  return chest
    ? [
        root,
        [root[0] + out * dx, root[1] + 0.012, root[2] + out * dz - 0.03],
        [s * (chest + 0.03), root[1] - 0.14, -0.2],
        [s * chest, root[1] - length, -0.29],
      ]
    : [
        root,
        [root[0] + out * dx, root[1] + 0.012, root[2] + out * dz],
        [root[0] + 1.25 * out * dx, root[1] - 0.35 * length, root[2] + 1.25 * out * dz],
        [root[0] + 1.35 * out * dx, root[1] - length, root[2] + 1.35 * out * dz + sway],
      ];
};
/** The point `t` of the way along the cubic Bezier `knots`. */
export const bezier =
  (knots: Vec3[]) =>
  (t: number): Vec3 =>
    knots[0].map(
      (_, k) =>
        (1 - t) ** 3 * knots[0][k] +
        3 * (1 - t) ** 2 * t * knots[1][k] +
        3 * (1 - t) * t ** 2 * knots[2][k] +
        t ** 3 * knots[3][k],
    ) as Vec3;
/** One dreadlock along `at` (0 its root to 1), `length` long, with bronze rings at `bands`; the odd ones greyer. */
export const lock = (
  m: Model,
  at: (t: number) => Vec3,
  length: number,
  bands: number[],
  j: number,
  steps: number,
  sides: number,
) => {
  const thick = (t: number) => 0.022 - 0.008 * t - 0.009 * Math.max(0, (t - 0.85) / 0.15);
  const ts = Array.from({ length: steps + 1 }, (_, i) => (i / steps) ** 0.8);
  sweep(m, ts.map(at), ts.map(thick), sides, j % 2 ? graphite : leather);
  for (const t of bands) {
    const w = 0.012 / length;
    sweep(
      m,
      [t - 2 * w, t - w, t + w, t + 2 * w].map(at),
      [0, 0.005, 0.005, 0].map(r => thick(t) + r - (r ? 0 : 0.002)),
      sides,
      bronze,
      SHINE,
    );
  }
};

/**
 * The knots of the helmet's lock `j`: its root goes ahead with the shell (fit()), its end stays where it
 * lay on him. Behind the jaw it comes out from under the shell's edge (ROOTED), down before out.
 */
const trailing = (s: number, j: number): Vec3[] => {
  const knots = knotsOf(s, j);
  const a = Math.PI / 2 + (DREADS[j][0] * Math.PI) / 180;
  if (a > ROOTED.from) {
    knots[0] = shellAt(s * a, edge(a) + ROOTED.over, -ROOTED.in);
    knots[1] = shellAt(s * a, edge(a), -ROOTED.in);
    knots[1][1] -= ROOTED.under;
    knots[2] = add(knots[2], [s * ROOTED.off * Math.sin(a), 0, -ROOTED.off * Math.cos(a)]);
  }
  return knots.map((p, i) => add(p, [0, 0, HEAD_AHEAD * [0, 0.3, 1, 1][i]]));
};

/** The helmet's dreadlocks into `m`, a part a side; each of them (hair.ts hangs it), its places as sculpted. */
export function dreads(m: Model): Strand[] {
  const { lod } = m;
  const strands: Strand[] = [];
  // The dreadlocks (DREADS): separate locks, each falling on its own, with bronze rings.
  for (const s of [-1, 1]) {
    part(m, 'Dreads' + s);
    const steps = lod === 2 ? 7 : 4,
      sides = lod === 2 ? 8 : 5;
    DREADS.forEach(([, length, , bands, chest], j) => {
      const from = m.out.length;
      const at = bezier(trailing(s, j));
      lock(m, at, length, bands, j, steps, sides);
      strands.push({
        ...{ part: 'Dreads' + s, from, to: m.out.length, at },
        ...{ free: HELMED.free, chest: !!chest },
      });
    });
  }
  return strands;
}

/** The helmet's locks at `lod` where the finished model has them (fit()). */
export const helmetStrands = (lod: 0 | 1 | 2): Strand[] =>
  dreads({ lod, parts: {}, out: [] }).map(k => ({
    ...k,
    at: t => add(k.at(t), [0, HEAD_RISE, -HEAD_AHEAD]),
  }));

/** What of RAIL is `of` at `u` along the rail: over the nose, at the temple, at the tip. */
const along = ([nose, temple, tip]: number[], u: number) =>
  u < RAIL.temple
    ? nose + (temple - nose) * Math.sin((Math.PI / 2) * (u / RAIL.temple))
    : tip + (temple - tip) * (1 - ((u - RAIL.temple) / (1 - RAIL.temple)) ** 2);
/** The height of the rail's lower edge at the angle `a`. */
const railFoot = (a: number) => belt(a) + 0.001 + RAIL.rise * (a / RAIL.end) ** 2;
/** The rail's face at the angle `a`, `v` of the way up it, `out` metres off it: slanted out to a sharp upper edge, a little hollow. */
const railAt = (a: number, v: number, out = 0): Vec3 => {
  const u = Math.abs(a) / RAIL.end;
  const stand = RAIL.foot + (1 - RAIL.foot) * v ** 1.3;
  return shellAt(a, railFoot(a) + v * along(RAIL.high, u), along(RAIL.out, u) * stand + out);
};

/** The helmet: its shell, the visor, the jaw, the temple rails, the optics and the rangefinder. */
export function helmet(m: Model) {
  const { lod } = m;
  const slices = [16, 36, 72][lod];
  const rings = [5, 10, 18][lod];
  // The eyes: two slots close to the bridge, a slit beyond them.
  const aperture = (a: number) => 0.005 + 0.031 * Math.exp(-((Math.abs(a) - 0.5) ** 2) / 0.05);
  const polar = (a: number, w: number, depth: number, y: number, z = 0): Vec3 => [
    HELM_WIDTH * w * Math.sin(a),
    y,
    z - depth * Math.cos(a),
  ];

  part(m, 'Cranial shell');
  const round = (u: number) => (u - 0.5) * 2 * Math.PI;
  panel(m, (u, v) => shellUp(round(u), v), slices, rings, alloy);
  panel(
    m,
    (u, v) => {
      const a = round(u);
      const inward = RIM.in[0] + (RIM.in[1] - RIM.in[0]) * down(a);
      const p = shellAt(a, edge(a), -inward * (1 - v));
      return [p[0], p[1] - RIM.up * (1 - v) * (1 - 2 * down(a)), p[2]];
    },
    slices,
    2,
    rim,
  );

  part(m, 'Visor grille');
  const visor: Surface = (u, v) => {
    const a = (u - 0.5) * 3.36;
    // Set back inside the shell and the jaw, its top under the brow's rim: no two faces share a place.
    return polar(a, 0.1455, 0.1705, belt(a) + 0.004 - (aperture(a) + 0.006) * (1 - v));
  };
  // The eyes are glossy black lenses: a highlight, but no sky in them, which would turn them blue.
  panel(m, visor, slices, 2, [0.012, 0.012, 0.014], false, GLOSS);

  // A bevel around the mouth and two dished cheeks are sculpted into one shell.
  const smoothStep = (lo: number, hi: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
    return t * t * (3 - 2 * t);
  };
  /** The height of the jaw's lower edge at `a`. */
  const under = (a: number) => 1.574 + 0.052 * Math.sin(a) ** 2 + 0.016 * (1 - Math.cos(a));
  part(m, 'Jaw lining');
  panel(
    m,
    (u, v) => {
      const a = (u - 0.5) * 3.76;
      const inward = JAW_FLOOR.in[0] + (JAW_FLOOR.in[1] - JAW_FLOOR.in[0]) * v;
      const y = under(a) + 0.002 + (JAW_FLOOR.top - under(a)) * v;
      return polar(a, 0.127 - inward, 0.159 - inward, y, -0.012 * (1 - v));
    },
    slices / 2,
    1,
    JAW_FLOOR.tint,
    true,
    -1,
  );
  part(m, 'Mandible shell');
  panel(
    m,
    (u, v) => {
      const a = (u - 0.5) * (3.76 - 0.48 * v),
        side = Math.abs(Math.sin(a));
      const bottom = under(a);
      const top = belt(a) - aperture(a) - 0.0015;
      const bulge = Math.sin(Math.PI * v);
      const p = polar(
        a,
        0.127 + 0.023 * v + 0.016 * bulge + 0.014 * side ** 2 * bulge,
        0.159 + 0.019 * v + 0.021 * bulge,
        bottom + (top - bottom) * v,
        -0.012 * (1 - v),
      );
      const x = Math.abs(p[0]);
      const cheek =
        Math.exp(-(((Math.abs(a) - 0.91) / 0.48) ** 2) - ((v - 0.36 - 0.29 * side) / 0.225) ** 2) *
        bulge;
      p[0] *= 1 - 0.19 * cheek;
      p[2] += 0.037 * cheek;

      // The top edge fits below the narrow central bridge of the grille.
      const width = 0.058 - 0.022 * v;
      const bevel = 1 - smoothStep(width - 0.008, width + 0.009, x);
      const mouth = bevel * smoothStep(0, 0.1, v) * (1 - smoothStep(0.83, 0.99, v));
      const faceDepth = -0.213 - 0.007 * v + 0.004 * (x / width) ** 2;
      p[2] += (faceDepth - p[2]) * mouth;
      return p;
    },
    slices * 2,
    rings * 2,
    alloy,
  );

  for (const sign of [-1, 1]) {
    part(m, 'Swept temple rail' + sign);
    const face: Surface = (u, v) => railAt(sign * u * RAIL.end, v);
    // The ledge from that edge back into the shell.
    const ledge: Surface = (u, v) => {
      const a = sign * u * RAIL.end;
      const out = along(RAIL.out, u);
      const y = railFoot(a) + along(RAIL.high, u) + v * RAIL.ledge;
      return shellAt(a, y, out - v * (out + RAIL.sunk));
    };
    panel(m, face, slices / 2, 4, rim, sign < 0);
    panel(m, ledge, slices / 2, 1, rim, sign < 0);
  }
  // A flush three-port optical cluster sits just above the outer eye.
  part(m, 'Temple optics');
  const opticNormal = unit([0.91, 0.02, -0.42]);
  const socket: Vec3 = [0.146 * HELM_WIDTH, 1.797, -0.072];
  function port(base: Vec3, length: number, radii: number[], tint: Vec3) {
    const end = base.map((c, k) => c + length * opticNormal[k]) as Vec3;
    limb(m, base, end, radii, tint, 1, TWILL);
    return end;
  }
  const cap = port(socket, 0.012, [0.022, 0.023, 0.021], rim);
  const lens = port(cap, 0.001, [0.018, 0.018], graphite);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3,
      dx = 0.008 * Math.cos(a);
    const base: Vec3 = [lens[0] + 0.42 * dx, lens[1] + 0.008 * Math.sin(a), lens[2] + 0.91 * dx];
    const lip = port(base, 0.0014, [0.0058, 0.0057], alloy);
    port(lip, 0.0004, [0.0038, 0.0038], [0.055, 0.063, 0.06]);
  }
  rangefinder(m);
}

/** The rangefinder at his left temple: a pod facing ahead, clamped on a plate sunk in the rail (POD). */
function rangefinder(m: Model) {
  const { lod } = m;
  part(m, 'Rangefinder');
  const [turn, up] = POD.at;
  // The plate: flat, along the rail, its edges rounded down into the metal all round.
  const [long, high] = POD.plate.half;
  const [sunk, thick] = POD.plate.out;
  panel(
    m,
    (u, v) => {
      const [p, q] = [-Math.cos(Math.PI * u), -Math.cos(Math.PI * v)];
      const full = (1 - p ** 6) * (1 - q ** 6);
      return railAt(p * long - turn, up + q * high, sunk + (thick - sunk) * full);
    },
    [4, 6, 10][lod],
    [4, 5, 8][lod],
    rim,
  );
  const middle = railAt(-turn, up, POD.off);
  const ahead = unit([Math.sin(POD.toe), -Math.sin(POD.dip), -Math.cos(POD.toe)]);
  /** The point of its axis `d` metres ahead of its middle. */
  const axis = (d: number) => middle.map((c, k) => c + d * ahead[k]) as Vec3;
  const [back, front] = POD.long;
  limb(m, axis(back), axis(front), POD.radii, graphite, 1, TWILL);
  // Two clamps round it, into the plate.
  for (const d of POD.clamps.at) {
    limb(m, axis(d - POD.clamps.half), axis(d + POD.clamps.half), POD.clamps.radii, rim, 1, TWILL);
  }
  limb(m, axis(front), axis(front + 0.002), [POD.light, POD.light], light, 1, -2);
}
