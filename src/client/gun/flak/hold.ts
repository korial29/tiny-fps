// How the flak shotgun is held and broken open (the user, 2026-12-01): the point taken for its butt,
// its muzzles, where its barrels and its shells are, opened, and the left hand on its fore-end. No DOM.
import type { Vec3 } from '../../mesh';
import { flakBarrels } from './barrels';
import { flak } from './fixed';
import { FLAK_BREECH, FLAK_GRIP, FLAK_HINGE, FLAK_MUZZLES, hinged } from './constants';
import { opening, shellsOut } from './steps';
import { FLAK_CRADLE } from './data';

// The names importers take from here.
export { FLAK_BUTT, FLAK_CRADLE } from './data';
import { FORE_CUP } from './data';

const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

/** Between the two muzzles: where a shot of both leaves, and the muzzle the others' shots are seen from. */
export const FLAK_MUZZLE: Vec3 = mid(...FLAK_MUZZLES);

/** The barrels' frame in the world, opened by `angle`, for a gun with axes [right, up, forward]: its up and forward. */
const tipped = ([, u, f]: Vec3[], angle: number): [Vec3, Vec3] => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [
    [0, 1, 2].map(i => u[i] * c + f[i] * s) as Vec3,
    [0, 1, 2].map(i => f[i] * c - u[i] * s) as Vec3,
  ];
};

/** A point `p` of the barrels (in the gun's space, closed) for a gun whose grip is at `at`, `k` times its size, opened by `angle`. */
export const onBarrels = (at: Vec3, [r, u, f]: Vec3[], p: Vec3, angle: number, k = 1): Vec3 => {
  const g = hinged([p[0] - FLAK_HINGE[0], p[1] - FLAK_HINGE[1], p[2] - FLAK_HINGE[2]], angle);
  return [0, 1, 2].map(i => at[i] + k * (r[i] * g[0] + u[i] * g[1] - f[i] * g[2])) as Vec3;
};

/** The hinge pin and the barrels' axes [right, up, forward] in the world, opened by `angle`: where flakBarrels() is placed. */
export const barrelFrame = (at: Vec3, ax: Vec3[], angle: number, k = 1): [Vec3, Vec3[]] => [
  onBarrels(at, ax, FLAK_HINGE, angle, k),
  [ax[0], ...tipped(ax, angle)],
];

/** The middle of the two chambers' mouths at `s` of a reload. */
export const breechAt = (at: Vec3, ax: Vec3[], s: number, k = 1): Vec3 =>
  onBarrels(at, ax, mid(...FLAK_BREECH), opening(s), k);

/**
 * The frame of the pair of shells at `s` of a reload, as loadFrame() gives a battery's: the middle
 * of their heads, between the chambers (tipped with the barrels) and `shellsOut()` back from them,
 * and their axes, forward into the chambers.
 */
export const shellFrame = (at: Vec3, ax: Vec3[], s: number, k = 1): [Vec3, Vec3[]] => {
  const angle = opening(s);
  const [up, fw] = tipped(ax, angle);
  const head = onBarrels(at, ax, mid(...FLAK_BREECH), angle, k);
  const out = shellsOut(s) * k;
  return [[0, 1, 2].map(i => head[i] - fw[i] * out) as Vec3, [ax[0], up, fw]];
};

/**
 * Where the left hand holds the fore-end, opened by `angle`, and the way it runs forward under the
 * barrels, as fore() gives the rifle's handguard: the palm under it.
 */
export const flakFore = (at: Vec3, ax: Vec3[], angle: number): [Vec3, Vec3] => [
  onBarrels(at, ax, [FLAK_GRIP[0], FLAK_GRIP[1] - FORE_CUP, FLAK_GRIP[2]], angle),
  tipped(ax, angle)[1],
];

/**
 * flakFore() for the own hands (first person): where the left hand's grip is at `s0` of a reload,
 * the way the fore-end runs forward, and the way its fingers point (wield()'s `held`).
 */
export const flakCradle = (at: Vec3, ax: Vec3[], s0: number): [Vec3, Vec3, Vec3] => {
  const angle = opening(s0);
  const [up, fw] = tipped(ax, angle);
  const r = ax[0];
  const { roll, cup, slide, right, back } = FLAK_CRADLE;
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  const palm = [0, 1, 2].map(i => r[i] * s + up[i] * c) as Vec3;
  const fing = [0, 1, 2].map(i => r[i] * c - up[i] * s) as Vec3;
  const mid = onBarrels(at, ax, FLAK_GRIP, angle);
  return [
    [0, 1, 2].map(
      i => mid[i] - palm[i] * cup + fing[i] * slide + r[i] * right - fw[i] * back,
    ) as Vec3,
    fw,
    fing,
  ];
};

const whole: number[][] = [];
/** The whole gun shut, its barrels on its hinge, at `lod`: as a rack shows it. Made once a level. */
export const flakShut = (lod: number): number[] => {
  if (whole[lod]) {
    return whole[lod];
  }
  const out = [...flak(lod)];
  const b = flakBarrels(lod);
  for (let i = 0; i < b.length; i += 10) {
    out.push(...b.slice(i, i + 10));
    const k = out.length - 10;
    for (let j = 0; j < 3; j++) {
      out[k + j] += FLAK_HINGE[j];
    }
  }
  return (whole[lod] = out);
};
