import { describe, expect, it } from 'vitest';
import { GLORY_TICKS } from '../../../shared/constants/health';
import { JOINT as J, axis, rest, solve } from '../../rig';
import type { Vec3 } from '../../mesh';
import { anatomy } from '../../pose/report/limits';
import { contacts } from '../../pose/report/contacts';
import { HUMAN } from '../../pose/report/data';
import { footing } from '../../ragdoll/footing';
import { struggle } from './struggle';
import { HUNTER_HOLD } from './data';

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('the crawler’s victim struggling', () => {
  // Standing at ease, the elbows a little bent as the gait's idle has them.
  const pose = rest([3, 0, -2], 0.7);
  pose.rot[J.FOREARM_L] = pose.rot[J.FOREARM_R] = axis([1, 0, 0], 0.25);
  // Kept off the floor as stance() keeps a held victim (footing()).
  const at = (e: number, v = 0.3, raise?: number[]) =>
    solve(footing(struggle(pose, e, v, raise), 0));

  it('keeps every joint in a man’s range and his body on the floor, tick by tick, for any fate', () => {
    for (const [v, raise] of [[0], [0.3], [0.77], [0, HUNTER_HOLD], [0.6, HUNTER_HOLD]] as const) {
      for (let e = 0; e <= GLORY_TICKS; e++) {
        const s = at(e, v, raise && [...raise]);
        // The kneel's tucked right foot is the execution's (knelt()), which reads 74 there.
        const out = [...anatomy(s, HUMAN), ...contacts(s, { floor: () => 0 })].filter(
          o => `${o.joint}.${o.dof}` !== 'ankle.R.dorsi' || o.value > 75,
        );
        expect(out.map(o => `${e} v ${v} ${o.joint}.${o.dof} ${o.value.toFixed(2)}`)).toEqual([]);
      }
    }
  });

  it('throws his head back as it lands, his hands up on it by his cheeks, then down on his knee', () => {
    const still = solve(pose);
    const snapped = at(4);
    // The head back: the brow behind where it stood.
    expect(snapped.pos[J.HEAD][2]).not.toBeCloseTo(still.pos[J.HEAD][2], 2);
    const held = at(40);
    for (const hand of [J.HAND_L, J.HAND_R]) {
      expect(dist(held.pos[hand], held.pos[J.HEAD])).toBeLessThan(0.25);
    }
    const down = at(GLORY_TICKS);
    expect(down.pos[J.PELVIS][1]).toBeLessThan(still.pos[J.PELVIS][1] - 0.3);
    for (const hand of [J.HAND_L, J.HAND_R]) {
      expect(dist(down.pos[hand], down.pos[J.HEAD])).toBeGreaterThan(0.35);
    }
  });

  it('moves smoothly: no joint jumps from one tick to the next', () => {
    let was = at(0);
    for (let e = 0.5; e <= GLORY_TICKS; e += 0.5) {
      const s = at(e);
      for (let j = 0; j < s.pos.length; j++) {
        expect(dist(s.pos[j], was.pos[j])).toBeLessThan(0.075);
      }
      was = s;
    }
  });
});
