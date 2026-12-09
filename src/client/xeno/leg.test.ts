import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { JOINT as J, turn } from '../rig';
import { animate } from '../soldier/animate';
import { stance } from '../soldier/stance';
import { SHANK_LEN } from './data/foot';
import { FOOT_TIP } from './data/limbs';
import { toes } from './foot';
import { shankBow } from './shank';

describe('the xenomorph’s standing lower leg and foot', () => {
  it('bows the upright lower leg back as a C: its middle behind the line from its top to its bottom', () => {
    // -z runs down the foot joint; none at the ankle, none past the segment's length.
    expect(shankBow(0)).toBeCloseTo(0, 9);
    expect(shankBow(-1)).toBeCloseTo(0, 9);
    expect(shankBow(-SHANK_LEN / 2)).toBeLessThan(-0.02);
    expect(shankBow(-SHANK_LEN * 0.3)).toBeLessThan(0);
    expect(shankBow(-SHANK_LEN * 0.75)).toBeLessThan(0);
  });

  it('puts the tips of its claws on the floor, hooked at most 3 cm into it', () => {
    const state = {
      id: 1,
      x: 0,
      y: 0,
      z: 0,
      vy: 0,
      yaw: 0,
      pitch: 0,
      ground: true,
      ...STILL,
    } as PlayerState;
    const book = new Map();
    for (let k = 0; k < 60; k++) {
      animate(
        book,
        [state],
        1 / 60,
        undefined,
        undefined,
        undefined,
        undefined,
        new Map([[1, { role: ROLE.XENO }]]),
      );
    }
    const s = stance(book.get(1)).s;
    for (const [foot, toe] of [
      [J.FOOT_L, J.TOE_L],
      [J.FOOT_R, J.TOE_R],
    ]) {
      const base = s.pos[foot].map((v, i) => v + turn(s.rot[foot], FOOT_TIP)[i]);
      const v: number[] = [];
      toes(v, [0, 0, 0], [0, 0, 0, 1], 1, foot == J.FOOT_L ? -1 : 1);
      let low = Infinity;
      for (let i = 0; i < v.length; i += 10) {
        const p = turn(s.rot[toe], [v[i], v[i + 1], v[i + 2]]);
        low = Math.min(low, base[1] + p[1]);
      }
      // The forefoot rests on the floor, its toes and nails never through it (the real feet,
      // 2026-12-09; the claws hooked into it before).
      expect(low).toBeLessThan(0.01);
      expect(low).toBeGreaterThan(-0.005);
    }
  });
});
