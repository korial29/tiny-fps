// The moon's rover, shared by the host and the client's prediction: no DOM, no Node API.
// A body on four sprung wheels, driven by the keys and the look of the player at its wheel. Like
// move(), drive() is deterministic for a given state and input: the state is float32, so the
// driver's replay of unacked inputs lands where the host does.
//
// One clock a rover: the driver's inputs (ride(), on arrival at the host and in the predictor), or
// the host's tick while nobody drives. Nothing but drive() moves a driven rover, or the replay is
// no longer exact: no rover pushes another, no player pushes one. They are solid all the same: a
// rover stops on another as on a wall (drive()'s fleet), and a player on foot walks into its body
// and stands on it (hull(), move()'s bodies). A driver who hits a parked rover or a player is
// replayed exactly; one whose obstacle moves meanwhile is corrected by the next snapshot.

import { forward, gapTo, gravity, nearBody, norm, shove } from '../physics';
import { bound } from '../relief';
import { pilot } from '../ship/pilot';
import { KEY } from '../types';
import type { Input, Rover } from '../types';
import type { World } from '../world';
import { clamp } from '../maths/clamp';
import { ROVER, AI, BI, DROP, FLOATS, DT, f32, cos, min, max, abs, sqrt } from './constants';
import { at, corners, hulls } from './geometry';

/**
 * One step of 1 / TICK_HZ s, in place. `i` is the driver's input as the wire rounds it (FORWARD and
 * BACK the throttle, JUMP the handbrake, its yaw where the nose is steered to), or undefined with
 * nobody at the wheel: the brake is on. Reads only the rover, the input, the world and the
 * `fleet` (the map's rovers, itself skipped: walls it stops on, BOUNCE back, never pushed). Returns
 * whether it fell under the world's kill floor: the caller parks it again.
 *
 * The body is a point with a pitch and a roll on four springs. Each wheel reads the floor under
 * its hub; the four heights give the ground's slope, the springs push along its normal, and the
 * tyres work on the speed along the nose and across it. Yaw is steered, not simulated: the nose
 * turns toward the look as fast as the speed allows, and the tyres' grip decides how much of the
 * speed follows it. The rest drifts.
 */
export const drive = (
  r: Rover,
  i: Input | undefined,
  w: World,
  fleet: readonly Rover[] = [],
  crash?: (jolt: number) => void,
): boolean => {
  if (r.ship) {
    return pilot(r, i, w, fleet.filter(o => o !== r).flatMap(hulls), crash);
  }
  const { A, B, CMAX, K, D, KP2, KR2, HC, MU, MUL, TILT } = ROVER;
  const g = gravity(w);
  const keys = i ? i.keys : 0;
  const thr = (keys & KEY.FORWARD ? 1 : 0) - (keys & KEY.BACK ? 1 : 0);
  const hb = keys & KEY.JUMP;
  const boost = thr > 0 && keys & KEY.SPRINT;
  const [fx, fz] = forward(r.yaw);
  const [cp, cr] = [cos(r.pitch), cos(r.roll)];

  const c = corners(r, w);
  // The floor under each wheel, and its slope along the nose and across it: none while a wheel
  // hangs lower than its travel, over a drop or the void.
  const [g0, g1, g2, g3] = c.map(([, y, , k]) => k + y - DROP);
  const flat = c.some(k => k[3] < -CMAX);
  const sf = flat ? 0 : (g0 + g1 - g2 - g3) / (4 * A * cp);
  const sr = flat ? 0 : (g1 + g3 - g0 - g2) / (4 * B * cr);
  const ny = 1 / sqrt(sf * sf + sr * sr + 1);
  const nx = -(sf * fx - sr * fz) * ny;
  const nz = -(sf * fz + sr * fx) * ny;
  const along = (): number => r.vx * nx + r.vy * ny + r.vz * nz;

  // The bump stop: a spring squeezed past its travel lifts the body, which stops going down.
  const pen = max(0, ...c.map(k => k[3] - CMAX));
  if (pen) {
    r.y += pen;
    const v = min(0, along());
    r.vx -= v * nx;
    r.vy -= v * ny;
    r.vz -= v * nz;
  }

  // The springs, each damped by the speed its corner closes on the ground at.
  const vn = along();
  let [s, tp, tr] = [0, 0, 0];
  c.forEach(([, , , k], n) => {
    if (k > pen) {
      const f = max(0, K * (k - pen) - D * (vn + (AI[n] * cp * r.wp - BI[n] * cr * r.wr) * ny));
      s += f;
      tp += f * AI[n];
      tr += f * BI[n];
    }
  });
  r.vx += s * nx * DT;
  r.vy += (s * ny - g) * DT;
  r.vz += s * nz * DT;
  r.wp += (tp / KP2) * DT;
  r.wr -= (tr / KR2) * DT;
  const load = min(s / g, 2);

  if (load > 0) {
    const vl = r.vx * fx + r.vz * fz;
    const vs = r.vz * fx - r.vx * fz;
    // The front wheels turn toward the look, less at speed, and the other way in reverse.
    const err = i ? norm(i.yaw - r.yaw + Math.PI) - Math.PI : 0;
    const lock = clamp((ROVER.SK * err) / (1 + abs(vl) / ROVER.SV), -ROVER.SMAX, ROVER.SMAX);
    const turn = ROVER.SRATE * DT;
    r.steer += clamp((vl + thr < 0 ? -lock : lock) - r.steer, -turn, turn);
    // The handbrake lets the tail go: the nose comes round faster.
    const spin = clamp((vl * r.steer) / (2 * A), -ROVER.YMAX, ROVER.YMAX) * (hb ? ROVER.HBY : 1);
    r.wy += (spin - r.wy) * ROVER.YRESP * DT * min(1, load);
    // The engine fades to the top speed; against the motion it is the brake. The tyres pass on
    // what the load lets them.
    const grip = g * load * DT;
    const push =
      thr * vl < 0
        ? thr * ROVER.BRAKE
        : thr * ROVER.ENGINE * max(0, 1 - abs(vl) / (thr > 0 ? ROVER.VMAX : ROVER.VREV));
    let dl = clamp(push * DT, -MUL * grip, MUL * grip);
    if (boost) {
      dl += ROVER.BOOST * clamp(1 - vl / ROVER.VBOOST, 0, 1) * DT;
    }
    // Rolling drag, the handbrake (on with nobody at the wheel) and the grip sideways are capped
    // impulses, like GRIP in physics.ts: they stop a speed, they never turn it round.
    const drag = (ROVER.ROLL + (hb || !i ? ROVER.HB : 0)) * load * DT;
    dl -= clamp(vl + dl, -drag, drag);
    const side = MU * grip * (hb ? ROVER.HBG : 1);
    const ds = -clamp(vs, -side, side);
    r.vx += dl * fx - ds * fz;
    r.vz += dl * fz + ds * fx;
    // The tyres push under the centre: the body squats, dives and leans.
    r.wp += (dl * HC) / KP2;
    r.wr -= (ds * HC) / KR2;
  } else {
    // No wheel down: it levels out.
    r.wp -= (ROVER.AK * r.pitch + ROVER.AC * r.wp) * DT;
    r.wr -= (ROVER.AK * r.roll + ROVER.AC * r.wr) * DT;
  }
  r.wp *= 1 - ROVER.AD * DT;
  r.wr *= 1 - ROVER.AD * DT;

  r.x += r.vx * DT;
  r.y += r.vy * DT;
  r.z += r.vz * DT;
  r.yaw = norm(r.yaw + r.wy * DT);
  r.pitch = clamp(r.pitch + r.wp * DT, -TILT, TILT);
  r.roll = clamp(r.roll + r.wr * DT, -TILT, TILT);
  if (abs(r.pitch) === TILT && r.pitch * r.wp > 0) {
    r.wp = 0;
  }
  if (abs(r.roll) === TILT && r.roll * r.wr > 0) {
    r.wr = 0;
  }

  // What the walls and the other vehicles take from the speed on the level is the crash's jolt.
  const [vx0, vz0] = [r.vx, r.vz];
  // The body against the brushes. Its circles stand no lower than the highest floor under a wheel:
  // a brush the wheels are on, or one they climb (STEP_H over it, like a player), does not stop it.
  for (const a of ROVER.BODY) {
    const [x, y, z] = at(r, a, 0, -DROP);
    const [px, pz] = shove({ x, y: max(y, g0, g1, g2, g3), z }, w, ROVER.BODY_H, ROVER.RB);
    const d = px * px + pz * pz;
    if (d) {
      r.x += px;
      r.z += pz;
      const v = min(0, r.vx * px + r.vz * pz) / d;
      r.vx -= v * px;
      r.vz -= v * pz;
    }
  }
  // The other rovers, each circle against their hulls; on the axis, out by the other's right. A
  // touch closer than a tenth of a millimetre is no overlap: the float32 rounding of the other's
  // own way out does not push this one.
  for (const o of fleet) {
    if (o === r) {
      continue;
    }
    for (const h of hulls(o)) {
      for (const a of ROVER.BODY) {
        const [x, y, z] = at(r, a, 0, -DROP);
        const reach = ROVER.RB + h.r;
        if (!nearBody(h, x, z, reach)) {
          continue;
        }
        const [dx, dz, oy] = gapTo(h, x, z);
        const d = sqrt(dx * dx + dz * dz);
        if (d >= reach - 1e-4 || oy >= y + ROVER.BODY_H || oy + h.h <= y) {
          continue;
        }
        const [ox, oz] = forward(o.yaw);
        const [nx, nz] = d ? [dx / d, dz / d] : [-oz, ox];
        r.x += nx * (reach - d);
        r.z += nz * (reach - d);
        const v = min(0, r.vx * nx + r.vz * nz) * (1 + ROVER.BOUNCE);
        r.vx -= v * nx;
        r.vz -= v * nz;
      }
    }
  }
  bound(r, w);
  const jolt = sqrt((r.vx - vx0) ** 2 + (r.vz - vz0) ** 2);
  if (crash && jolt > ROVER.CRASH) {
    crash(jolt);
  }
  for (const k of FLOATS) {
    r[k] = f32(r[k]);
  }
  return r.y < w.def.floor;
};
