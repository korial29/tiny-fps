// How the flak shotgun is held and broken open (the user, 2026-12-01): the point taken for its butt,
// its muzzles, the barrels' opening through a reload, the brass shells and where they are in it.
// No DOM.
import { SHINE, dress, smooth } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { clamp } from '../loft';
import { flakBarrels } from './barrels';
import { flakClip } from './clip';
import { flak } from './fixed';
import { BARREL_X, FLAK_BREECH, FLAK_GRIP, FLAK_HINGE, FLAK_MUZZLES, hinged } from './constants';
import { FLAK_SCALE, grow } from './shape';

const ease = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

/** Between the two muzzles: where a shot of both leaves, and the muzzle the others' shots are seen from. */
export const FLAK_MUZZLE: Vec3 = mid(...FLAK_MUZZLES);
/**
 * The point of the gun that goes in the hollow of the shoulder (shouldered()), in its space. Its
 * stock is a stub that ends 7 cm behind the hand, so it is held out before the chest, both hands
 * on it, not shouldered: the point is 24 cm behind the grip, in the air.
 */
export const FLAK_BUTT: Vec3 = [0, -0.05, 0.24];
/** How far the barrels tip open to reload, radians: 38 degrees, the breech up out of the action. */
export const FLAK_OPEN = (38 * Math.PI) / 180;
/**
 * The moments of a reload, as shares of it (FLAK_RELOAD): the lever thrown and the barrels open,
 * the spent shells kicked out (RELEASE's moment), the hand at the pouch and back at the breech
 * with two new shells (BROUGHT's), the shells pushed home, and the barrels snapped shut.
 */
export const FLAK_STEPS = { open: 0.12, eject: 0.18, brought: 0.5, home: 0.66, shut: 0.9 };
/** The reload's sounds, as shares of it: the lever and the break open, the shells pushed home, the snap shut. */
export const FLAK_CUES = [0.04, FLAK_STEPS.home, FLAK_STEPS.shut];

/** How far the barrels are open at `s` of a reload (0 to 1; -1 none), radians: open by `open`, shut at `shut`. */
export const opening = (s: number): number =>
  s < 0
    ? 0
    : FLAK_OPEN *
      ease(span(s, 0.02, FLAK_STEPS.open)) *
      (1 - ease(span(s, FLAK_STEPS.shut - 0.05, FLAK_STEPS.shut)));

/**
 * How far the shells stand out of their chambers at `s` of a reload, metres along the bores: the
 * spent ones drawn 3.5 cm out by the extractor and kicked out (eject), the new ones from 7 cm out,
 * pushed home by `home`; as much longer as the gun and its shells are drawn (FLAK_SCALE).
 */
export const shellsOut = (s: number): number =>
  s < 0
    ? 0
    : FLAK_SCALE[2] *
      (s < FLAK_STEPS.eject
        ? 0.035 * ease(span(s, 0.08, FLAK_STEPS.eject))
        : 0.07 * (1 - ease(span(s, FLAK_STEPS.brought, FLAK_STEPS.home))));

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
 * the hand is rolled `roll` radians about the barrels, its fingers rising to the right; its grip
 * point `cup` from the fore-end's middle along the palm's normal (toward the palm), `slide` along
 * the fingers and `right` to the gun's right, metres; the fingers closed by `curl` (0 open, 1 a
 * fist) up its right side; and how far it drops to the gun's left and down off the fore-end on its
 * way to the pouch (`under`).
 */
export const FLAK_CRADLE = {
  roll: -0.2,
  cup: 0.02,
  slide: -0.015,
  right: 0.02,
  curl: 0.37,
  under: [0.04, 0.06],
};

/**
 * flakFore() for the own hands (first person): where the left hand's grip is at `s0` of a reload,
 * the way the fore-end runs forward, and the way its fingers point (wield()'s `held`).
 */
export const flakCradle = (at: Vec3, ax: Vec3[], s0: number): [Vec3, Vec3, Vec3] => {
  const angle = opening(s0);
  const [up, fw] = tipped(ax, angle);
  const r = ax[0];
  const { roll, cup, slide, right } = FLAK_CRADLE;
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  const palm = [0, 1, 2].map(i => r[i] * s + up[i] * c) as Vec3;
  const fing = [0, 1, 2].map(i => r[i] * c - up[i] * s) as Vec3;
  const mid = onBarrels(at, ax, FLAK_GRIP, angle);
  // The barrels open (`s0` of a reload), the hand drops off the fore-end, under it and to its
  // left (FLAK_CRADLE.under, metres), on its way to the pouch; back from the shells it comes up
  // to it that way, round the open barrels.
  const k =
    s0 < 0
      ? 0
      : s0 < FLAK_STEPS.home
        ? ease(span(s0, FLAK_STEPS.open - 0.02, FLAK_STEPS.open + 0.03))
        : 1 - ease(span(s0, FLAK_STEPS.shut - 0.12, FLAK_STEPS.shut - 0.03));
  const [left, down] = FLAK_CRADLE.under;
  return [
    [0, 1, 2].map(
      i =>
        mid[i] - palm[i] * cup + fing[i] * slide + r[i] * right - (r[i] * left + up[i] * down) * k,
    ) as Vec3,
    fw,
    fing,
  ];
};

/** The shell's profile from its brass head to its crimped nose ([radius, length], -z forward): 12 gauge, 6.6 cm. */
const HEAD: [number, number][] = [
  [0, 0],
  [0.0112, 0],
  [0.0112, 0.0016],
  [0.0102, 0.002],
  [0.0102, 0.015],
];
const HULL: [number, number][] = [
  [0.0101, 0.015],
  [0.0099, 0.061],
  [0.0055, 0.066],
  [0, 0.066],
];
/** The hull's red plastic and the head's polished brass. */
const [RED, BRASS] = [
  [0.5, 0.05, 0.035],
  [0.85, 0.6, 0.22],
];
const made: number[][] = [];
/**
 * Two shells side by side as they go into the chambers, `lod` 0 far to 2 close: their heads at
 * the origin, BARREL_X either side, their noses toward -z, FLAK_SCALE bigger as the gun is, held
 * by their clip (flakClip(), the same 60 vertices at every level). Made once a level.
 */
export const shells = (lod: number): number[] => {
  if (made[lod]) {
    return made[lod];
  }
  const sides = [5, 8, 12][Math.min(lod, 2)];
  const out: number[] = [];
  for (const x of [-BARREL_X, BARREL_X]) {
    const brass = dress(smooth(HEAD, sides, [x, 0, 0]), BRASS);
    // The brass polished: SHINE's layer.
    for (let i = 8; i < brass.length; i += 10) {
      brass[i] = SHINE;
    }
    out.push(...brass, ...dress(smooth(HULL, sides, [x, 0, 0]), RED));
  }
  out.push(...flakClip());
  // As big as the gun's chambers are drawn.
  grow(out);
  return (made[lod] = out);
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
