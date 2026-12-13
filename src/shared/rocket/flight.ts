// How a rocket and a bouncing grenade fly, a tick at a time. In float32, so the shooter's client
// flies his own the way the host does. No DOM, no Node API.
import { BOUNCER, BOUNCER_KEEP, ROCKET_RANGE, ROCKET_SPEED } from './constants';
import { TICK_HZ } from '../constants/core';
import { faceOf } from '../flak/bounce';
import { gravity } from '../physics';
import { girthOf, tallOf } from '../survival/crawler/body';
import { cylinder, fly } from '../plasma';
import type { Flying } from '../plasma';
import type { PlayerState } from '../types';
import type { World } from '../world';

type Vec3 = [number, number, number];

/** A bundle's radius (m), the metres of flight it opens over, and how far it turns a metre (radians). */
const [BUNDLE_R, OPEN, TURN] = [0.22, 4, 0.5];
/** Metres a grenade is put off the face it met, so it does not start inside it. */
const OFF = 1e-3;
/** The bounces of a grenade in one tick at most, and the speed (m/s) under which one on a floor lies still. */
const [HOPS, STILL] = [4, 1];

const { fround, sin, cos } = Math;

/** Keeps the flight's numbers in float32. */
const round = (b: Flying) => {
  [b.x, b.y, b.z, b.dx, b.dy, b.dz, b.left] = [b.x, b.y, b.z, b.dx, b.dy, b.dz, b.left].map(fround);
};

/** Where a rocket of a bundle is off its look after `s` metres, across it and up it. */
const offset = (phase: number, s: number): [number, number] => {
  const r = BUNDLE_R * Math.min(1, s / OPEN);
  return [r * cos(phase + s * TURN), r * sin(phase + s * TURN)];
};

/** One tick of the rocket `b`: straight on, or turning round the look with its bundle. */
const cruise = (w: World, b: Flying, foes: PlayerState[]): PlayerState | undefined => {
  const step = ROCKET_SPEED / TICK_HZ;
  if (b.bundle) {
    const [yaw, pitch, phase] = b.bundle;
    const [sy, cy, sp, cp] = [sin(yaw), cos(yaw), sin(pitch), cos(pitch)];
    const s = ROCKET_RANGE - b.left;
    const [from, to] = [offset(phase, s), offset(phase, s + step)];
    const [a, u] = [to[0] - from[0], to[1] - from[1]];
    const d: Vec3 = [
      -sy * cp * step + cy * a + sy * sp * u,
      sp * step + cp * u,
      -cy * cp * step - sy * a + cy * sp * u,
    ];
    const n = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
    [b.dx, b.dy, b.dz] = [d[0] / n, d[1] / n, d[2] / n];
  }
  const hit = fly(w, b, step, foes);
  round(b);
  return hit;
};

/** Turns the grenade `b` off the face it has just met, with BOUNCER_KEEP of its speed. */
const bounce = (w: World, b: Flying) => {
  const d: Vec3 = [b.dx, b.dy, b.dz];
  const at: Vec3 = [b.x - d[0] * OFF, b.y - d[1] * OFF, b.z - d[2] * OFF];
  const axis = faceOf(w, at, d, 0);
  const out: Vec3 = [0, 0, 0];
  if (axis < 0) {
    // A slope met nearly along it, or the edge of space: back the way it came.
    [d[0], d[1], d[2]] = [-d[0], -d[1], -d[2]];
  } else {
    d[axis] = -d[axis];
    out[axis] = Math.sign(d[axis]) * OFF;
  }
  [b.dx, b.dy, b.dz] = d;
  [b.x, b.y, b.z] = [at[0] + out[0], at[1] + out[1], at[2] + out[2]];
  b.v! *= BOUNCER_KEEP;
  if (b.v! < STILL && axis === 1 && d[1] > 0) {
    b.v = 0;
  }
};

/**
 * One tick of the grenade `b`, a point against the map: its `left` is the ticks of its fuse. Once
 * still on a floor it lies there, and still bursts on a foe who walks into it.
 */
const hop = (w: World, b: Flying, foes: PlayerState[]): PlayerState | undefined => {
  const fuse = b.left - 1;
  let hit: PlayerState | undefined;
  if (b.v) {
    const [vx, vy, vz] = [b.dx * b.v, b.dy * b.v - gravity(w) / TICK_HZ, b.dz * b.v];
    b.v = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
    [b.dx, b.dy, b.dz] = [vx / b.v, vy / b.v, vz / b.v];
    let go = b.v / TICK_HZ;
    for (let k = 0; k < HOPS && go > 0 && b.v; k++) {
      b.left = go;
      hit = fly(w, b, go, foes);
      if (hit || !b.burst) {
        break;
      }
      go = b.left * BOUNCER_KEEP;
      bounce(w, b);
      b.burst = false;
    }
    b.v = fround(b.v);
  } else {
    const o: Vec3 = [b.x, b.y, b.z];
    hit = foes.find(f => cylinder(o, [0, 1, 0], f, girthOf(f), tallOf(f)) === 0);
  }
  b.left = fuse;
  b.burst = !!hit || fuse <= 0;
  round(b);
  return hit;
};

/** One tick of a rocket or a grenade of the launcher: the foe it burst on, if any. */
export const soar = (w: World, b: Flying, foes: PlayerState[]): PlayerState | undefined =>
  (b.power === BOUNCER ? hop : cruise)(w, b, foes);
