// The tactics camera: a target on the fights' level, a yaw, a height over it and a pitch. Pure
// maths, no DOM (camera.test.ts).
import { HIGH, LOW, PITCH, PITCH_HIGH, PITCH_LOW } from './data';

export interface Rts {
  /** The point looked at, metres (y is the fights' level). */
  x: number;
  y: number;
  z: number;
  /** Yaw, radians (0 faces -z, as the game's). */
  yaw: number;
  /** Metres over the target. */
  h: number;
  /** Pitch down, radians; undefined follows the zoom (PITCH_LOW to PITCH_HIGH). */
  pitch?: number;
}

export interface Box {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The pitch down: the one set, else the zoom's. */
export const pitchOf = (c: Rts) =>
  clamp(
    c.pitch ?? PITCH_LOW + ((PITCH_HIGH - PITCH_LOW) * (c.h - LOW)) / (HIGH - LOW),
    PITCH[0],
    PITCH[1],
  );

/** The eye over the target, and the game's yaw and pitch for it (negative looks down). */
export const eyeOf = (c: Rts) => {
  const p = pitchOf(c);
  const back = c.h / Math.tan(p);
  const [fx, fz] = [-Math.sin(c.yaw), -Math.cos(c.yaw)];
  return {
    pov: [c.x - fx * back, c.y + c.h, c.z - fz * back] as [number, number, number],
    yaw: c.yaw,
    pitch: -p,
  };
};

/** Moves the target by `right` and `ahead` metres along the view's axes on the ground, kept in `box`. */
export const pan = (c: Rts, right: number, ahead: number, box: Box) => {
  const [fx, fz] = [-Math.sin(c.yaw), -Math.cos(c.yaw)];
  c.x = clamp(c.x + fx * ahead - fz * right, box.x0, box.x1);
  c.z = clamp(c.z + fz * ahead + fx * right, box.z0, box.z1);
};

/** Zooms by `k` (over 1 climbs), within LOW and HIGH. */
export const zoom = (c: Rts, k: number) => {
  c.h = clamp(c.h * k, LOW, HIGH);
};

/** Tilts by `d` radians, within PITCH: from then on the pitch no longer follows the zoom. */
export const tilt = (c: Rts, d: number) => {
  c.pitch = clamp(pitchOf(c) + d, PITCH[0], PITCH[1]);
};
