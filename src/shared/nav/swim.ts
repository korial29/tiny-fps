// The way out of the water onto a top (the user, 2026-12-06: the bots swim out to the islets): a
// climb out flown with the real physics before it is a link of the mesh.
import { PLAYER_R, TICK_HZ } from '../constants/core';
import { CLIMB_RISE, GRAB_MAX } from '../constants/movement';
import { KITS, ROLE } from '../kit';
import type { Kit } from '../kit';
import { STILL, move, spawn } from '../physics';
import { len } from '../physics/maths';
import { surface } from '../physics/control';
import { onWire } from '../protocol/input';
import { holds } from './climb';
import { KEY, MODE } from '../types';
import type { World } from '../world';

/** Metres off a top's face a swimmer starts its climb out, and the ticks it may take. */
export const SWIM_OFF = PLAYER_R + 0.8;
const OUT_TICKS = 240;
/** Ticks in which a swimmer from rest is past 0.5 m/s: slower after them, it is held at a wall. */
const STUCK = 10;

/**
 * The ticks a swimmer of the class takes from (x, z), facing `yaw`, to stand on a top at `hi`
 * holding forward and the sprint (a man pulls himself onto a low top, the xenomorph climbs any:
 * swim() in physics/modes.ts), or -1 when it does not get there: blocked, or up onto another.
 */
export const outOf = (
  w: World,
  xeno: boolean,
  x: number,
  z: number,
  yaw: number,
  hi: number,
): number => {
  // A man pulls himself onto a top GRAB_MAX over his feet at most (ledgeAt()), and the xenomorph,
  // with his body, as he does (ledgeAt() comes before its hold in swim()): a low top is flown once
  // for both meshes, a man's way, and the xenomorph flies its own where he finds none.
  if (hi - surface(w) <= GRAB_MAX + 0.05) {
    let known = pulls.get(w);
    if (!known) {
      known = new Map();
      pulls.set(w, known);
    }
    const key = `${x},${z},${hi}`;
    let his = known.get(key);
    if (his === undefined) {
      his = fly(w, KITS[ROLE.MARINE], x, z, yaw, hi);
      known.set(key, his);
    }
    return his > 0 || !xeno ? his : fly(w, KITS[ROLE.XENO], x, z, yaw, hi);
  }
  return xeno ? fly(w, KITS[ROLE.XENO], x, z, yaw, hi) : -1;
};

/** The ways out of the water onto a low top flown in a world, a man's, by their start and top: their ticks or -1. */
const pulls = new WeakMap<World, Map<string, number>>();

/** outOf()'s flight: the ticks to stand on the top at `hi`, or -1. */
const fly = (w: World, kit: Kit, x: number, z: number, yaw: number, hi: number): number => {
  const p = spawn(0, w, 0, 0, kit);
  Object.assign(p, STILL, { x, y: surface(w), z, yaw, pitch: 0, mode: MODE.SWIM, ground: false });
  const i = onWire({ keys: KEY.FORWARD | KEY.SPRINT, yaw, pitch: 0, seq: 0 });
  for (let k = 0; k < OUT_TICKS; k++) {
    move(p, i, w, 0, [], kit);
    if (p.mode === MODE.GROUND) {
      return Math.abs(p.y - hi) < 0.05 ? k + 1 : -1;
    }
    // On the wall, the xenomorph's: up it as the mesh's climbs are checked (climb.ts), at its sprint.
    if (p.mode === MODE.CLING) {
      return holds(w, p.x, p.z, p.wall, p.y, hi)
        ? k + 1 + Math.ceil(((hi - p.y) / kit.sprint + 0.2) * TICK_HZ)
        : -1;
    }
    // Pulling itself onto the top: climb() takes it there, at CLIMB_RISE then a step in.
    if (p.mode === MODE.CLIMB) {
      return Math.abs(p.edge - hi) < 0.05
        ? k + 1 + Math.ceil(((hi - p.y) / CLIMB_RISE + 0.1) * TICK_HZ)
        : -1;
    }
    // Back in the water after a hold it lost, or held against the wall: it does not get
    // out here.
    if (p.mode === MODE.SWIM && (p.y < surface(w) - 0.5 || (k > STUCK && len(p.vx, p.vz) < 0.5))) {
      return -1;
    }
  }
  return -1;
};
