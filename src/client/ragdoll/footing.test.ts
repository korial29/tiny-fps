import { describe, expect, it } from 'vitest';
import { DOWN_TICKS } from '../../shared/constants/guns';
import { EXEC } from '../../shared/constants/health';
import { felled } from '../../shared/gun';
import { ROLE } from '../../shared/kit';
import { FALL, LIMB } from '../../shared/types';
import { MARGIN, RADII, footing } from './footing';
import { JOINT as J, JOINTS, axis, rest, solve } from '../rig';
import { animate } from '../soldier/animate';
import type { Runner } from '../soldier/types';
import { LYING, lowest, state } from './footing.setup';

describe('a body down on the floor (footing())', () => {
  it('leaves a pose alone that is over the floor', () => {
    const p = rest();
    expect(footing(p, 0)).toBe(p);
  });

  it('brings a foot under the floor back onto it, the leg bent its way, and lifts the body for a knee', () => {
    const p = rest([0, 0, 0]);
    p.rot[J.THIGH_R] = axis([1, 0, 0], -1);
    p.rot[J.SHIN_R] = axis([1, 0, 0], 2.2);
    p.hips = [0, -0.3, 0];
    const q = footing(p, 0);
    const s = solve(q);
    // Every joint over the floor by its radius, and by MARGIN more but at the soles.
    const soles: number[] = [J.FOOT_L, J.TOE_L, J.FOOT_R, J.TOE_R];
    const over = s.pos.map((v, j) => v[1] - RADII[j] - (soles.includes(j) ? 0 : MARGIN));
    for (let j = 0; j < JOINTS; j++) {
      expect(over[j]).toBeGreaterThan(-1e-6);
    }
    // No more than it takes.
    expect(Math.min(...over)).toBeLessThan(0.005);
  });

  it('keeps the struck fall, down on the knees and over on the side, out of the floor', () => {
    const book = new Map<number, Runner>();
    const looks = new Map([[1, { role: ROLE.MARINE }]]);
    let low = Infinity;
    for (let k = 0; k < LYING; k++) {
      const p = state(1, { down: DOWN_TICKS - k, fell: felled(FALL.STRUCK, 0, -1), hp: 0 });
      animate(book, [p], 1 / 60, undefined, undefined, undefined, undefined, looks);
      low = Math.min(low, lowest(book.get(1)!));
    }
    // It went 24 cm under the floor.
    expect(low).toBeGreaterThan(-0.025);
  });

  it('keeps the execution’s victim out of it, on his knee and as he tips over', () => {
    const book = new Map<number, Runner>();
    const looks = new Map([
      [1, { role: ROLE.NINJA }],
      [2, { role: ROLE.MARINE }],
    ]);
    const killer = state(1, { z: 0.3, blade: true, wield: true });
    let low = Infinity;
    for (let e = 1; e < EXEC.TICKS; e++) {
      const lock = EXEC.TICKS - e;
      animate(
        book,
        [
          { ...killer, lock, foe: 2, exec: EXEC.KILLER },
          // No glory kill's move played (glory/played.ts skips a shrine), as before their chunk is in: he kneels and tips over.
          state(2, { z: -1, yaw: Math.PI, lock, foe: 1, exec: EXEC.VICTIM, shrine: true }),
        ],
        1 / 60,
        undefined,
        undefined,
        undefined,
        undefined,
        looks,
      );
      low = Math.min(low, lowest(book.get(2)!));
    }
    for (let k = 0; k < LYING; k++) {
      const v = state(2, {
        z: -1,
        yaw: Math.PI,
        down: DOWN_TICKS - k,
        fell: felled(FALL.STRUCK, 0, 1),
      });
      animate(
        book,
        [killer, { ...v, lost: LIMB.HEAD, hp: 0 }],
        1 / 60,
        undefined,
        undefined,
        undefined,
        undefined,
        looks,
      );
      low = Math.min(low, lowest(book.get(2)!));
    }
    // 2.8 cm since he falls from where he knelt, no longer pushed off by the old cut of the katana.
    expect(low).toBeGreaterThan(-0.03);
  });
});
