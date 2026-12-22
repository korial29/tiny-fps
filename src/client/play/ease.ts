// Two states of a player or a rover, and what is drawn between them (predict.ts). No DOM.
import { TAU, norm } from '../../shared/physics';
import type { PlayerState, Rover, SnapPlayer } from '../../shared/types';
import { easeBow } from '../ninja/eased';

type Point = { x: number; y: number; z: number };

/** A copy of the player without the ack and the tackler a snapshot adds. */
export const state = (s: SnapPlayer | PlayerState): PlayerState => {
  const p: PlayerState & { ack?: number; by?: number } = { ...s };
  delete p.ack;
  delete p.by;
  return p;
};

/** The point a share t of the way from a to b. */
export const mid = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
});

/** The angle a share t of the way from a to b along the shortest arc. */
const turn = (a: number, b: number, t: number): number =>
  norm(a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * t);

/** The place and the yaw, a to b by t, the yaw along the shortest arc. */
const between = (a: PlayerState, b: PlayerState, t: number) => ({
  ...mid(a, b, t),
  yaw: turn(a.yaw, b.yaw, t),
});
/**
 * a to b by t, positions and pitch linearly, yaw along the shortest arc; the bow's draw and nock
 * eased for display (easeBow()).
 */
export const lerp = (a: PlayerState, b: PlayerState, t: number): PlayerState => ({
  ...b,
  // A survival zombie starts to rise where its victim's body lies, at once: no way there from the
  // lair its crawler waited in.
  ...(b.rise && !a.rise ? { x: b.x, y: b.y, z: b.z, yaw: b.yaw } : between(a, b, t)),
  ...easeBow(a, b, t),
  pitch: a.pitch + (b.pitch - a.pitch) * t,
});

/**
 * The rover a share t of the way from a to b: b itself from 1 on, the seats and the damage b's. A
 * wreck parked afresh is not drawn on the way back to its spawn.
 */
export const mix = (a: Rover, b: Rover, t: number): Rover => {
  const out = { ...b };
  if (t < 1 && !(a.wreck && !b.wreck)) {
    for (const k of 'x y z vx vy vz pitch roll wy wp wr steer'.split(' ') as 'x'[]) {
      out[k] = a[k] + (b[k] - a[k]) * t;
    }
    out.yaw = turn(a.yaw, b.yaw, t);
  }
  return out;
};
