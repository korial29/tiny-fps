// The kusarigama's chain once it has reached something, on the host (the throw is ninja/hook.ts's):
// it turns back to the ninja, a hooked foe with it. The foe is moved by his own steps, through the
// map's walls and floors like any other: the host only gives him his speed, between two of them. As he
// arrives the sickle strikes him on its own (room/sickle.ts), and he is free.
import { STEP_H, TICK_HZ } from '../constants/core';
import { CHEST } from '../blade';
import {
  HOOKED,
  HOOK_BACK,
  HOOK_FAST,
  HOOK_OUT,
  HOOK_GRIP,
  HOOK_HOLD,
  HOOK_HP,
  HOOK_NEAR,
  HOOK_SPEED,
  HOOK_STUN,
  HOOK_TOUCH,
} from '../ninja/constants';
import { grappling, unhook } from '../ninja/grapple';
import { reaping } from '../ninja/hook';
import { eyeHeight, stumble } from '../physics';
import { tallOf } from '../survival/crawler/body';
import { stepOf } from '../plasma';
import type { Flying } from '../plasma';
import type { PlayerState } from '../types';
import { behead } from './sickle';
import type { Player } from './shared';
import type { Room } from '../room';

/** What the chain of `p` takes from `q` as it hooks him: HOOK_HP, but never his last point, which is the sickle's (a double damage running counted, his class's `frail` and the `halves` on him too). */
export const gripHp = (q: PlayerState, p?: PlayerState, frail = 1, halves = 0): number => {
  const left = q.hp + (q.armor ?? 0) - halves / 2;
  return Math.max(0, Math.min(HOOK_HP, Math.ceil(left / (frail * (p?.fury ? 2 : 1))) - 1));
};

/** The chain `b` has reached no one in its range: it flies on to the point its ninja's throw catches, if any (ninja/grapple.ts), else turns back. */
export const flyOn = (room: Room, b: Flying, by?: Player) => {
  if (by && grappling(by.state)) {
    [b.tied, b.burst, b.left] = [true, false, 1];
  } else {
    turnBack(room, b);
  }
};

/** A tick of a chain that flies on to the wall, or is held there while its ninja is on it. */
const bite = (b: Flying, p: PlayerState) => {
  const way = [p.biteX! - b.x, p.biteY! - b.y, p.biteZ! - b.z];
  const d = Math.hypot(...way);
  const go = Math.min(HOOK_OUT / TICK_HZ, d);
  if (go < d) {
    [b.dx, b.dy, b.dz] = way.map(v => v / d);
    [b.x, b.y, b.z] = [b.x + b.dx * go, b.y + b.dy * go, b.z + b.dz * go];
  } else {
    [b.x, b.y, b.z, b.power] = [p.biteX!, p.biteY!, p.biteZ!, HOOK_FAST];
  }
};

/** The chain `b` turns back, with `foe` on its hook when he can be pulled: he stumbles and drops the flag. */
export const turnBack = (room: Room, b: Flying, foe?: Player) => {
  const by = room.players().find(q => q.info.id === b.by);
  if (by) {
    // Whatever stopped it, it catches no wall.
    unhook(by.state);
  }
  // `left` only keeps it in flight: it ends in the hand.
  [b.power, b.burst, b.left] = [HOOK_BACK, false, 1];
  if (!foe || foe.state.down || foe.state.lock) {
    return;
  }
  // Past a tackle's: the clients tell a stumble that starts by its going up (beats.ts).
  stumble(foe.state, 0, 0, HOOK_GRIP, 0);
  foe.state.zap = false;
  foe.by = b.by;
  room.ctf.drop(foe.state);
  [b.power, b.hooked, b.hold] = [HOOKED, foe.info.id, HOOK_HOLD];
};

/**
 * Pulls the hooked `q` towards the ninja `p` for a tick, by his speed alone. Up with the chain when
 * the ninja stands higher, and over a gap between two roofs at his height; never down, which would
 * make the landing hurt. False once he is near enough.
 */
const pull = (q: PlayerState, p: PlayerState): boolean => {
  const [dx, dy, dz] = [p.x - q.x, p.y - q.y, p.z - q.z];
  const [flat, d] = [Math.hypot(dx, dz), Math.hypot(dx, dy, dz)];
  // Off the ground he comes closer: let go sooner, he would fall short of the ninja's roof.
  if (d <= (q.ground ? HOOK_NEAR : HOOK_TOUCH)) {
    return false;
  }
  // The same stumble running on, never below what he is let go with (it would go up then): it takes
  // him off a ledge or a wall he caught on the way.
  const stun = Math.max(q.stun, HOOK_STUN);
  stumble(q, dx / (flat || 1), dz / (flat || 1), stun, (HOOK_SPEED * flat) / d);
  if (dy > (q.ground ? STEP_H : -STEP_H)) {
    q.vy = Math.fround((HOOK_SPEED * Math.max(dy, 0)) / d);
  }
  return true;
};

/** A tick of the chain `b` on its way back to `by`: pulling its foe, or reeled in empty. It bursts in the hand, or when he is down, gone or reaps again. */
export const reel = (room: Room, b: Flying, by?: Player) => {
  const p = by?.state;
  if (b.tied && p && grappling(p)) {
    bite(b, p);
    return;
  }
  b.tied = false;
  if (!p || p.down || reaping(p)) {
    b.burst = true;
  }
  const foe = b.power === HOOKED && room.players().find(q => q.info.id === b.hooked);
  if (foe) {
    const q = foe.state;
    // Down, respawned (no stumble left) or taken by a killer's lock, he is off the hook.
    const held = !q.down && !q.lock && q.stun > 0;
    if (held && !b.burst && b.hold!-- > 0 && pull(q, p!)) {
      [b.x, b.y, b.z] = [q.x, q.y + CHEST * tallOf(q), q.z];
      return;
    }
    if (held) {
      // Let go: he stops there, and stumbles on for HOOK_STUN.
      [q.vx, q.vy, q.vz] = [0, Math.min(q.vy, 0), 0];
      q.stun = HOOK_STUN;
      if (!b.burst) {
        behead(room, by!, foe);
      }
    }
  }
  if (!p || b.burst) {
    return;
  }
  b.power = HOOK_BACK;
  const way = [p.x - b.x, p.y + eyeHeight(p) - b.y, p.z - b.z];
  const d = Math.hypot(...way);
  const go = stepOf(b);
  if (d <= go) {
    b.burst = true;
    return;
  }
  [b.dx, b.dy, b.dz] = way.map(v => v / d);
  [b.x, b.y, b.z] = [b.x + b.dx * go, b.y + b.dy * go, b.z + b.dz * go];
};
