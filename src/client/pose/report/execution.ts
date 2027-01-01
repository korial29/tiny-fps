// The other one of an execution a report's move plays (moves.ts `killer`): a red marine who locks
// the runner watched at a tick, as the host's room does (shared/room/hunter.ts feast()), dashes to
// him and strikes, by the real rules (shared/gun.ts). The runner survives it.
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC, GLORY_DASH, GLORY_TICKS } from '../../../shared/constants/health';
import { step as arm } from '../../../shared/gun';
import { execute } from '../../../shared/gun/melee';
import { KITS, ROLE } from '../../../shared/kit';
import { STILL, spawn } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';

/** His id, past any other of the pages' (demo/shots/). */
export const KILLER = 9;
/** Where he comes from: metres ahead of his victim, and to his victim's left. */
const FROM = [2.1, 0.35];

/** A xeno who bites `p` (feast/): its lock is longer, and it hangs on him a metre from his feet. */
export const biter = (p: PlayerState, from: number, w: World, girth = 0) => {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const me: PlayerState = {
    ...STILL,
    ...spawn(KILLER, w, 0, 0, KITS[ROLE.XENO]),
    ...{ y: p.y, yaw: p.yaw + Math.PI, pitch: 0, ground: true, vx: 0, vy: 0, vz: 0 },
  };
  const step = (k: number) => {
    const e = k - from;
    const off = girth + FROM[0] + (1 - FROM[0]) * Math.min(Math.max(e / GLORY_DASH, 0), 1);
    const lock = e >= 0 && e < GLORY_TICKS ? GLORY_TICKS - e : 0;
    Object.assign(me, { x: p.x - s * off, z: p.z - c * off, lock, foe: p.id, exec: 0 });
    Object.assign(p, { lock, foe: KILLER, exec: 0 });
  };
  step(0);
  return { me, step };
};

/** The killer of `p`, with his katana or his fists: `step(k)` after the physics tick `k`, the lock from tick `from` on; `girth`: how much further off he stands of one that wide (Kit.girth). */
export const executioner = (p: PlayerState, blade: boolean, from: number, w: World, girth = 0) => {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const [on, left] = [FROM[0] + girth, FROM[1]];
  const me: PlayerState = {
    ...STILL,
    ...spawn(KILLER, w, 0, 0, KITS[ROLE.MARINE]),
    ...{ x: p.x - s * on - c * left, y: p.y, z: p.z - c * on + s * left, yaw: 0, pitch: 0 },
    ...{ ground: true, vx: 0, vy: 0, vz: 0, blade, wield: blade, fists: !blade },
  };
  me.yaw = Math.atan2(me.x - p.x, me.z - p.z);
  const step = (k: number) => {
    if (k === from) {
      const [dx, dz] = [p.x - me.x, p.z - me.z];
      const d = Math.hypot(dx, dz);
      const v = ((d - (blade ? EXEC.REACH : EXEC.FIST) - girth) * TICK_HZ) / GLORY_DASH / d;
      Object.assign(me, { lock: EXEC.TICKS, foe: p.id, exec: EXEC.KILLER });
      Object.assign(me, { vx: Math.fround(dx * v), vz: Math.fround(dz * v) });
      Object.assign(p, { lock: EXEC.TICKS, foe: KILLER, exec: EXEC.VICTIM, wield: false });
      return;
    }
    arm(me, { seq: 0, keys: 0, yaw: me.yaw, pitch: 0 }, w, 0, true, [], KITS[ROLE.MARINE]);
    if (p.lock) {
      execute(p);
      if (k >= from + EXEC.TICKS) {
        Object.assign(me, { lock: 0, foe: 0, exec: 0 });
        Object.assign(p, { lock: 0, foe: 0, exec: 0 });
      }
    }
  };
  return { me, step };
};
