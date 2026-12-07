// Seraphfall's Halo route (docs/SERAPH.md), flown with the real physics: the feather steps
// (passage 1), the Quill (3), the Pinion (2) and the Halo (8).
import { describe, expect, it } from 'vitest';
import { EAST, NORTH, SOUTH, Sim } from '../../../test/pilot';
import { fly, go, leap, plain } from '../../../test/routes';
import { dashKeys } from '../../client/play/input';
import { PACK_R } from '../constants/guns';
import { EV, MODE } from '../types';
import { FURY, RING } from './halo';
import { FEATHER } from './wing';
import { KICK, LEVEL, MID, REACH } from '../seraph';
import { drive, FORWARD, JUMP, landed, RUN, stand, where, world, zigzag } from './testing';

/** The lanes' middles: the Halo's and the Ribs'. */
const LANES = [55, 40];

describe('SERAPHFALL, passage 1: the feather steps', () => {
  it('leaves the camp over two gaps of 4 m at a run, and comes back up them by the hands', () => {
    expect(FEATHER.gap).toBeLessThanOrEqual(REACH.jump);
    for (const x of LANES) {
      // Out: off the perch, the first feather level with it, the second 2 m down.
      const out = [
        go(x, 178, 16),
        leap([x, 176.3], [x, 170], 16),
        go(x, 167, 16),
        leap([x, 166.3], [x, 160], 14),
      ];
      for (const sprint of [true, false]) {
        const s = Sim.at(world);
        expect(
          fly(
            s,
            out.map(l => ({ ...l, sprint })),
          ).ok,
          where(s),
        ).toBe(true);
        expect(landed(s, 14, [x - 3, 156, x + 3, 162]), where(s)).toBe(true);
      }
      // In: the first feather's tip is 2 m up, caught and climbed; then level onto the perch.
      const s = stand(x, 14, 157, SOUTH);
      const back = [leap([x, 161.7], [x, 167], 16), go(x, 171, 16), leap([x, 171.7], [x, 178], 16)];
      expect(fly(s, back).ok, where(s)).toBe(true);
      expect(s.ev & EV.CLIMB).toBe(EV.CLIMB);
      expect(landed(s, LEVEL.perch, [22, 176, 62, 192]), where(s)).toBe(true);
    }
  });
});

describe('SERAPHFALL, passage 3: the Quill', () => {
  /** Off the second feather along the tail-side wall, kicking each run after `delay` ticks (undefined: never). */
  const climb = (delay?: number) => {
    const s = stand(53.9, 14, 161.5, NORTH);
    s.goTo(53.9, 156.4, { sprint: true, r: 0.2 });
    const runs = zigzag(s, NORTH, () => delay, 8);
    return { s, runs };
  };

  it('climbs 8 m between two faces 3.5 m apart on four kicks, to a ledge caught and climbed', () => {
    expect(KICK.quill).toBe(3.5);
    const { s, runs } = climb(0);
    expect(runs).toBe(4);
    expect(s.ev & (EV.GRAB | EV.CLIMB), where(s)).toBe(EV.GRAB | EV.CLIMB);
    expect(landed(s, LEVEL.high, [52, 128, 58, 138]), where(s)).toBe(true);
    // A kick two ticks late each time still gets there.
    expect(landed(climb(2).s, LEVEL.high, [52, 128, 58, 138])).toBe(true);
  });

  it('drops whoever runs along a wall and does not kick, and whoever only jumps', () => {
    const { s, runs } = climb();
    expect(runs).toBe(1);
    expect(s.p.ground).toBe(false);
    const q = stand(55, 14, 161.5, NORTH);
    expect(
      fly(q, plain([leap([55, 156.3], [55, 137], LEVEL.high, { double: 20, dash: 30 })])).ok,
    ).toBe(false);
  });

  it('is come down the other way along a wall: a wall-run, a dash, a second jump, the feather caught', () => {
    const s = stand(56.1, 22, 129, SOUTH);
    const down = [leap([56.1, 137.7], [55.5, 159], 14, { run: true, dash: 1, double: 12 })];
    expect(fly(s, down).ok, where(s)).toBe(true);
    expect(landed(s, 14, [52, 156, 58, 162]), where(s)).toBe(true);
    expect(s.modes.has(MODE.WALLRUN)).toBe(true);
  });
});

describe('SERAPHFALL, passage 2: the Pinion', () => {
  const out = [leap([57.5, 128.3], [57, 108], LEVEL.high, { run: true, dash: 1, double: 12 })];
  const back = [leap([57.5, 110.7], [57, 131], LEVEL.high, { run: true, dash: 1, double: 12 })];

  it('crosses 17 m along the flank of a feather with a wall-run, a dash and a second jump, both ways', () => {
    const s = stand(57.5, 22, 137, NORTH);
    expect(fly(s, out).ok, where(s)).toBe(true);
    expect(landed(s, LEVEL.high, [28, 89, 60, 111]), where(s)).toBe(true);
    expect(s.ev & (EV.WALLRUN_START | EV.DASH | EV.DOUBLE)).toBe(
      EV.WALLRUN_START | EV.DASH | EV.DOUBLE,
    );
    const q = stand(57.5, 22, 102, SOUTH);
    expect(fly(q, back).ok, where(q)).toBe(true);
    expect(landed(q, LEVEL.high, [52, 128, 58, 138]), where(q)).toBe(true);
  });

  it('is not crossed with the wall-run alone, nor with a jump down the middle of the lane', () => {
    expect(fly(stand(57.5, 22, 137, NORTH), plain(out)).ok).toBe(false);
    expect(fly(stand(57.5, 22, 102, SOUTH), plain(back)).ok).toBe(false);
    const mid = [leap([55, 128.3], [55, 108], LEVEL.high, { dash: 12, double: 30 })];
    expect(fly(stand(55, 22, 137, NORTH), mid).ok).toBe(false);
  });
});

describe('SERAPHFALL, passage 8: the Halo', () => {
  /**
   * From the skull along the crest: a jump into a wall-run, a kick after `kick` ticks of it, then
   * facing the ring: a dash `dash` ticks after the kick and a second jump `double` after it.
   */
  const combo = (o: { kick?: number; double?: number; dash?: number }) => {
    const s = stand(60.6, 25, 101.1, EAST);
    s.goTo(63, 101.1, { sprint: true, r: 0.2 });
    let at = -1;
    drive(
      s,
      (p, k) => {
        if (k === 0) {
          return RUN | JUMP;
        }
        if (at < 0) {
          at = p.mode === MODE.WALLRUN && p.t === o.kick ? k : -1;
          return RUN | (at < 0 ? 0 : JUMP);
        }
        const t = k - at;
        return (t === o.dash ? dashKeys(RUN, FORWARD) : RUN) | (t === o.double ? JUMP : 0);
      },
      (_, k) => (at >= 0 && k > at ? SOUTH : EAST),
      (p, k) => k > 3 && (p.ground || p.y < 15),
      400,
    );
    return s;
  };
  const ARC: [number, number, number, number] = [
    RING.x[0],
    MID + RING.off,
    RING.x[1],
    MID + RING.off + RING.wide,
  ];

  it('is pulled up onto the skull from the back', () => {
    const s = stand(58.5, LEVEL.high, 103, EAST);
    s.step(FORWARD | JUMP, EAST);
    s.until(p => p.ground, FORWARD, EAST);
    expect(landed(s, LEVEL.high + 3, [60, 94, 72, 106]), where(s)).toBe(true);
  });

  it('reaches the ring 6 m over the skull and 10 m off the crest: a wall-run, a kick, a dash, a second jump, the ledge', () => {
    const s = combo({ kick: 60, dash: 22, double: 30 });
    const all = EV.WALLRUN_START | EV.DOUBLE | EV.DASH | EV.GRAB | EV.CLIMB;
    expect(s.ev & all, where(s)).toBe(all);
    expect(landed(s, LEVEL.halo, ARC), where(s)).toBe(true);
    // The double damage is on the crown arc: along this arc to its end, then to the line.
    s.goTo(FURY[0], MID + RING.off + 1);
    s.goTo(FURY[0], FURY[2]);
    expect(s.p.ground && s.p.y === LEVEL.halo, where(s)).toBe(true);
    expect(Math.hypot(s.p.x - FURY[0], s.p.z - FURY[2])).toBeLessThan(PACK_R);
    // The timings have room: the dash and the jump four ticks late, the kick ten ticks early.
    expect(landed(combo({ kick: 60, dash: 26, double: 34 }), LEVEL.halo, ARC)).toBe(true);
    expect(landed(combo({ kick: 50, dash: 22, double: 30 }), LEVEL.halo, ARC)).toBe(true);
  });

  it('is not reached without the kick, the second jump or the dash', () => {
    for (const o of [
      { dash: 22, double: 30 },
      { kick: 60, dash: 22 },
      { kick: 60, double: 30 },
      { kick: 60, double: 20 },
    ]) {
      const s = combo(o);
      expect(s.p.ground && s.p.y === LEVEL.halo, JSON.stringify(o)).toBe(false);
    }
  });
});
