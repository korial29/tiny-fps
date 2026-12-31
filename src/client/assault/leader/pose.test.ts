// The leader's body (the user, 2026-12-31): out of every rider's slot and way to the ramp, on the deck, facing his troops, his
// gestures on his phrases whatever their lengths.
import { describe, expect, it } from 'vitest';
import { LEAD_TICKS, RUN_TICKS } from '../../../shared/assault';
import { PLAYER_R, TICK_HZ } from '../../../shared/constants/core';
import { SLOTS } from '../../../shared/assault/data';
import { JOINT, solve, turn } from '../../rig';
import { WORDS } from '../../voice/leader/words';
import type { Leader } from '../../voice/leader/chief';
import { sideOf } from './data';
import { leading } from './pose';
import { secondsAt } from './score';

const ALL = Object.keys(WORDS) as Leader[];
const LANES = [0, 1, 2];
const at = (faction: Leader, lane: number, t: number, rest = {}) =>
  solve(leading({ faction, lane, t, from: 90, ...rest }).pose);

describe('the leader at the bow', () => {
  it('stands clear of the slots and of the way from them to the ramp', () => {
    const way = Math.max(...SLOTS.map(([across]) => Math.abs(across))) + PLAYER_R;
    for (const f of ALL) {
      for (const lane of LANES) {
        for (let t = 1; t < LEAD_TICKS + RUN_TICKS + 300; t += 15) {
          const s = at(f, lane, t);
          for (const j of [JOINT.PELVIS, JOINT.CHEST, JOINT.FOOT_L, JOINT.FOOT_R]) {
            expect(s.pos[j][0] * sideOf(lane)).toBeGreaterThan(way);
          }
        }
      }
    }
  });

  it('faces the troops while he speaks, the ramp at the grounding', () => {
    for (const f of ALL) {
      const nose = (t: number) => turn(at(f, 1, t).rot[JOINT.CHEST], [0, 0, -1])[2];
      expect(nose(200)).toBeGreaterThan(0.3);
      expect(nose(LEAD_TICKS + RUN_TICKS)).toBeLessThan(0);
    }
  });

  it('speaks to his troops, his head near level, not thrown back (the user, 2026-12-31)', () => {
    for (const f of ALL) {
      for (const lane of [0, 1]) {
        const up: number[] = [];
        for (let t = 60; t < 90 + WORDS[f].secs * TICK_HZ + 20; t += 2) {
          const nose = turn(at(f, lane, t).rot[JOINT.HEAD], [0, 0, -1]);
          up.push((Math.asin(nose[1]) * 180) / Math.PI);
        }
        expect(Math.max(...up), `${f} ${lane}`).toBeLessThan(15);
        const mean = up.reduce((a, b) => a + b) / up.length;
        expect(Math.abs(mean), `${f} ${lane}`).toBeLessThan(3.5);
      }
    }
  });

  it('has no jump from one frame to the next, nor when he is cut short', () => {
    for (const f of ALL) {
      let was = at(f, 1, 1);
      for (let t = 2; t < 1100; t++) {
        const s = at(f, 1, t, t >= 260 && t < 700 ? { cut: 260 } : {});
        if (t !== 700) {
          const most = Math.max(
            ...s.pos.map((p, j) => Math.hypot(...p.map((v, i) => v - was.pos[j][i]))),
          );
          expect(most, `${f} ${t}`).toBeLessThan(0.16);
        }
        was = s;
      }
    }
  });

  it('ducks at a burst', () => {
    for (const f of ALL) {
      const low = (bursts: { tick: number; side: 1 | -1 }[]) =>
        Math.min(
          ...Array.from({ length: 30 }, (_, i) => at(f, 1, 300 + i, { bursts }).pos[JOINT.HEAD][1]),
        );
      expect(low([])).toBeGreaterThan(low([{ tick: 300, side: 1 }]) + 0.03);
    }
  });

  it('keeps his score on the phrases, whatever their lengths', () => {
    const phrases = [
      [0.5, 1],
      [2, 4],
    ] as const;
    expect([0, 0.8, 1, 1.4, 1.8].map(k => secondsAt(k, phrases))).toEqual([0.5, 1, 2, 3, 4]);
  });
});
