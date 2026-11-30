// Seraphfall's Chains route (docs/SERAPH.md), flown with the real physics: the chains (passage 6),
// the Sword (9) and the heart (7).
import { describe, expect, it } from 'vitest';
import { EAST, NORTH, SOUTH, WEST } from '../../../test/pilot';
import { fly, leap, plain } from '../../../test/routes';
import { dashKeys } from '../../client/input';
import { FALL_SAFE } from '../constants';
import { EV, MODE } from '../types';
import { LEVEL, MID } from '../seraph';
import { DECK, DEEP, LINKS, STAIR } from './chains';
import { BASIN, SPINE } from './heart';
import { GUARD } from './sword';
import { BACK, CROUCH, drive, FORWARD, JUMP, ladder, landed, RUN, stand, where } from './testing';

const DECK_BOX: [number, number, number, number] = [30, 146, 38, 164];

describe('SERAPHFALL, passage 6: the chains', () => {
  it('goes down ten links of 2 m from the perch to the anchor, walking or sprinting, unhurt', () => {
    expect(LINKS).toHaveLength(10);
    expect(STAIR.drop).toBe(2);
    for (const keys of [FORWARD, RUN]) {
      const s = stand(28, LEVEL.perch, 180, NORTH);
      drive(
        s,
        () => keys,
        NORTH,
        p => (p.ground && p.y === DEEP) || p.y < -20,
        900,
      );
      expect(landed(s, DEEP, [26, 137, 30, 146]), where(s)).toBe(true);
      expect(s.hard).toBeLessThan(14);
    }
  });

  it('is climbed back link by link, each caught from a jump: the way up for a body that only walks', () => {
    const s = stand(28, DEEP, 144.5, SOUTH);
    const pulls = ladder(s, SOUTH, p => p.ground && p.y === LEVEL.perch);
    expect(pulls).toBe(11);
    expect(landed(s, LEVEL.perch, [22, 176, 62, 192]), where(s)).toBe(true);
  });

  /**
   * Backs off the side of a link over the deck, crouched so as not to go far, catches the edge
   * and hangs; then lets go (`vault` false) or turns and vaults off it.
   */
  const hang = (top: number, vault: boolean) => {
    const link = LINKS.find(b => b.max[1] === top)!;
    const s = stand(29.4, top, (link.min[2] + link.max[2]) / 2, WEST);
    let hung = -1;
    drive(
      s,
      (p, k) => {
        if (p.mode === MODE.HANG) {
          hung = hung < 0 ? k : hung;
          return k - hung === 8 ? (vault ? JUMP : BACK) : 0;
        }
        return hung >= 0 ? 0 : p.ground ? BACK | CROUCH : FORWARD;
      },
      (_, k) => (vault && hung >= 0 && k - hung >= 4 ? EAST : WEST),
      (p, k) => (k > 3 && p.ground && p.y < top - 1) || p.y < -20,
      400,
    );
    return s;
  };

  it('hurts whoever walks off the fifth link to the deck 11.5 m under it; a hang from its edge does not', () => {
    const walk = stand(28, 6, 162.5, EAST);
    drive(
      walk,
      () => FORWARD,
      EAST,
      p => (p.ground && p.y < 0) || p.y < -20,
      300,
    );
    expect(walk.p.y).toBeCloseTo(DECK.top, 5);
    expect(walk.hard).toBeGreaterThan(FALL_SAFE);
    const s = hang(6, false);
    expect(s.ev & EV.GRAB).toBe(EV.GRAB);
    expect(landed(s, DECK.top, DECK_BOX), where(s)).toBe(true);
    expect(s.hard).toBeGreaterThan(19);
  });

  it('is left by a vault from the sixth link: a hang, a turn, a jump off the edge to the facing chain', () => {
    const s = hang(4, true);
    expect(s.ev & EV.GRAB).toBe(EV.GRAB);
    expect(landed(s, DECK.top, DECK_BOX), where(s)).toBe(true);
    // 4 m and more from the link's side: the vault, not a fall along it.
    expect(s.p.x).toBeGreaterThan(34);
    // The deck is a step over the anchor: walked onto it.
    s.goTo(34, 144);
    expect(landed(s, DEEP, [26, 137, 44, 146]), where(s)).toBe(true);
  });
});

describe('SERAPHFALL, passage 9: the Sword', () => {
  /** Off the tongue toward the guard: a sprint jump and a dash `dash` ticks into it (undefined: none). */
  const out = (dash?: number) => {
    const s = stand(40, DEEP, 136.5, NORTH);
    s.goTo(40, MID + GUARD.half + GUARD.gap + 0.3, { sprint: true, r: 0.2 });
    drive(
      s,
      (_, k) => (k === dash ? dashKeys(RUN, FORWARD) : RUN) | (k === 0 ? JUMP : 0),
      NORTH,
      (p, k) => k > 3 && (p.ground || p.y < -12),
      300,
    );
    return s;
  };
  const GUARD_BOX: [number, number, number, number] = [36, 84, 44, 116];

  it('is reached over 10 m of void with a dash at the top of the jump: the guard caught 2 m up and climbed', () => {
    expect(GUARD.gap).toBe(10);
    for (const dash of [24, 28]) {
      const s = out(dash);
      const all = EV.DASH | EV.GRAB | EV.CLIMB;
      expect(s.ev & all, where(s)).toBe(all);
      expect(landed(s, LEVEL.low, GUARD_BOX), where(s)).toBe(true);
    }
  });

  it('is missed without the dash, and with a dash too early in the jump', () => {
    expect(out().p.ground).toBe(false);
    expect(out(14).p.ground).toBe(false);
  });

  it('is left the other way with a sprint jump down to the tongue, 2 m under: no dash is asked for', () => {
    const back = [leap([38, 115.7], [38.5, 131], DEEP, { dash: 20 })];
    for (const legs of [back, plain(back)]) {
      const s = stand(38, LEVEL.low, 106, SOUTH);
      expect(fly(s, legs).ok, where(s)).toBe(true);
      expect(landed(s, DEEP, [37, 126, 43, 137]), where(s)).toBe(true);
    }
  });
});

describe('SERAPHFALL, passage 7: the heart', () => {
  it('is climbed from the guard: four vertebrae and the basin, each 2 m up, then its rim and the sternum', () => {
    expect(SPINE.rise).toBe(2);
    const s = stand(41.6, LEVEL.low, MID, EAST);
    const pulls = ladder(s, EAST, p => p.ground && p.y === BASIN.floor && p.x > BASIN.x[0] + 0.5);
    expect(pulls).toBe(5);
    expect(landed(s, BASIN.floor, [BASIN.x[0], 95, BASIN.x[1], 105]), where(s)).toBe(true);
    // Out toward the chest: up the rim (3.2 m, caught from a jump), and from it the sternum's edge.
    s.goTo(51, 96.5, { r: 0.2 });
    s.goTo(50.3, 96.5, { r: 0.1 });
    expect(ladder(s, WEST, p => p.ground && p.y === LEVEL.mid, 600)).toBe(2);
    expect(landed(s, LEVEL.mid, [34, 96, 48, 104]), where(s)).toBe(true);
    expect(s.low).toBeGreaterThanOrEqual(LEVEL.low);
  });

  it('is dry: nobody swims, on the low route or in the basin', () => {
    const s = stand(52, BASIN.floor, MID, EAST);
    s.run(30, FORWARD, EAST);
    expect(s.modes.has(MODE.SWIM)).toBe(false);
    expect(s.p.y).toBe(BASIN.floor);
  });
});
