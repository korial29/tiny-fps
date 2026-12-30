// Kazehime's blades of wind (docs/KAZEHIME.md): where each blade of a throw is at an age, and whom it meets.
// Pure functions of the throw as the wire has it: the room hits with them, the client draws with them, the
// bots dodge with them.
import { turn } from '../../bot/geometry';
import { PLAYER_R, TICK_HZ } from '../../constants/core';
import { forward } from '../../physics/maths';
import type { Gale } from '../../types';
import { ray } from '../../world';
import type { World } from '../../world';
import { yawOff, yawOn } from '../orbs';
import { CRESCENTS, DROP, FEATHERS, GALE, GRACE, LEAVE, THICK, WHEEL } from './data';

/** A place as the wire keeps it, to the centimetre: the host plays by it too, so both sides have the same. */
export const cm = (m: number): number => Math.round(m * 100) / 100;

/** A throw just told from (x, y, z), `y` her hands', toward `yaw`. */
export const gale = (kind: number, x: number, y: number, z: number, yaw: number): Gale => ({
  kind,
  t: 0,
  yaw: yawOff(yawOn(yaw)),
  x: cm(x),
  y: cm(y),
  z: cm(z),
});

/** A kind's flight and its blade's size: told, its speed, its range, half its width (none for the wheel's ring), how high it stands. */
interface Cut {
  wind: number;
  v: number;
  range: number;
  hit: number;
  half: number;
  h: number;
}
const CUTS: Readonly<Record<number, Cut>> = {
  [GALE.FLAT]: { ...CRESCENTS, ...CRESCENTS.flat },
  [GALE.EDGE]: { ...CRESCENTS, ...CRESCENTS.edge },
  [GALE.FAN]: FEATHERS,
  [GALE.WHEEL]: { ...WHEEL, half: 0 },
};
export const cutOf = (kind: number): Cut => CUTS[kind];

/** How far from her axis the blades of a throw of `kind` are, `t` ticks after it was told (any fraction). */
export const reachOf = (kind: number, t: number): number => {
  const { wind, v } = CUTS[kind];
  return LEAVE + (v * Math.max(0, t - wind)) / TICK_HZ;
};

/** Ticks a throw lasts, told to its end. */
export const spanOf = (kind: number): number => {
  const { wind, v, range } = CUTS[kind];
  return wind + Math.ceil(((range - LEAVE) * TICK_HZ) / v);
};

/** The height of a blade's foot `r` metres out, thrown from hands at `y` over the floor `floor`. */
export const footOf = (y: number, floor: number, r: number): number => {
  const u = Math.max(0, Math.min(1, (r - LEAVE) / DROP));
  return floor + (y - floor) * (1 - u * u * (3 - 2 * u));
};

/** The ways its blades go; none for the wheel. */
export const waysOf = (g: Pick<Gale, 'kind' | 'yaw'>): number[] =>
  g.kind === GALE.WHEEL
    ? []
    : g.kind === GALE.FAN
      ? Array.from(
          { length: FEATHERS.n },
          (_, k) => g.yaw + (k - (FEATHERS.n - 1) / 2) * FEATHERS.apart,
        )
      : [g.yaw];

/** Radians from the bearing `yaw` to the middle of the wheel's nearest door, positive to its left. */
export const doorOff = (g: Pick<Gale, 'yaw'>, yaw: number): number =>
  Array.from({ length: WHEEL.doors }, (_, k) =>
    turn(yaw, g.yaw + (k * 2 * Math.PI) / WHEEL.doors),
  ).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));

/** Whether a box between where it left and (x, z) has stopped a blade there: a cover shelters whoever stands behind it. */
export const stops = (w: World, g: Gale, floor: number, x: number, z: number): boolean => {
  const [dx, dz] = [x - g.x, z - g.z];
  const d = Math.hypot(dx, dz);
  const up = floor + (g.kind === GALE.FLAT ? 0.35 : 1);
  return d > 1e-3 && ray(w, [g.x, up, g.z], [dx / d, 0, dz / d], d) < d - 1e-3;
};

/** Whether a blade `half` its half width, `r` metres out from (x, z) along `yaw`, meets on the plan a body so far off (`dx`, `dz`) from there. */
export const crosses = (yaw: number, r: number, half: number, dx: number, dz: number): boolean => {
  const [fx, fz] = forward(yaw);
  const body = PLAYER_R - GRACE;
  return (
    Math.abs(dx * fx + dz * fz - r) <= THICK + body && Math.abs(dx * fz - dz * fx) <= half + body
  );
};

/** Whether throw `g`, at the age `t`, meets the body `tall` metres high whose feet are at (x, y, z); no wall here (stops()). */
export const galeMeets = (
  g: Gale,
  t: number,
  floor: number,
  { x, y, z }: { x: number; y: number; z: number },
  tall: number,
): boolean => {
  const cut = CUTS[g.kind];
  const r = reachOf(g.kind, t);
  if (t < cut.wind || r > cut.range) {
    return false;
  }
  const foot = footOf(g.y, floor, r);
  if (y >= foot + cut.h || y + tall <= foot) {
    return false;
  }
  const [dx, dz] = [x - g.x, z - g.z];
  const body = PLAYER_R - GRACE;
  if (g.kind === GALE.WHEEL) {
    const d = Math.hypot(dx, dz);
    return (
      Math.abs(d - r) <= THICK + body && Math.abs(doorOff(g, Math.atan2(-dx, -dz))) > WHEEL.open / 2
    );
  }
  return waysOf(g).some(a => crosses(a, r, cut.half, dx, dz));
};
