// The Dictator's cloth and collar (dictator/data.ts): each made once per level of detail round its
// joint's rest place, in that joint's frame (draw.ts places it), as STRIDE vertices.
import { GILT, MOTTLED, WEAVE } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, rest, solve } from '../rig';
import { COLLAR, COLOR, MANTLE, SKIRT, TAIL } from './data';
import { shell } from './surface';
import type { Paint } from './surface';

/** Every joint's place in the rest pose: the pieces are drawn round these. */
export const REST_AT = solve(rest()).pos;

/** Cells of a piece at a level of detail (0 far, 1 near, 3 close): `n` close, fewer further. */
export const cellsOf = (n: number, lod: number) =>
  Math.max(3, Math.round(n * (lod > 2 ? 1 : lod ? 0.6 : 0.34)));

/** The rest point `p` made relative to the joint `j`. */
const from = (j: number) => {
  const o = REST_AT[j];
  return (p: Vec3): Vec3 => [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
};

const gold: Paint = () => [COLOR.gold, GILT];
const lining: Paint = () => [COLOR.lining, WEAVE];
/** Crimson cloth, its folds' hollows a shade darker (`k`, 0 to 1). */
const cloth = (k = 0): [number[], number] => [COLOR.crimson.map(c => c * (1 - 0.25 * k)), WEAVE];

/** The collar round the neck, on the chest (COLLAR). */
export const collar = (lod: number): number[] => {
  const o: number[] = [];
  const C = COLLAR;
  const at = from(J.CHEST);
  const ridge = (t: number) => Math.cos(C.flutes * t);
  const f = (u: number, v: number): Vec3 => {
    const t = (u * 2 - 1) * C.arc;
    const a = Math.abs(t) / C.arc;
    const foot = C.foot + C.rise * a * a;
    const top = C.top - C.drop * a ** 3 + C.ray * Math.max(0, ridge(t)) ** 4 * (1 - 0.6 * a * a);
    const y = foot + (top - foot) * v;
    const k = v ** 1.5;
    const flute = C.flute * v * ridge(t);
    const rx = C.r0[0] + (C.r1[0] - C.r0[0]) * k + flute;
    const rz = C.r0[1] + (C.r1[1] - C.r0[1]) * k + flute;
    return at([rx * Math.sin(t), y, C.z + rz * Math.cos(t)]);
  };
  const face: Paint = (_u, v) => (v > 1 - C.gilt ? [COLOR.gold, GILT] : [COLOR.ivory, MOTTLED]);
  const inside: Paint = (_u, v) => (v > 1 - C.gilt ? [COLOR.gold, GILT] : [COLOR.lining, WEAVE]);
  shell(o, f, cellsOf(48, lod), cellsOf(10, lod), C.thick, face, inside, gold, true);
  return o;
};

/** The mantle down his back, on the chest (MANTLE). */
export const mantle = (lod: number): number[] => {
  const o: number[] = [];
  const M = MANTLE;
  const at = from(J.CHEST);
  const wave = (s: number) => Math.sin(M.folds * Math.PI * s);
  const f = (u: number, v: number): Vec3 => {
    const s = u * 2 - 1;
    return at([
      s * (M.w + M.flare * v),
      M.top + (M.bottom - M.top) * v,
      M.z + M.out * v - M.wrap * s * s + M.fold * wave(s) * v ** 0.7,
    ]);
  };
  const hem = M.hem / (M.top - M.bottom);
  const face: Paint = (u, v) =>
    v > 1 - hem ? [COLOR.gold, GILT] : cloth(Math.max(0, -wave(u * 2 - 1)) * v);
  shell(o, f, cellsOf(20, lod), cellsOf(12, lod), M.thick, face, lining, gold);
  return o;
};

/**
 * A skirt of cloth round an upright axis at `x` (rest place), over the angles `a0` to `a1` (from
 * the front, round by his right), from `top` to `low`, its radii across and behind at each end;
 * on the joint `j`, its hem `hem` high in gold, its first edge (`gilt`) piped in gold. `side` -1
 * mirrors it onto his left.
 */
const skirt = (
  o: number[],
  j: number,
  x: number,
  [a0, a1]: number[],
  [top, low]: number[],
  [r0, r1]: number[][],
  hem: number,
  side: number,
  nu: number,
  nv: number,
  thick: number,
  gilt: boolean,
  z = 0,
) => {
  const at = from(j);
  const f = (u: number, v: number): Vec3 => {
    const t = a0 + (a1 - a0) * u;
    const k = v ** 1.3;
    const a = r0[0] + (r1[0] - r0[0]) * k;
    const b = r0[1] + (r1[1] - r0[1]) * k;
    return at([side * (x + a * Math.sin(t)), top + (low - top) * v, z - b * Math.cos(t)]);
  };
  const h = hem / (top - low);
  const face: Paint = (u, v) =>
    v > 1 - h || (gilt && u < 0.02)
      ? [COLOR.gold, GILT]
      : cloth(0.4 * v * (1 - Math.cos(u * 9)) * 0.5);
  const edge: Paint = (u, v) => (v > 0.99 || (gilt && u < 0.01) ? [COLOR.gold, GILT] : cloth());
  shell(o, f, nu, nv, thick, face, lining, edge, side > 0);
};

/** The coat's skirt round his hips, open in front, on the pelvis (SKIRT). */
export const hips = (lod: number): number[] => {
  const o: number[] = [];
  const S = SKIRT;
  skirt(
    o,
    J.PELVIS,
    0,
    [S.from, 2 * Math.PI - S.from],
    [S.top, S.hem],
    [S.r0, S.r1],
    0.02,
    1,
    cellsOf(30, lod),
    cellsOf(6, lod),
    S.thick,
    true,
    S.z,
  );
  return o;
};

/** A coat tail of the leg `side` (1 right, -1 left): its upper part on the thigh, or its lower on the shin (TAIL). */
export const tail = (lod: number, side: number, lower: boolean): number[] => {
  const o: number[] = [];
  const T = lower ? TAIL.lower : TAIL.upper;
  const j = side > 0 ? (lower ? J.SHIN_R : J.THIGH_R) : lower ? J.SHIN_L : J.THIGH_L;
  skirt(
    o,
    j,
    Math.abs(REST_AT[j][0]),
    [TAIL.from, TAIL.to],
    [T.top, T.low],
    [T.r0, T.r1],
    lower ? TAIL.hem : 0,
    side,
    cellsOf(16, lod),
    cellsOf(lower ? 5 : 9, lod),
    TAIL.thick,
    true,
  );
  return o;
};
