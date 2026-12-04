// The own player's blade in a saber lock, seen from his eyes: it meets the foe's where both are drawn
// to cross (clinch.ts), whatever he looks at. Pure.
import { EYE } from '../../shared/constants/core';
import { along } from '../body/reach';
import { dot, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { crossing, smooth } from './clinch';
import type { Clinch } from './clinch';

/** Where the foe's blade crosses the katana, metres up it from the right hand. */
const BITE = 0.3;
/** How far the chest turns to the right, so that the left hand reaches the grip, radians. */
export const LEFT_IN = -0.5;
/**
 * The share of the way from the eye to the crossing that the Hunter's blades are held at: they cover the
 * same spot of the view, the forearm across it rather than end on.
 */
export const NEARER = 0.72;
/** The Hunter's left hand from where the blades cross, pushing behind his right wrist: to the left, up and ahead, metres. */
export const PUSH: Vec3 = [0.02, -0.2, -0.16];
/** The nearest they cross to the eye, metres: driven back further, the hands would leave the view. */
const NEAR = 0.38;
/** The furthest the blades go to either side of the look, radians. */
const ASIDE = 0.5;

/** A blade as the own hands are asked to hold it, in the view: its grip, the way it points and, in a lock, where the foe's crosses it. */
export interface Hold {
  at: Vec3;
  g: Vec3;
  meet?: Vec3;
}

/**
 * Where the own blade meets the foe's and the way it points, in the view's `axes` (right, up, ahead)
 * from the eye; `from` is what it would hold out of a lock, which it comes from and goes back to.
 */
export const crossed = (c: Clinch, axes: Vec3[], from: Hold): Hold => {
  const { at, dir } = crossing(c);
  const view = (v: Vec3): Vec3 => [dot(v, axes[0]), dot(v, axes[1]), dot(v, axes[2])];
  const meet = view([at[0], at[1] - EYE, at[2]]);
  meet[2] = Math.max(meet[2], NEAR);
  const g = view(dir);
  // Looking away, the hands go no further aside than the arms do.
  const off = Math.atan2(meet[0], meet[2]);
  const by = Math.min(Math.max(off, -ASIDE), ASIDE) - off;
  const [s, k] = [Math.sin(by), Math.cos(by)];
  const spun = ([x, y, z]: Vec3): Vec3 => [x * k + z * s, y, z * k - x * s];
  const w = smooth(c.w);
  const [blade, cross] = [spun(g), spun(meet)];
  return {
    at: mix(from.at, along(cross, blade, -BITE), w),
    g: unit(mix(from.g, blade, w)),
    meet: cross,
  };
};
