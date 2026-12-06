// Where the Hunter's wrist laser lies on his right forearm, and its barrels' turn. No DOM.
import type { Vec3 } from '../../mesh';
import { TICK_HZ } from '../../../shared/constants/core';
import { REPEATER_COOL, REPEATER_REST } from '../../../shared/repeater/constants';

/**
 * All of it is in the right wrist's space, as the wrist blades are (katana/wrist.ts): the hand's
 * joint is the origin, +x stands over the back of the forearm, -y runs along the fingers, -z is the
 * thumb's side. The blades' housing takes x over 0.03 and |z| under 0.04: the laser lies beside it, on
 * the thumb's side, its barrels over a runner's thumb (7.1 cm from the joint), so that neither the
 * hand nor the blades are in its line.
 */
export const BORE: Vec3 = [0.012, 0, -0.086];
/** The breech's and the muzzle's places along the forearm. */
export const [BREECH, TIP] = [0.17, -0.112];
export const MUZZLE: Vec3 = [BORE[0], TIP, BORE[2]];
/** A point `t` metres ahead of the hand's joint along the forearm, `side` toward the back of the hand and `rise` off the arm, from the bore's axis. */
export const at = (t: number, side: number, rise: number): Vec3 => [
  BORE[0] + side,
  -t,
  BORE[2] - rise,
];
/**
 * The body's sections near by, [t, half width, low, high, chamfer] from the bore's axis (hull()),
 * from a drawn-out tail to a nose that closes round the barrels: model.ts lofts it through them,
 * mount.ts sets it on the bracer.
 */
export const BODY = [
  [-BREECH, 0.007, -0.022, -0.006, 0.003],
  [-0.145, 0.013, -0.026, 0.008, 0.005],
  [-0.07, 0.0155, -0.028, 0.0125, 0.006],
  [-0.02, 0.0145, -0.026, 0.0125, 0.006],
  [0.008, 0.0115, -0.014, 0.0115, 0.005],
  [0.0125, 0.0095, -0.0115, 0.0095, 0.004],
];
/** The body's section (BODY, between its stations) at `y` up from the wrist. */
export const section = (y: number): number[] => {
  const i = Math.max(
    1,
    Math.min(
      BODY.length - 1,
      BODY.findIndex(s => s[0] >= -y),
    ),
  );
  const [a, b] = [BODY[i - 1], BODY[i]];
  const k = Math.min(1, Math.max(0, (-y - a[0]) / (b[0] - a[0])));
  return a.map((v, j) => v + (b[j] - v) * k);
};

/**
 * How far the barrels and the blade over them slide back into the body while another weapon is in
 * use: clear of what the hand holds, the wrist blades and the wrist computer.
 */
export const SLIDE = 0.107;

/** Seconds between two shots: the barrels turn by one of the three. */
const BEAT = REPEATER_COOL / TICK_HZ;
/** Barrels gone by in all from the last shot to the stop. */
const COAST = 5;
/** Beats they take to stop: one more barrel has gone by when the next salvo starts, so they do not jump. */
const STOP = (REPEATER_REST / REPEATER_COOL - 1) / (1 - Math.sqrt(1 - 1 / (COAST - 1)));
/** The barrels' turn (radians) `since` seconds after a shot: steady while firing, then run down to a stop. */
export const spin = (since: number): number => {
  const x = since / BEAT;
  const left = Math.max(0, 1 - (x - 1) / STOP);
  return ((2 * Math.PI) / 3) * (x < 1 ? x : 1 + (COAST - 1) * (1 - left * left));
};

/** How hot the barrels glow then: 2 firing, 1 just after, 0 cold. */
export const heat = (since: number): 0 | 1 | 2 => (since < 0.12 ? 2 : since < 0.4 ? 1 : 0);
