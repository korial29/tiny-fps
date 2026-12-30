// The crescents that end before their time: on a rock, on him who threw it, sent back. The snapshots only stop telling of one, so the page has
// it burst where it last was, on its own clock.
import type { Crescent } from '../../../shared/caves/chief/state';
import { flightOf, flown } from '../../../shared/caves/chief/state';
import { SPECIALS } from './data';

export interface Burst {
  x: number;
  y: number;
  z: number;
  /** Seconds since; past SPECIALS.burst, none. */
  t: number;
  gold: boolean;
}
export const bursts = Array.from({ length: 3 }, (): Burst => ({
  x: 0,
  y: 0,
  z: 0,
  t: Infinity,
  gold: false,
}));
/** Those in flight as last told. */
const last = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, yaw: 0, t: 0, back: false }));
let many = 0;
let next = 0;

const NONE: readonly Crescent[] = [];
/** This frame's crescents, `ticks(k)` the ticks of the `k`th, `dt` seconds after the last. */
export const tellBlades = (
  now: readonly Crescent[] = NONE,
  ticks: (k: number) => number,
  dt: number,
): void => {
  for (const b of bursts) {
    b.t += dt;
  }
  for (let i = 0; i < many; i++) {
    const c = last[i];
    let there = false;
    let turned = false;
    for (const n of now) {
      there ||= n.x === c.x && n.z === c.z && n.back === c.back;
      turned ||= n.back;
    }
    // Sent back it is another; at the end of its flight it fades.
    if (there || (turned && !c.back) || c.t > flightOf(c.back) - SPECIALS.gone) {
      continue;
    }
    const r = flown(c.t, c.back);
    const b = bursts[next++ % bursts.length];
    [b.x, b.y, b.z] = [c.x - Math.sin(c.yaw) * r, c.y, c.z - Math.cos(c.yaw) * r];
    [b.t, b.gold] = [0, c.back];
  }
  many = Math.min(now.length, last.length);
  for (let i = 0; i < many; i++) {
    const [c, n] = [last[i], now[i]];
    [c.x, c.y, c.z, c.yaw, c.t, c.back] = [n.x, n.y, n.z, n.yaw, ticks(i), n.back];
  }
};
