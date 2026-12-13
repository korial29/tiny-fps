// Who the Tesla gun shocks this frame, and how hard: those its bolts hold and those its ring drains.
import type { PlayerState } from '../../shared/types';
import { tallOf } from '../../shared/survival/crawler/body';
import { LIGHT } from '../render/lights';
import type { Light } from '../render/lights';
import type { Vec3 } from '../mesh';
import { DRAINED, GLOW, GLOWS, GLOW_RANGE, GLOW_RGB, HOLD } from './constants';

/** A shocked player: his id, his middle as drawn, and how hard, 0 to 1. */
export interface Victim {
  id: number;
  p: Vec3;
  k: number;
}

/** Those of `players` the bolts `zaps` hold (`on`, `k` how strongly) or the ring drains. */
export const victims = (players: PlayerState[], zaps: { on?: number; k?: number }[]): Victim[] => {
  const list: Victim[] = [];
  for (const p of players) {
    let k = p.slow ? DRAINED : 0;
    for (const z of zaps) {
      if (z.on === p.id) {
        k = Math.max(k, HOLD[0] + (HOLD[1] - HOLD[0]) * (z.k ?? 0));
      }
    }
    if (k && !p.down) {
      list.push({ id: p.id, p: [p.x, p.y + tallOf(p) * 0.6, p.z], k });
    }
  }
  return list;
};

/** The flickering lights of the victims nearest to `eye`, each a little before him: from inside, a light leaves his own skin dark. */
export const glows = (list: Victim[], eye: Vec3, clock: number): Light[] =>
  list
    .map(v => ({ v, d: Math.hypot(v.p[0] - eye[0], v.p[1] - eye[1], v.p[2] - eye[2]) }))
    // The own player's, in first person, would light nothing he sees.
    .filter(g => g.d > 1)
    .sort((a, b) => a.d - b.d)
    .slice(0, GLOWS)
    .map(({ v: { id, p, k }, d }) => {
      const on = Math.min(0.9 / (d || 1), 0.5);
      const f = 0.75 + 0.25 * Math.sin(clock * 71 + id) * Math.sin(clock * 43 + 2 * id);
      return {
        kind: LIGHT.POINT,
        p: p.map((c, i) => c + (eye[i] - c) * on) as Vec3,
        d: [0, -1, 0],
        cone: 0,
        range: GLOW_RANGE,
        // Less from afar, where it would pale him.
        color: GLOW_RGB.map(c => (c * GLOW * k * f) / Math.max(1, d / 8)) as Vec3,
        shadow: false,
      };
    });
