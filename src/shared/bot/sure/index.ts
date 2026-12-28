// An ordered bot's jumps always succeed (the user, 2026-12-22). The host alone runs this, after the
// bot's own step (room/bots.ts), never the shared move(): no client replays a bot, it draws him
// between two snapshots, so a bent flight reads as a flight where a jump in place would not. Falling
// with nothing to stand on where its way means it to come down, the body's speed is bent a little a
// tick into the arc that ends on the nearest edge of that floor; the physics still fly it, so it goes
// through no wall. Only when the arcs fail is it put on the edge. A body an enemy threw (a tackle, a
// bump, a hook, a shock, a blast: all stumbles, PlayerState.stun) falls as anyone, till it stands
// again. Pure, no DOM, no Node API.
import { AIR_JUMPS, GRAB_MAX, GRAB_MIN } from '../../constants/movement';
import { PLAYER_H, PLAYER_R, STEP_H, TICK_HZ } from '../../constants/core';
import { PASS, WADE, barred, heightAt, locate } from '../../nav';
import type { Nav, Vec3 } from '../../nav';
import { floorAt, gravity } from '../../physics';
import { clear } from '../../physics/collision';
import { surface } from '../../physics/control';
import { enter } from '../../physics/state';
import { EV, MODE, SIDE } from '../../types';
import type { PlayerState } from '../../types';
import type { World } from '../../world';
import { flat } from '../geometry';
import {
  BEND,
  DIP,
  FREE,
  HELD,
  HIGH,
  INSET,
  LAST,
  LEVEL,
  LOOK,
  LOOK_FAR,
  LOWER,
  PACE,
  PEAK,
  SHORTEST,
  SINK,
  SPREAD,
  STILL,
  TRIES,
} from './data';

/** Where a bot's way means it to come down (Bot.comesDown()). */
export interface Landing {
  to: Vec3;
  /** Flying a leg: its floor alone will do. Else the floor it left does too. */
  leg: boolean;
  /** The leg still has a move to come in the air: a dash, a second jump, a wall-run, a hold. */
  busy: boolean;
}

/**
 * The floor a falling body comes down on, its speed kept: its height, or undefined for none. A
 * wall on the way stops it there, falling on, unless it is the face of the floor at `top`, within
 * the hands' reach: it takes the edge and climbs (physics/ledge.ts). Against the face already, it
 * would have taken it.
 */
const under = (p: PlayerState, w: World, top: number): number | undefined => {
  const g = gravity(w);
  const sea = w.def.water === undefined ? -Infinity : surface(w);
  const v = Math.hypot(p.vx, p.vz) || 1;
  const [sx, sz] = [(-p.vz / v) * PLAYER_R, (p.vx / v) * PLAYER_R];
  let [x, y, z] = [p.x, p.y, p.z];
  let stopped = false;
  for (let t = LOOK; t <= LOOK_FAR && y > w.def.floor; t += LOOK) {
    const [nx, nz] = [p.x + p.vx * t, p.z + p.vz * t];
    const ny = p.y + p.vy * t - (g * t * t) / 2;
    stopped ||= !clear(w, nx, nz, ny + STEP_H, ny + PLAYER_H);
    if (!stopped) {
      [x, z] = [nx, nz];
    } else if (t > 2 * LOOK && top - ny >= GRAB_MIN && top - ny <= GRAB_MAX) {
      return top;
    }
    const h = Math.max(
      floorAt(w, x, z, y + 0.05),
      floorAt(w, x + sx, z + sz, y + 0.05),
      floorAt(w, x - sx, z - sz, y + 0.05),
      sea,
    );
    if (h >= ny && h > w.def.floor) {
      return h;
    }
    y = ny;
  }
  return undefined;
};

/**
 * The point nearest `p` of the floor at `to`: of the rectangles a body walks to from there on the
 * level, INSET in from the edge where there is that much of it, with room to stand. Undefined off
 * the mesh, or with no room.
 */
export const edgeOf = (nav: Nav, w: World, to: Vec3, p: PlayerState): Vec3 | undefined => {
  const [first] = locate(nav, w, to);
  if (first < 0) {
    return undefined;
  }
  const seen = [first];
  let best: Vec3 | undefined;
  let least = Infinity;
  for (let k = 0; k < seen.length; k++) {
    const poly = nav.polys[seen[k]];
    const [x0, z0, x1, z1] = poly.q;
    const [ix, iz] = [Math.min(INSET, (x1 - x0) / 2), Math.min(INSET, (z1 - z0) / 2)];
    const x = Math.min(Math.max(p.x, x0 + ix), x1 - ix);
    const z = Math.min(Math.max(p.z, z0 + iz), z1 - iz);
    const y = heightAt(w, poly, x, z);
    const d = flat(p.x, p.z, x, z);
    if (
      d < least &&
      !poly.wet &&
      !poly.low &&
      y >= w.def.floor + WADE &&
      clear(w, x, z, y + STEP_H, y + PLAYER_H)
    ) {
      [best, least] = [[x, y, z], d];
    }
    for (const e of nav.out[seen[k]]) {
      if (
        e.pass === PASS.WALK &&
        !barred(w, nav.polys[e.to]) &&
        seen.length < SPREAD &&
        !seen.includes(e.to)
      ) {
        const [mx, mz] = [(e.a![0] + e.b![0]) / 2, (e.a![1] + e.b![1]) / 2];
        if (Math.abs(heightAt(w, nav.polys[e.to], mx, mz) - to[1]) <= LEVEL) {
          seen.push(e.to);
        }
      }
    }
  }
  return best;
};

/** `v` brought toward `want` by BEND at most. */
const bend = (v: number, want: number, most: number): number =>
  v + Math.max(-most, Math.min(most, want - v));

export class Sure {
  /** Where it last stood, or where its order found it in the air. */
  private floor?: Vec3;
  /** An enemy threw it, and it has not stood again since: its fall is its own. */
  private thrown = false;
  /** The arc its flight is bent to: where it ends and the ticks left of it. */
  private arc?: { to: Vec3; left: number };
  /** Where it was a tick ago on the arc, and the ticks in a row a wall or a ceiling has held it. */
  private was: Vec3 = [0, 0, 0];
  private held = 0;
  private tries = 0;

  /** Whether its flight is being bent. */
  get bent(): boolean {
    return !!this.arc;
  }

  /** Forgets the flight: no order any more, or a body put elsewhere. */
  clear(): void {
    this.floor = this.arc = undefined;
    this.thrown = false;
    this.tries = 0;
  }

  /** After the step of the body `p` that goes to `land`: bends its fall to a floor where it has none. */
  after(p: PlayerState, w: World, nav: Nav, land: Landing | undefined): void {
    if (p.down || p.ev & EV.RESPAWN) {
      this.clear();
      return;
    }
    if (p.stun) {
      this.thrown = true;
      this.arc = undefined;
    }
    if (p.ground) {
      this.floor = [p.x, p.y, p.z];
      this.thrown = p.stun > 0;
      this.arc = undefined;
      this.tries = 0;
      return;
    }
    // An order in mid-air: the floor nearest where it took it.
    this.floor ??= [p.x, p.y, p.z];
    // Bent along a wall, it flies on rather than run on it.
    if (this.arc && p.mode === MODE.WALLRUN) {
      enter(p, MODE.AIR);
    }
    if (p.mode !== MODE.AIR || this.thrown) {
      this.arc = undefined;
      return;
    }
    if (!this.arc && p.vy <= 0 && !this.made(p, w, land)) {
      this.aim(p, w, nav, land);
    }
    if (this.arc) {
      this.steer(p, w, nav, land);
    }
  }

  /** Whether the fall of `p` ends where it should, or a move of its leg may still take it there. */
  private made(p: PlayerState, w: World, land: Landing | undefined): boolean {
    const low = Math.min(this.floor![1], land?.to[1] ?? Infinity);
    if (land?.busy && p.y > low - DIP) {
      return true;
    }
    const h = under(p, w, land?.leg ? land.to[1] : -Infinity);
    return h !== undefined && (land?.leg ? Math.abs(h - land.to[1]) <= LEVEL : h >= low - LOWER);
  }

  /** The edge it comes down on: its leg's floor or the lower one it drops to, else the floor it left. */
  private edge(p: PlayerState, w: World, nav: Nav, land?: Landing): Vec3 | undefined {
    const left = this.floor!;
    const on = land && (land.leg || land.to[1] < left[1] - LOWER);
    return (on ? edgeOf(nav, w, land.to, p) : undefined) ?? edgeOf(nav, w, left, p);
  }

  /** Starts the arc from `p` to the edge: a fall's time where it is over it, else a jump's. */
  private aim(p: PlayerState, w: World, nav: Nav, land?: Landing): void {
    const to = this.edge(p, w, nav, land);
    if (!to || p.y - to[1] > HIGH) {
      return;
    }
    const g = gravity(w);
    const dy = to[1] - p.y;
    const fall = Math.max(p.vy ** 2 - 2 * g * dy, 0);
    const t =
      dy < -PEAK
        ? (p.vy + Math.sqrt(fall)) / g
        : (Math.sqrt(2 * g * (dy + PEAK)) + Math.sqrt(2 * g * PEAK)) / g;
    const s = Math.max(t, flat(p.x, p.z, to[0], to[2]) / PACE);
    this.arc = { to, left: Math.max(SHORTEST, Math.ceil(s * TICK_HZ)) };
    this.tries++;
  }

  /** One tick of the arc; at its end without a floor, another, and after TRIES the edge itself. */
  private steer(p: PlayerState, w: World, nav: Nav, land?: Landing): void {
    const moved = flat(p.x, p.z, this.was[0], this.was[2]) + Math.abs(p.y - this.was[1]);
    this.held = moved < STILL ? this.held + 1 : 0;
    this.was = [p.x, p.y, p.z];
    if (
      p.y < Math.min(w.def.floor + LAST, this.arc!.to[1] - LAST) ||
      this.held > HELD ||
      (this.arc!.left <= 0 && this.tries >= TRIES)
    ) {
      this.place(p, this.arc!.to);
      return;
    }
    if (this.arc!.left <= 0) {
      this.aim(p, w, nav, land);
    }
    const a = this.arc!;
    const t = a.left / TICK_HZ;
    const most = a.left <= FREE ? Infinity : BEND;
    p.vx = Math.fround(bend(p.vx, (a.to[0] - p.x) / t, most));
    p.vz = Math.fround(bend(p.vz, (a.to[2] - p.z) / t, most));
    p.vy = Math.fround(bend(p.vy, (a.to[1] - SINK - p.y) / t + (gravity(w) * t) / 2, most));
    a.left--;
  }

  /** The last resort: standing on the edge, where edgeOf() found the room. */
  private place(p: PlayerState, to: Vec3): void {
    [p.x, p.y, p.z] = to.map(Math.fround);
    p.vx = p.vy = p.vz = 0;
    [p.dash, p.jumps, p.wall] = [0, AIR_JUMPS, SIDE.NONE];
    enter(p, MODE.GROUND);
    p.ground = true;
    this.floor = to;
    this.arc = undefined;
    this.tries = 0;
  }
}
