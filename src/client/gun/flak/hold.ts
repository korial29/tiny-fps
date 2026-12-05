// How the flak shotgun is held and broken open (the user, 2026-12-01): the point taken for its butt,
// its muzzles, where its barrels and its shells are, opened, and the left hand on its fore-end. No DOM.
import type { Vec3 } from '../../mesh';
import { flakBarrels } from './barrels';
import { flak } from './fixed';
import { FLAK_BREECH, FLAK_GRIP, FLAK_HINGE, FLAK_MUZZLES, hinged } from './constants';
import { FLAK_SCALE } from './shape';
import { opening, shellsOut } from './steps';

const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

/** Between the two muzzles: where a shot of both leaves, and the muzzle the others' shots are seen from. */
export const FLAK_MUZZLE: Vec3 = mid(...FLAK_MUZZLES);
/**
 * The point of the gun that goes in the hollow of the shoulder (shouldered()), in its space. Its
 * stock is a stub that ends 7 cm behind the hand, so it is held out before the chest, both hands
 * on it, not shouldered: the point is 24 cm behind the grip, in the air.
 */
export const FLAK_BUTT: Vec3 = [0, -0.05, 0.24];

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
 * How far under the fore-end's middle the left hand's hold is, metres: the palm under its walnut,
 * the fingers up its sides short of the barrels (the user, 2026-12-01: they went into them).
 */
const FORE_CUP = 0.027 * FLAK_SCALE[1];

/**
 * Where the left hand holds the fore-end, opened by `angle`, and the way it runs forward under the
 * barrels, as fore() gives the rifle's handguard: the palm under it.
 */
export const flakFore = (at: Vec3, ax: Vec3[], angle: number): [Vec3, Vec3] => [
  onBarrels(at, ax, [FLAK_GRIP[0], FLAK_GRIP[1] - FORE_CUP, FLAK_GRIP[2]], angle),
  tipped(ax, angle)[1],
];

/**
 * The own left hand's hold on the fore-end in first person (the user, 2026-12-01: it floated
 * beside it). The fore-end, 7 cm wide as drawn (FLAK_SCALE), is narrower than the palm is long:
 * the hand is rolled `roll` radians about the barrels (less than 0: its fingers rise to the right) and
 * leant forward along them (`tilt`, [sin, cos]), nearly on the forearm's line; its grip
 * point `cup` from the fore-end's middle along the palm's normal (toward the palm), `slide` along
 * the fingers, `right` to the gun's right and `back` toward the breech, metres; the fingers closed by `curl` (0 open, 1 a
 * fist) up its right side; and how far the elbow hangs under the line of the fingers (wield()'s
 * `down`).
 */
export const FLAK_CRADLE = {
  roll: -0.1001,
  cup: 0.0047,
  slide: 0.0053,
  right: 0,
  back: 0.0411,
  curl: 0.2891,
  down: 0.2575,
  tilt: [0.1935, 0.9811],
};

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
