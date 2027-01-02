// The moon's spaceship, shared by the host and the client's prediction: no DOM, no Node API.
// A combat ship on each landing pad, flown by one pilot with the arcade controls of docs/MOON.md
// (the look aims the nose, W and S thrust and brake, A and D slide, Space and C climb and sink,
// Shift boosts). It is a Rover with `ship` set: the same seats, snapshot slot, prediction and
// camera; rover.ts hands it to pilot() wherever it would drive() a rover. Like drive(), pilot() is
// deterministic for a given state and input: the state is float32 after every step.
//
// The flight has a limit: a ceiling CEIL metres over the crater's floor and an ellipse EDGE of the
// crater's bound. Inside WARN of either the climb or the way out fades; past it the ship is braked
// and pushed back, and the HUD warns (limits()). Past the world's seam (ORBIT.SEAM) the ship is in
// space, up to the ceiling at ORBIT.TOP: altitude() is how high that is drawn.

import { ORBIT } from '../constants/core';
import { floorAt, gapTo, gravity, nearBody, norm, shove } from '../physics';
import type { Body } from '../physics';
import { bound } from '../relief';
import { KEY } from '../types';
import type { Input, Rover } from '../types';
import { near } from '../world';
import type { World } from '../world';
import { clamp } from '../maths/clamp';
import { point } from './axes';
import {
  COLLISION_REACH,
  DT,
  FLOATS,
  SHIP,
  TIP,
  TOUCH,
  WING_H,
  abs,
  cos,
  f32,
  max,
  min,
  section,
  sin,
  sqrt,
} from './constants';
import type { Vec3 } from './constants';

/** The height from which the globe is alone, and how steeply altitude() grows past it. */
const FREE = ORBIT.SEAM + ORBIT.FADE;
const GROWTH = Math.log(ORBIT.ALT / FREE);
/** The share of the growth that leaves FREE at a metre a metre; the rest comes in by the power BEND. */
const LINEAR = (ORBIT.TOP - FREE) / (FREE * GROWTH);
const BEND = 2;

/**
 * The height `y` as it is drawn and shown: itself until the ground has faded into the globe
 * (ORBIT.FADE over the seam), then growing ever faster, with no jump in speed, to ORBIT.ALT at
 * ORBIT.TOP. Space is small to fly through and looks high.
 */
export const altitude = (y: number): number => {
  if (y <= FREE) {
    return y;
  }
  const t = Math.min((y - FREE) / (ORBIT.TOP - FREE), 1);
  return FREE * Math.exp(GROWTH * (LINEAR * t + (1 - LINEAR) * t ** BEND));
};

/**
 * How near the ship is to its limits, each 0 inside and 1 at the limit (more past it): the ceiling
 * and the edge of the crater. For the HUD.
 */
export const limits = (r: Pick<Rover, 'x' | 'y' | 'z'>, w: World): [up: number, out: number] => {
  const up = (r.y - SHIP.CEIL + SHIP.WARN) / SHIP.WARN;
  const e = edge(r, w);
  return [max(0, up), e ? max(0, (e[0] - e[1] + SHIP.WARN) / SHIP.WARN) : 0];
};

/**
 * The ship against the crater's edge: its distance from the bound's centre and the edge's along the
 * same line, and the unit way out on the floor plane. Undefined on a map without a relief.
 */
const edge = (
  r: Pick<Rover, 'x' | 'z'>,
  w: World,
): [d: number, at: number, nx: number, nz: number] | undefined => {
  if (!w.relief) {
    return undefined;
  }
  const [cx, cz, a, b] = w.relief.bound;
  const [dx, dz] = [r.x - cx, r.z - cz];
  const d = sqrt(dx * dx + dz * dz);
  if (!d) {
    return [0, SHIP.EDGE * min(a, b), 1, 0];
  }
  const [ux, uz] = [dx / d, dz / d];
  // Where the line from the centre meets the shrunk ellipse.
  const at = SHIP.EDGE / sqrt((ux * ux) / (a * a) + (uz * uz) / (b * b));
  return [d, at, ux, uz];
};

/** The lowest bottom of a brush over the circle round (x, z) between y0 and y1, or y1. */
const roof = (w: World, x: number, z: number, y0: number, y1: number): number => {
  let top = y1;
  for (const i of near(w, x, z, SHIP.R)) {
    const { min: lo, max: hi } = w.def.brushes[i];
    if (
      x > lo[0] - SHIP.R &&
      x < hi[0] + SHIP.R &&
      z > lo[2] - SHIP.R &&
      z < hi[2] + SHIP.R &&
      lo[1] > y0 &&
      lo[1] < top
    ) {
      top = lo[1];
    }
  }
  return top;
};

/**
 * One step of 1 / TICK_HZ s, in place. `i` is the pilot's input as the wire rounds it, or
 * undefined with nobody at the stick: the engines are off and it falls under the map's gravity to
 * a floor, a wreck as well. Returns whether it fell under the kill floor: the caller docks it
 * again.
 *
 * The nose turns toward the look as fast as the rates allow and banks into the turn; the thrust
 * is along the nose, sideways and straight up, against a drag that sets the top speed. Piloted,
 * the engines hold it against gravity: it hovers with no key held. On a floor it rests on its
 * skids, level.
 */
export const pilot = (
  r: Rover,
  i: Input | undefined,
  w: World,
  others: readonly Body[] = [],
  crash?: (jolt: number) => void,
): boolean => {
  const keys = i ? i.keys : 0;
  const on = (k: number) => (keys & k ? 1 : 0);
  const thr = on(KEY.FORWARD) - on(KEY.BACK);
  const side = on(KEY.RIGHT) - on(KEY.LEFT);
  const lift = on(KEY.JUMP) - on(KEY.CROUCH);
  const boost = on(KEY.SPRINT) && thr > 0 ? SHIP.BOOST : 1;
  const landed = r.steer < 0;

  // The nose toward the look; on a floor it does not dip into it.
  if (i) {
    const ey = norm(i.yaw - r.yaw + Math.PI) - Math.PI;
    const tp = clamp(i.pitch, landed ? 0 : -SHIP.PMAX, SHIP.PMAX);
    const k = min(1, SHIP.RESP * DT);
    r.wy += (clamp(SHIP.TURN * ey, -SHIP.YRATE, SHIP.YRATE) - r.wy) * k;
    r.wp += (clamp(SHIP.TURN * (tp - r.pitch), -SHIP.PRATE, SHIP.PRATE) - r.wp) * k;
  } else {
    r.wy *= 1 - min(1, SHIP.RESP * DT);
    r.wp = landed ? -SHIP.TURN * r.pitch : r.wp * (1 - min(1, SHIP.RESP * DT));
  }
  const bank = landed ? 0 : clamp(-SHIP.BANK * r.wy + SHIP.SLIDE * side, -SHIP.RMAX, SHIP.RMAX);
  r.wr = (bank - r.roll) * SHIP.RRESP;

  // The forces: the thrust along the nose, the slide along the level right, the lift straight up.
  const [sy, cy, sp, cp] = [sin(r.yaw), cos(r.yaw), sin(r.pitch), cos(r.pitch)];
  const a: Vec3 = i
    ? [
        -sy * cp * thr * SHIP.ACC * boost + cy * side * SHIP.STRAFE,
        sp * thr * SHIP.ACC * boost + lift * SHIP.LIFT,
        -cy * cp * thr * SHIP.ACC * boost - sy * side * SHIP.STRAFE,
      ]
    : [0, -gravity(w), 0];

  // The limits: the climb fades under the ceiling and the way out near the edge; past them a push
  // back, and the speed out braked.
  const over = r.y - SHIP.CEIL;
  if (a[1] > 0) {
    a[1] *= clamp(-over / SHIP.WARN, 0, 1);
  }
  if (over > 0) {
    a[1] -= SHIP.PUSH * over;
    if (r.vy > 0) {
      r.vy *= 1 - min(1, SHIP.BRAKE * DT);
    }
  }
  const e = edge(r, w);
  if (e) {
    const [d, at, nx, nz] = e;
    const out = a[0] * nx + a[2] * nz;
    const past = d - at;
    if (out > 0) {
      const k = 1 - clamp(-past / SHIP.WARN, 0, 1);
      a[0] -= out * nx * k;
      a[2] -= out * nz * k;
    }
    if (past > 0) {
      a[0] -= SHIP.PUSH * past * nx;
      a[2] -= SHIP.PUSH * past * nz;
      const v = r.vx * nx + r.vz * nz;
      if (v > 0) {
        const k = v * min(1, SHIP.BRAKE * DT);
        r.vx -= k * nx;
        r.vz -= k * nz;
      }
    }
  }

  const drag = i ? SHIP.ACC / SHIP.VMAX : SHIP.DRIFT;
  const level = drag + (i && !thr && !side ? SHIP.HOLD : 0);
  const climb = drag + (i && !thr && !lift ? SHIP.HOVER : 0);
  r.vx += (a[0] - r.vx * level) * DT;
  r.vy += (a[1] - r.vy * climb) * DT;
  r.vz += (a[2] - r.vz * level) * DT;
  if (landed) {
    // The skids on the floor: what the thrust does not push slides out.
    const k = 1 - min(1, SHIP.SKID * DT);
    r.vx *= thr || side ? 1 : k;
    r.vz *= thr || side ? 1 : k;
  }

  r.x += r.vx * DT;
  r.y += r.vy * DT;
  r.z += r.vz * DT;
  r.yaw = norm(r.yaw + r.wy * DT);
  r.pitch = clamp(r.pitch + r.wp * DT, -SHIP.PMAX, SHIP.PMAX);
  r.roll += r.wr * DT;
  r.y = min(r.y, SHIP.CEIL + SHIP.OVER);
  if (e) {
    const [d, at, nx, nz] = edge(r, w)!;
    if (d > at + SHIP.OVER) {
      r.x -= nx * (d - at - SHIP.OVER);
      r.z -= nz * (d - at - SHIP.OVER);
    }
  }

  // What the collisions take from the speed is the crash's jolt.
  const v0 = [r.vx, r.vy, r.vz];
  // The hull against the brushes and the ground: each circle along the nose stands on the highest
  // floor under it, stops under the lowest bottom over it, and is pushed out of the sides.
  let lifted = 0;
  for (const k of SHIP.BODY) {
    const [x, y, z] = point(r, 0, -SHIP.DROP, k);
    lifted = max(lifted, floorAt(w, x, z, y + 0.6) - y);
  }
  r.steer = 0;
  if (lifted > 0) {
    r.y += lifted;
    r.vy = max(r.vy, 0);
    // Landed: -1 until a step leaves the floor.
    r.steer = r.vy > 0.5 ? 0 : -1;
  }
  // The wings on the floor (the user, 2026-11-12: banked low, a tip went into the ground): the
  // undersides at TOUCH lift the ship over the highest floor under them. No landing: it flies on.
  let scraped = 0;
  for (const s of [-1, 1]) {
    for (const [x, edge] of TOUCH) {
      const [, le, te, , low] = section(x);
      const [px, py, pz] = point(r, s * x, low, edge < 0 ? te : edge > 0 ? le : (le + te) / 2);
      scraped = max(scraped, floorAt(w, px, pz, py + 1) - py);
    }
  }
  if (scraped > 0) {
    r.y += scraped;
    r.vy = max(r.vy, 0);
  }
  for (const k of SHIP.BODY) {
    const [x, y, z] = point(r, 0, -SHIP.DROP, k);
    const top = roof(w, x, z, y + 0.6, y + SHIP.H);
    if (top < y + SHIP.H) {
      r.y -= y + SHIP.H - top;
      r.vy = min(r.vy, 0);
    }
  }
  for (const k of SHIP.BODY) {
    const [x, y, z] = point(r, 0, -SHIP.DROP, k);
    const [px, pz] = shove({ x, y: y + 0.6, z }, w, SHIP.H - 0.6, SHIP.R, !!w.def.open);
    const d = px * px + pz * pz;
    if (d) {
      r.x += px;
      r.z += pz;
      const v = min(0, r.vx * px + r.vz * pz) / d;
      r.vx -= v * px;
      r.vz -= v * pz;
    }
  }
  // The wing tips against the brushes' sides, as the hull's circles.
  for (const s of [-1, 1]) {
    const [, le, te, , low] = section(TIP.X);
    const [x, y, z] = point(r, s * TIP.X, low, (le + te) / 2);
    const [px, pz] = shove({ x, y, z }, w, WING_H, TIP.R, !!w.def.open);
    const d = px * px + pz * pz;
    if (d) {
      r.x += px;
      r.z += pz;
      const v = min(0, r.vx * px + r.vz * pz) / d;
      r.vx -= v * px;
      r.vz -= v * pz;
    }
  }
  // The other vehicles: the hull's circles and the wing tips against their bodies; on their axis,
  // out by their right. Like a rover, a ship never pushes another: it stops on it, BOUNCE of its
  // speed into it sent back.
  if (others.length) {
    const [, le, te, , low] = section(TIP.X);
    const mine: [number, number, number, number, number][] = [
      ...SHIP.BODY.map((k): [number, number, number, number, number] => [
        0,
        -SHIP.DROP,
        k,
        SHIP.R,
        SHIP.H,
      ]),
      [-TIP.X, low, (le + te) / 2, TIP.R, WING_H],
      [TIP.X, low, (le + te) / 2, TIP.R, WING_H],
    ];
    for (const o of others) {
      if (!nearBody(o, r.x, r.z, COLLISION_REACH + o.r)) {
        continue;
      }
      for (const [b, u, k, rad, h] of mine) {
        const [x, y, z] = point(r, b, u, k);
        const reach = rad + o.r;
        if (!nearBody(o, x, z, reach)) {
          continue;
        }
        const [dx, dz, oy] = gapTo(o, x, z);
        const d = sqrt(dx * dx + dz * dz);
        if (d >= reach - 1e-4 || oy >= y + h || oy + o.h <= y) {
          continue;
        }
        const [nx, nz] = d ? [dx / d, dz / d] : [cos(r.yaw), -sin(r.yaw)];
        r.x += nx * (reach - d);
        r.z += nz * (reach - d);
        const v = min(0, r.vx * nx + r.vz * nz) * (1 + SHIP.BOUNCE);
        r.vx -= v * nx;
        r.vz -= v * nz;
      }
    }
  }
  bound(r, w);
  const jolt = sqrt((r.vx - v0[0]) ** 2 + ((r.vy - v0[1]) / 2) ** 2 + (r.vz - v0[2]) ** 2);
  if (crash && jolt > SHIP.CRASH) {
    crash(jolt);
  }
  if (abs(r.roll) < 1e-6) {
    r.roll = 0;
  }
  for (const k of FLOATS) {
    r[k] = f32(r[k]);
  }
  return r.y < w.def.floor;
};
