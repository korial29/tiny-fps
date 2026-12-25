// The Dictator beaten down (docs/BOSS.md; the user, 2026-12-24): played as pose-report plays them.
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ACT, PHASE } from '../../../shared/boss/data';
import { EXEC } from '../../../shared/constants/health';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { load, play, replay } from '../../pose/report/run';
import type { Frame } from '../../pose/report/run';
import { JOINT as J, turn } from '../../rig';
import type { Vec3 } from '../../mesh';
import { setAct, setPhase } from '../state';
import { deedOn } from './deed';

beforeAll(load);
afterEach(() => {
  setAct(ACT.FIGHT, 0);
  setPhase(0);
});

/** What `see` makes of each frame of the move, by frame. */
const seen = <T>(move: string, weapon: string, see: (f: Frame) => T): T[] => {
  const out: T[] = [];
  replay({ role: 'dictator', move, weapon }, f => out.push(see(f)));
  return out;
};
const up = (f: Frame, j: number) => f.s.pos[j][1] - f.p.y;

describe('the acts of the Dictator', () => {
  for (const weapon of ['none', 'katana']) {
    for (const move of ['bosskneel', 'bossbroken', 'bossrise', 'bosskatana', 'bossfists']) {
      it(`keeps his joints in range and on the floor: ${move}, ${weapon}`, () => {
        expect(play({ role: 'dictator', move, weapon }).flatMap(c => c.out)).toEqual([]);
      });
    }
  }

  it('kneels on the right knee, the left foot planted, and is up again at the end', () => {
    const f = seen('bosskneel', 'katana', q => [
      up(q, J.SHIN_R),
      up(q, J.SHIN_L),
      // The lowest of his left sole: the heel or the ball.
      up(q, J.FOOT_L) +
        Math.min(...[0.07, -0.13].map(z => turn(q.s.rot[J.FOOT_L], [0, -0.06, z])[1])),
      up(q, J.PELVIS),
    ]);
    // From the fall's end to half a second before the act's: 24 + 26 to 174 - 36.
    for (const [knee, other, sole] of f.slice(50, 138)) {
      expect(Math.abs(knee - 0.09)).toBeLessThan(0.02);
      expect(other).toBeGreaterThan(0.35);
      expect(Math.abs(sole)).toBeLessThan(0.02);
    }
    expect(f[176][3]).toBeGreaterThan(0.85);
  });

  it('is on both knees when broken, and never still', () => {
    const f = seen('bossbroken', 'none', q => [
      up(q, J.SHIN_L),
      up(q, J.SHIN_R),
      q.s.pos[J.HEAD][0] - q.p.x,
    ]).slice(60, 440);
    for (const [l, r] of f) {
      expect(Math.abs(l - 0.09)).toBeLessThan(0.02);
      expect(Math.abs(r - 0.09)).toBeLessThan(0.02);
    }
    const head = f.map(v => v[2]);
    expect(Math.max(...head) - Math.min(...head)).toBeGreaterThan(0.2);
  });

  it('throws his arms wide as he is up', () => {
    // RISE ends at 84 + 120.
    const f = seen('bossrise', 'none', q =>
      Math.hypot(...[0, 1, 2].map(i => q.s.pos[J.HAND_L][i] - q.s.pos[J.HAND_R][i])),
    );
    expect(f[196]).toBeGreaterThan(1.2);
    expect(f[120]).toBeLessThan(0.5);
  });

  it('is struck on his knees, and thrown down by the last blow', () => {
    for (const move of ['bosskatana', 'bossfists']) {
      const f = seen(move, 'katana', q => {
        const [chest, neck] = [q.s.pos[J.CHEST], q.s.pos[J.NECK]] as Vec3[];
        const fist = q.killer!.s.pos[J.HAND_R];
        const gap = (at: Vec3) => Math.hypot(...[0, 1, 2].map(i => at[i] - fist[i]));
        return { head: up(q, J.HEAD), gap: Math.min(gap(chest), gap(neck)), hand: up(q, J.HAND_R) };
      });
      const blows = f.slice(100, 100 + EXEC.TICKS + 4);
      expect(Math.min(...blows.map(q => q.head))).toBeGreaterThan(0.8);
      if (move === 'bossfists') {
        // The fist in him at the first blow, on his head's height at the last.
        expect(Math.min(...blows.slice(30, 44).map(q => q.gap))).toBeLessThan(0.22);
        expect(Math.min(...blows.slice(84).map(q => q.gap))).toBeLessThan(0.35);
      }
      // On the floor a quarter of a second after it, up on his feet two seconds after.
      expect(f[100 + EXEC.TICKS + 16].head).toBeLessThan(0.45);
      expect(f[100 + EXEC.TICKS + 118].head).toBeGreaterThan(1.3);
    }
  });

  it('costs nothing in his plain fight', () => {
    const p = { ...STILL, id: 2 } as PlayerState;
    setPhase(PHASE.SABER);
    setAct(ACT.FIGHT, 0);
    expect(deedOn(undefined, p, 1 / 60)).toBeUndefined();
    setAct(ACT.KNEEL, 150);
    const deed = deedOn(undefined, p, 1 / 60);
    expect(deed?.scene).toBe(ACT.KNEEL);
    // Fading back to the plain stance, then none.
    setAct(ACT.FIGHT, 0);
    let d = deedOn(deed, p, 1 / 60);
    expect(d?.on).toBe(false);
    for (let i = 0; i < 60; i++) {
      d = deedOn(d, p, 1 / 60);
    }
    expect(d).toBeUndefined();
    setAct(ACT.BROKEN, 0);
    expect(deedOn(undefined, { ...p, down: 9 } as PlayerState, 1 / 60)).toBeUndefined();
  });
});
