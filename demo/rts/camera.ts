// The tactics camera: a target on the fights' level, a yaw, a height over it and a pitch. Pure
// maths, no DOM (camera.test.ts).
import type { WorldDef } from '../../src/shared/world';
import { BASES_MARGIN, HIGH, LOW, MARGIN, PITCH, PITCH_HIGH, PITCH_LOW, START } from './data';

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

/** Where the target may go on `def`: the brushes' box within the bases' box widened (the sea and the street stay out). */
export const boxOf = (def: WorldDef): Box => {
  const b = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
  for (const { min, max } of def.brushes) {
    b.x0 = Math.min(b.x0, min[0]);
    b.z0 = Math.min(b.z0, min[2]);
    b.x1 = Math.max(b.x1, max[0]);
    b.z1 = Math.max(b.z1, max[2]);
  }
  const [r, u] = [def.teams[0].base, def.teams[1].base];
  if (def.open) {
    // An open map (gen/open/) is played to its edges, wider than BASES_MARGIN round its flags.
    return { x0: b.x0 - MARGIN, z0: b.z0 - MARGIN, x1: b.x1 + MARGIN, z1: b.z1 + MARGIN };
  }
  return {
    x0: Math.max(b.x0 - MARGIN, Math.min(r[0], u[0]) - BASES_MARGIN),
    z0: Math.max(b.z0 - MARGIN, Math.min(r[2], u[2]) - BASES_MARGIN),
    x1: Math.min(b.x1 + MARGIN, Math.max(r[0], u[0]) + BASES_MARGIN),
    z1: Math.min(b.z1 + MARGIN, Math.max(r[2], u[2]) + BASES_MARGIN),
  };
};

/** The camera at the start on `def`: over the bases' middle, at the fights' level (the flags' mean height), START up. */
export const startOf = (def: WorldDef): Rts => {
  const [r, u] = [def.teams[0].base, def.teams[1].base];
  return { x: (r[0] + u[0]) / 2, y: (r[1] + u[1]) / 2, z: (r[2] + u[2]) / 2, yaw: 0, h: START };
};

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

/** Metres on the ground a CSS pixel covers, about. */
export const metresPx = (c: Rts): number => (c.h * 1.6) / innerHeight;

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
