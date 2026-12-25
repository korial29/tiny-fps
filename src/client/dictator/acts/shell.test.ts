// The Dictator in his shell of stones (docs/BOSS.md "SHELL"): played as pose-report plays him.
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { GATHER, GATHER_WARN } from '../../../shared/boss/acts';
import { ACT, PHASE } from '../../../shared/boss/data';
import { BURST, burst } from '../../../shared/boss/orbs';
import { ROWS } from '../../../shared/boss/stones';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { OPEN, SIZES } from '../../boss/shell/data';
import type { Vec3 } from '../../mesh';
import { load, play, replay } from '../../pose/report/run';
import type { Frame } from '../../pose/report/run';
import { JOINT as J, turn } from '../../rig';
import { setAct, setBursts, setPhase, throwsOf } from '../state';
import { deedOn } from './deed';

beforeAll(load);
afterEach(() => {
  setAct(ACT.FIGHT, 0);
  setPhase(0);
  setBursts([], 0);
});

/** What `see` makes of each frame of the move, each drawn from the one before it as in a match. */
const seen = <T>(move: string, see: (f: Frame) => T): T[] => {
  const out: T[] = [];
  replay({ role: 'dictator', move, weapon: 'none' }, f => {
    f.r.s = f.s;
    out.push(see(f));
  });
  return out;
};
const off = (f: Frame, at: Vec3): Vec3 => [at[0] - f.p.x, at[1] - f.p.y, at[2] - f.p.z];
/** The tip of a hand's fingers, from his feet's place. */
const tip = (f: Frame, hand: number): Vec3 => {
  const out = turn(f.s.rot[hand], [0, -0.19, 0]);
  return off(f, f.s.pos[hand].map((v, i) => v + out[i]) as Vec3);
};
/** How far the point `at` is from the nearest stone of any row, all round as they turn, metres: under 0 it is in one. */
const clear = ([x, y, z]: Vec3): number => {
  const r = Math.hypot(x, z);
  return Math.min(
    ...ROWS.map((row, i) => {
      const { h, d, lean } = SIZES[i];
      const [dr, dy] = [r - (row.r - OPEN.draw), y - row.y];
      // In the stone's own section: its thickness, then its height.
      const out = Math.abs(dr * Math.cos(lean) + dy * Math.sin(lean)) - d / 2;
      const up = Math.abs(dy * Math.cos(lean) - dr * Math.sin(lean)) - h / 2;
      return Math.max(out, up) < 0
        ? Math.max(out, up)
        : Math.hypot(Math.max(out, 0), Math.max(up, 0));
    }),
  );
};

/** bossshell's ticks: RISE from 60, ORBS from 180, GATHER from 820, ORBS from 1120, BROKEN from 1320. */
const [ORBS, WAVE, GATHERS, END] = [180, 723, 820, 1320];

describe('the Dictator in his shell', () => {
  for (const move of ['bossshell', 'bossshellfelled']) {
    it(`keeps his joints in range: ${move}`, () => {
      expect(play({ role: 'dictator', move, weapon: 'none' }).flatMap(c => c.out)).toEqual([]);
    });
  }

  it('never puts a hand in a stone', () => {
    const gaps = seen('bossshell', f =>
      Math.min(clear(tip(f, J.HAND_L)), clear(tip(f, J.HAND_R)), clear(off(f, f.s.pos[J.HEAD]))),
    );
    expect(Math.min(...gaps.slice(150, END))).toBeGreaterThan(0.05);
  });

  it('draws each throw in, then throws it by its kind as the balls leave', () => {
    const f = seen('bossshell', q => {
      const [l, r] = [tip(q, J.HAND_L), tip(q, J.HAND_R)];
      return { wide: Math.hypot(l[0] - r[0], l[2] - r[2]), high: Math.max(l[1], r[1]) };
    });
    // The first ring: shut before the balls leave, 30 ticks after it is told, wide open just after.
    expect(f[ORBS + 24].wide).toBeLessThan(0.75);
    expect(f[ORBS + 38].wide).toBeGreaterThan(1.3);
    // The wave: over his head, then at his hips.
    expect(f[WAVE + 24].high).toBeGreaterThan(2);
    expect(f[WAVE + 38].high).toBeLessThan(1.1);
  });

  it('throws his head back to the light, then snaps back up', () => {
    const face = seen('bossshell', f => turn(f.s.rot[J.HEAD], [0, 0, -1])[1]);
    const full = GATHERS + GATHER - GATHER_WARN;
    expect(face[full - 10]).toBeGreaterThan(0.5);
    expect(face[full + 16]).toBeLessThan(0.1);
  });

  it('drops to his knees with no jump', () => {
    const f = seen('bossshell', q => q.s.pos.map(at => [...at]));
    let worst = 0;
    for (let i = END - 2; i < f.length; i++) {
      f[i].forEach((at, j) => {
        worst = Math.max(worst, Math.hypot(...at.map((v, n) => v - f[i - 1][j][n])));
      });
    }
    expect(worst).toBeLessThan(0.16);
    expect(Math.abs(f[END + 60][J.SHIN_L][1] - 0.09)).toBeLessThan(0.02);
    expect(Math.abs(f[END + 60][J.SHIN_R][1] - 0.09)).toBeLessThan(0.02);
  });

  it('makes one gesture a burst, however many snapshots tell it', () => {
    const p = { ...STILL, id: 2, ground: false } as PlayerState;
    setPhase(PHASE.SHELL);
    setAct(ACT.ORBS, 200);
    const b = burst(BURST.RING, 0.4, 0, 1);
    setBursts([{ ...b, t: 6 }], 0xffff);
    const d = deedOn(undefined, p, 1 / 60)!;
    expect(d.throws).toHaveLength(1);
    expect(d.throws[0].at).toBeCloseTo(-0.1);
    // The clock wraps between the two.
    setBursts([{ ...b, t: 8 }], 1);
    expect(throwsOf()[0].n).toBe(d.throws[0].n);
    expect(deedOn(d, p, 2 / 60)!.throws).toHaveLength(1);
    setBursts([{ ...b, t: 60 }, burst(BURST.PUSH, 0, 0, 0)], 53);
    expect(deedOn(d, p, 2 / 60)!.throws).toHaveLength(2);
  });
});
