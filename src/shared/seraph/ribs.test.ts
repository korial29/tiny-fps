// Seraphfall's Ribs route (docs/SERAPH.md), flown with the real physics: the Collarbone (passage
// 4) and the rib arcade (5).
import { describe, expect, it } from 'vitest';
import { NORTH, SOUTH, toward } from '../../../test/pilot';
import { fly, leap, plain } from '../../../test/routes';
import { EV, MODE } from '../types';
import { KICK, LEVEL, REACH } from '../seraph';
import { CROUCH, drive, JUMP, landed, RUN, stand, where, zigzag } from './testing';
import { RIBS } from './torso';
import { COLLAR, SHOULDER_Z } from './wing';

const [S0, S1] = SHOULDER_Z;
const SHOULDER: [number, number, number, number] = [36, S0, 44, S1];
const STERNUM: [number, number, number, number] = [34, 96, 48, 104];

describe('SERAPHFALL, passage 4: the Collarbone', () => {
  /**
   * Toward the body: off the second feather onto the bone, a slide under the lintel, a jump out of
   * it at the bone's end and, `double` ticks later, the second jump (undefined: none).
   */
  const out = (double?: number) => {
    const s = stand(40, 14, 161, NORTH);
    fly(s, [leap([40, 156.3], [40, 151.6], LEVEL.mid)]);
    let at = -1;
    drive(
      s,
      (p, k) => {
        if (at < 0 && p.z <= COLLAR.z[0] + 0.4) {
          at = k;
          return RUN | JUMP;
        }
        const low = at < 0 && p.z < COLLAR.lintel[1] + 0.6 && p.z > COLLAR.lintel[0] - 0.5;
        return RUN | (low ? CROUCH : 0) | (at >= 0 && k - at === double ? JUMP : 0);
      },
      NORTH,
      (p, k) => at >= 0 && k > at + 3 && (p.ground || p.y < 5),
      500,
    );
    return s;
  };

  it('is slid under (a slot of 1.2 m) and jumped off with a second jump over 9.5 m, the shoulder caught and climbed', () => {
    expect(COLLAR.gap).toBeGreaterThan(REACH.far);
    const s = out(26);
    expect(s.modes.has(MODE.SLIDE)).toBe(true);
    expect(s.ev & (EV.DOUBLE | EV.GRAB)).toBe(EV.DOUBLE | EV.GRAB);
    expect(landed(s, LEVEL.mid, SHOULDER), where(s)).toBe(true);
    expect(landed(out(22), LEVEL.mid, SHOULDER)).toBe(true);
    expect(landed(out(30), LEVEL.mid, SHOULDER)).toBe(true);
  });

  it('is not crossed without the second jump, nor standing', () => {
    expect(out().p.ground).toBe(false);
    // A runner who does not crouch stops at the lintel.
    const s = stand(40, LEVEL.mid, 151.6, NORTH);
    s.run(180, RUN, NORTH);
    expect(s.p.z).toBeGreaterThan(COLLAR.lintel[1]);
    expect(s.p.ground).toBe(true);
  });

  it('is run the other way: a sprint jump and a second one over the gap, landed sliding under the lintel', () => {
    const double = 24;
    const s = stand(40, LEVEL.mid, S0 + 0.6, SOUTH);
    s.goTo(40, S1 - 0.3, { sprint: true, r: 0.2 });
    drive(
      s,
      (p, k) =>
        RUN |
        (k === 0 || k === double ? JUMP : 0) |
        (k > 30 && p.z < COLLAR.lintel[1] + 0.6 ? CROUCH : 0),
      SOUTH,
      (p, k) => k > 3 && (p.z > COLLAR.lintel[1] + 2 || p.y < 5),
      400,
    );
    expect(s.modes.has(MODE.SLIDE)).toBe(true);
    expect(landed(s, LEVEL.mid, [36, COLLAR.lintel[1], 44, COLLAR.z[1]]), where(s)).toBe(true);
    // And on up to the feather, 2 m over the bone: caught and climbed.
    expect(fly(s, [leap([40, 151.7], [40, 158], 14)]).ok, where(s)).toBe(true);
    // Without the second jump the gap is not crossed, even at a sprint with the hands out.
    const q = stand(40, LEVEL.mid, S0 + 0.6, SOUTH);
    expect(fly(q, plain([leap([40, S1 - 0.3], [40, 141], LEVEL.mid, { double: 22 })])).ok).toBe(
      false,
    );
  });
});

describe('SERAPHFALL, passage 5: the rib arcade', () => {
  /** Toward the body: off the shoulder along the first rib, kicked after `kick` ticks to the second. */
  const out = (kick?: number) => {
    const s = stand(38.1, LEVEL.mid, S1 - 0.5, NORTH);
    s.goTo(38.1, S0 + 0.3, { sprint: true, r: 0.2 });
    const runs = zigzag(s, NORTH, n => (n === 1 ? kick : undefined), 5);
    return { s, runs };
  };
  /** Toward the wing: off the sternum along the second rib, kicked to the first. */
  const back = (kick?: number) => {
    const s = stand(41.9, LEVEL.mid, 96.5, SOUTH);
    s.goTo(41.9, 103.7, { sprint: true, r: 0.2 });
    const runs = zigzag(s, SOUTH, n => (n === 1 ? kick : undefined), 5);
    return { s, runs };
  };

  it('crosses the void (20 m) on two ribs 5 m apart: a wall-run, a kick, the other wall, both ways', () => {
    expect(KICK.ribs).toBe(5);
    expect(S0 - STERNUM[3]).toBe(20);
    // Neither rib spans the void and they do not overlap: 7.5 m of it has no wall at all.
    expect(RIBS.first[1] - RIBS.first[0]).toBe(6);
    expect(RIBS.first[0] - RIBS.second[1]).toBe(7.5);
    for (const kick of [24, 40]) {
      const a = out(kick);
      expect(a.runs).toBe(2);
      expect(landed(a.s, LEVEL.mid, STERNUM), where(a.s)).toBe(true);
      const b = back(kick);
      expect(b.runs).toBe(2);
      expect(landed(b.s, LEVEL.mid, SHOULDER), where(b.s)).toBe(true);
    }
  });

  it('drops whoever does not kick off the first rib, and whoever jumps down the middle', () => {
    expect(out().s.p.ground).toBe(false);
    expect(back().s.p.ground).toBe(false);
    const s = stand(40, LEVEL.mid, S1 - 0.5, NORTH);
    expect(
      fly(s, plain([leap([40, S0 + 0.3], [40, 102], LEVEL.mid, { dash: 10, double: 20 })])).ok,
    ).toBe(false);
  });

  it('is not crossed on one wall-run, whenever it is kicked: the kick has to land on the other rib', () => {
    // Off the first rib at every other tick of its run (it ends at 44), then nothing held, or
    // forward held looking away from the second rib: no second wall-run, no sternum.
    for (const away of [false, true]) {
      for (let kick = 0; kick <= 70; kick += 2) {
        const s = stand(38.1, LEVEL.mid, S1 - 0.5, NORTH);
        s.goTo(38.1, S0 + 0.3, { sprint: true, r: 0.2 });
        let at = -1;
        let runs = 0;
        drive(
          s,
          (p, k) => {
            runs += +(p.mode === MODE.WALLRUN && p.t === 0);
            if (at < 0 && p.mode === MODE.WALLRUN && p.t === kick) {
              at = k;
              return RUN | JUMP;
            }
            return at >= 0 && !away ? 0 : RUN | (k === 0 ? JUMP : 0);
          },
          (p, k) => (away && at >= 0 && k > at ? toward(p.x, p.z, 37, 100) : NORTH),
          (p, k) => k > 3 && (p.ground || p.y < 5),
          400,
        );
        expect(s.p.ground, `kick ${kick}, away ${away}: ${where(s)}`).toBe(false);
        expect(runs).toBe(1);
      }
    }
  });

  it('keeps the second rib out of reach from the shoulder for a jump with a second jump or a dash', () => {
    // Along the second rib's lane, the second jump or the dash at every other tick: no wall-run
    // on it carries to the sternum. (Jump, dash and second jump together do come to it: the three
    // air moves are worth a wall-run, here as on the Pinion.)
    for (let t = 4; t <= 50; t += 2) {
      for (const o of [{ double: t }, { dash: t }]) {
        const s = stand(42.1, LEVEL.mid, S1 - 0.5, NORTH);
        expect(
          fly(s, [leap([42.1, S0 + 0.3], [42.1, 100], LEVEL.mid, o)]).ok,
          JSON.stringify(o),
        ).toBe(false);
      }
    }
  });
});
