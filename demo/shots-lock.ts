// A saber lock staged (cfg.duel.lock): the page's runner and his foe brought blade to blade as a room does it (shared/room/), each
// pressing on beats of his own, the runner through him at its end.
import { LOCK_GAP, LOCK_TICKS } from '../src/shared/constants/blade';
import { TICK_HZ } from '../src/shared/constants/core';
import type { PlayerState } from '../src/shared/types';

/** Seconds from the reset to the lock, and between two presses of the runner and of his foe, in turn by halves of the lock. */
export interface Lock {
  from: number;
  beats: [[number, number], [number, number]];
}

/** Ticks the two take to come together. */
const CLOSES = 10;

export const lockTick = ([me, foe]: [PlayerState, PlayerState], tick: number, lock: Lock) => {
  const e = tick - Math.round(lock.from * TICK_HZ);
  const on = e >= 0 && e < LOCK_TICKS;
  if (e === LOCK_TICKS) {
    me.hits = ((me.hits ?? 0) + 1) & 255;
  }
  [me, foe].forEach((p, i) => {
    const o = i ? me : foe;
    p.lock = on ? LOCK_TICKS - e : 0;
    if (on) {
      p.foe = o.id;
      const half = LOCK_TICKS / 2;
      const [a, b] = lock.beats[i].map(s => s * TICK_HZ);
      p.pushes = Math.floor(Math.min(e, half) / a) + Math.floor(Math.max(e - half, 0) / b);
    }
  });
  if (on) {
    const [dx, dz] = [me.x - foe.x, me.z - foe.z];
    const d = Math.hypot(dx, dz);
    const off = ((d - LOCK_GAP) * Math.min(e / CLOSES, 1)) / d / 2;
    [me.x, me.z, foe.x, foe.z] = [
      me.x - dx * off,
      me.z - dz * off,
      foe.x + dx * off,
      foe.z + dz * off,
    ];
  }
};
