// Seraphfall's Chains route (docs/SERAPH.md), flown with the real physics: the chains (passage 6),
// the Sword (9) and the heart (7).
import { describe, expect, it } from 'vitest';
import { EAST, NORTH, SOUTH, WEST } from '../../../test/pilot';
import { fly, hang, leap, plain } from '../../../test/routes';
import { dashKeys } from '../../client/input';
import { FALL_SAFE } from '../constants/health';
import { EV, MODE } from '../types';
import { LEVEL, MID } from '../seraph';
import { CURTAIN, DECK, DEEP, LINKS, STAIR } from './chains';
import { BASIN, SPINE } from './heart';
import { GUARD } from './sword';
import { BACK, CROUCH, drive, FORWARD, JUMP, ladder, landed, RUN, stand, where } from './testing';

const DECK_BOX: [number, number, number, number] = [36, 146, 44, 164];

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

  /** The link the deck is vaulted to from, and the middle of its flank toward the deck. */
  const FROM = LINKS[DECK.from - 1];
  const [TOP, Z] = [FROM.max[1], (FROM.min[2] + FROM.max[2]) / 2];
  /** Backs off that link's flank, catches the edge and hangs; then vaults toward the deck, or lets go. */
  const off = (vault: boolean) => {
    const s = stand(28, TOP, Z, NORTH);
    const f = fly(s, [hang([29.4, Z], [37.5, Z], DECK.top, vault)]);
    return { s, f };
  };

  it('is left by a vault from the sixth link: a hang, a turn, a jump off the edge to the facing chain 6 m out', () => {
    expect(TOP - DECK.top).toBe(10.25);
    expect(DECK_BOX[0] - FROM.max[0]).toBe(6);
    const { s, f } = off(true);
    expect(f.ok, where(s)).toBe(true);
    expect(s.ev & EV.GRAB).toBe(EV.GRAB);
    expect(s.modes.has(MODE.HANG)).toBe(true);
    expect(s.modes.has(MODE.CLIMB)).toBe(false);
    expect(landed(s, DECK.top, DECK_BOX), where(s)).toBe(true);
    expect(s.hard).toBeGreaterThan(19);
    // From anywhere along the link's flank, and from a metre in from it.
    for (const [x, z] of [
      [29.4, FROM.min[2] + 0.6],
      [29.4, FROM.max[2] - 0.6],
      [28.5, Z],
    ]) {
      const q = stand(28, TOP, Z, NORTH);
      expect(fly(q, [hang([x, z], [37.5, z], DECK.top)]).ok, where(q)).toBe(true);
      expect(landed(q, DECK.top, DECK_BOX), where(q)).toBe(true);
    }
    // The deck is a step under the anchor: walked up onto it.
    s.goTo(38, 144);
    expect(landed(s, DEEP, [26, 137, 44, 146]), where(s)).toBe(true);
  });

  it('hurts whoever walks, sprints or jumps off that link, and drops to Hell whoever hangs and lets go', () => {
    for (const [keys, jump] of [
      [FORWARD, false],
      [RUN, false],
      [RUN, true],
    ] as const) {
      const s = stand(26.5, TOP, Z, EAST);
      let jumped = false;
      drive(
        s,
        p => {
          const now = jump && !jumped && p.x > 29.6;
          jumped ||= now;
          return keys | (now ? JUMP : 0);
        },
        EAST,
        p => (p.ground && p.y < 0) || p.y < -20,
        300,
      );
      expect(s.p.y, where(s)).toBeCloseTo(DECK.top, 5);
      expect(s.hard, where(s)).toBeGreaterThan(FALL_SAFE);
    }
    // The same leg with no hang, as the routes' plain() has it: landed on, hurt.
    const p = stand(28, TOP, Z, NORTH);
    expect(fly(p, plain([hang([29.4, Z], [37.5, Z], DECK.top)])).ok).toBe(true);
    expect(p.hard).toBeGreaterThan(FALL_SAFE);
    // A hang and a let-go: straight down the flank, 6 m short of the deck. Pushing back from the
    // flank on the way down comes 5 m out, still short.
    const { s, f } = off(false);
    expect(f.ok).toBe(false);
    expect(s.ev & (EV.GRAB | EV.RESPAWN)).toBe(EV.GRAB | EV.RESPAWN);
    const q = stand(29.4, TOP, Z, WEST);
    let hung = false;
    drive(
      q,
      p => {
        hung ||= p.mode === MODE.HANG;
        return hung ? BACK : p.ground ? BACK | CROUCH : FORWARD;
      },
      WEST,
      p => hung && (p.ground || !!(q.ev & EV.RESPAWN)),
      400,
    );
    expect(q.ev & EV.RESPAWN).toBe(EV.RESPAWN);
  });

  it('keeps the deck out of reach of the links under that one: a curtain stands along their flank', () => {
    // The seventh link is 8.25 m over the deck: a step off it would land unhurt.
    const low = LINKS[DECK.from];
    expect(low.max[1] - DECK.top).toBeLessThan(10);
    expect(CURTAIN.min[0]).toBe(low.max[0]);
    expect(CURTAIN.max[2]).toBe(low.max[2]);
    expect(CURTAIN.max[1] - TOP).toBe(6);
    const z = (low.min[2] + low.max[2]) / 2;
    for (const o of [{}, { double: 20 }, { double: 20, dash: 30 }, { dash: 5, double: 25 }]) {
      const s = stand(26.5, low.max[1], z, EAST);
      expect(fly(s, [leap([29.6, z], [38, z], DECK.top, o)]).ok, JSON.stringify(o)).toBe(false);
      expect(s.p.y).toBe(low.max[1]);
    }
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
