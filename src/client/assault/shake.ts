// The mounted gun's kick in its gunner's own eyes (the user, 2026-12-23: "a slight tremor, for a feeling of
// power"): each bolt drives the gun and one of its barrels back, left and right in turn, and jolts the eye, the view's roll and its width, unevenly, and
// they settle once the fire stops. The drawing alone, and never the look: what is under the reticle stays there.
import { GUN_RATE } from '../../shared/assault/data';
import { SHAKE } from './data';

/** What the shake adds: the gun's recoil and its left and right barrels' own (metres back), the eye's shift (right, up, metres), the roll (radians), the field of view (degrees). */
export interface Shake {
  back: number;
  barrels: [number, number];
  /** Whether a bolt left this frame, and the barrel the last one left by (0 left, 1 right). */
  shot: boolean;
  side: number;
  x: number;
  y: number;
  roll: number;
  fov: number;
}

/** The shake of the gun held, by its heat as predicted: it rises on the ticks that fire. */
export const createShake = (random: () => number = Math.random) => {
  const s: Shake = { shot: false, side: 1, back: 0, barrels: [0, 0], x: 0, y: 0, roll: 0, fov: 0 };
  let [heat, live, beat] = [-1, 0, 0];
  /** One bolt: the barrels back, the rest thrown aside at random. */
  const bolt = (k: number) => {
    const aside = () => (random() * 2 - 1) * k;
    s.shot = true;
    s.side = 1 - s.side;
    s.barrels[s.side] = SHAKE.stroke;
    s.back = SHAKE.back * (0.75 + 0.25 * random());
    s.x += aside() * SHAKE.eye;
    s.y += (0.4 + 0.6 * random()) * k * SHAKE.eye;
    s.roll += aside() * SHAKE.roll;
    s.fov += k * SHAKE.fov;
  };
  /** The shake `dt` s on: `held` the gun (undefined off one: none at once), `zoom` 0 to 1; a rise counts for `hold` s. */
  return (
    held: { heat: number; hot: boolean } | undefined,
    dt: number,
    zoom = 0,
    hold = SHAKE.hold,
  ): Shake => {
    s.shot = false;
    if (!held) {
      [heat, live, beat] = [-1, 0, 0];
      return Object.assign(s, { back: 0, barrels: [0, 0], x: 0, y: 0, roll: 0, fov: 0 });
    }
    const settle = Math.exp(-dt * SHAKE.settle);
    s.back *= settle;
    s.barrels[0] *= settle;
    s.barrels[1] *= settle;
    s.x *= settle;
    s.y *= settle;
    s.roll *= settle;
    s.fov *= settle;
    // Frames come faster than ticks: a rise holds for a moment.
    live = heat >= 0 && held.heat > heat ? hold : held.hot ? 0 : live - dt;
    heat = held.heat;
    if (live <= 0) {
      beat = 1;
      return s;
    }
    beat += dt * GUN_RATE;
    if (beat >= 1) {
      beat %= 1;
      bolt(1 - (1 - SHAKE.zoomed) * zoom);
    }
    return s;
  };
};
