import { describe, expect, it } from 'vitest';
import { FORWARD, FIRE, hit, armed } from '../../../test/gun';
import { EXEC } from '../constants/health';
import { CUTS, LOCK_BREAK, LOCK_TICKS } from '../constants/blade';
import { STRIKE, sabering } from '../gun';
import { CUT, KEY } from '../types';
import type { PlayerState } from '../types';

describe('a saber lock', () => {
  const locked = (over: Partial<PlayerState> = {}) =>
    armed(0, 0, {
      blade: true,
      wield: true,
      lock: LOCK_TICKS,
      foe: 1,
      pushes: 0,
      pressed: true,
      away: 0,
      ...over,
    });

  it('holds him where he is, the katana in hand, and starts no cut nor shot', () => {
    const p = locked();
    for (let k = 0; k < 30; k++) {
      expect(hit(p, FORWARD | KEY.SPRINT | (k % 2 ? 0 : FIRE))).toBe(STRIKE.NONE);
    }
    expect([p.x, p.z, p.swing, p.shots, p.wield]).toEqual([0, 0, 0, 0, true]);
  });

  it('counts a press of FIRE, not a hold: one push for each time it goes down', () => {
    const p = locked({ pressed: false });
    for (const keys of [FIRE, FIRE, FIRE, 0, FIRE, 0, 0, FIRE]) {
      hit(p, keys);
    }
    expect(p.pushes).toBe(3);
    // Held at the start of the lock (the press that cut), the first does not count.
    const q = locked();
    hit(q, FIRE);
    expect(q.pushes).toBe(0);
  });

  it('counts the steps a side or back key is held, up to LOCK_BREAK, and starts again when let go', () => {
    const p = locked();
    for (let k = 0; k < 10; k++) {
      hit(p, KEY.LEFT);
    }
    expect(p.away).toBe(10);
    hit(p, FORWARD);
    expect(p.away).toBe(0);
    for (let k = 0; k < LOCK_BREAK + 10; k++) {
      hit(p, KEY.BACK | KEY.RIGHT);
    }
    expect(p.away).toBe(LOCK_BREAK);
  });

  it('runs down to 1 and waits there for the host', () => {
    const p = locked({ lock: 3 });
    for (let k = 0; k < 5; k++) {
      hit(p, 0);
    }
    expect(p.lock).toBe(1);
  });
});

describe('a katana’s execution (EXEC)', () => {
  const locked = (exec: number, over: Partial<PlayerState> = {}) =>
    armed(0, 0, {
      blade: true,
      wield: true,
      lock: EXEC.TICKS,
      foe: 1,
      pressed: true,
      exec,
      ...over,
    });

  it('starts the swordsman’s cut down and cut across on their ticks, whatever the keys, and strikes no one', () => {
    const p = locked(EXEC.KILLER);
    const starts: [number, number][] = [];
    for (let e = 1; e < EXEC.TICKS; e++) {
      const was = p.swing ?? 0;
      expect(hit(p, FORWARD | KEY.LEFT | FIRE | (e % 2 ? KEY.SPECIAL : 0))).toBe(STRIKE.NONE);
      if (p.swing! > was) {
        starts.push([e, p.cut!]);
      }
      expect([p.x, p.z, p.shots, p.wield, p.away, p.pushes]).toEqual([0, 0, 0, true, 0, 0]);
    }
    expect(starts).toEqual([
      [EXEC.CUTS[0], CUT.THRUST],
      [EXEC.CUTS[1], CUT.SLASH],
    ]);
    // Held at 1 for the host, on the strike of the cut down.
    expect(p.lock).toBe(1);
    expect(CUTS[CUT.SLASH].ticks - p.swing!).toBe(CUTS[CUT.SLASH].strike);
  });

  it('holds his victim still with nothing in hand and no cut', () => {
    const p = locked(EXEC.VICTIM);
    for (let e = 1; e < EXEC.TICKS; e++) {
      hit(p, FORWARD | KEY.SPRINT | FIRE | KEY.BLADE);
    }
    expect([p.x, p.z, p.swing, p.wield, p.lock]).toEqual([0, 0, 0, false, 1]);
  });

  it('throws the fists’ execution no cut and keeps it empty-handed, the katana it does not hold left alone', () => {
    const p = locked(EXEC.KILLER, { wield: false });
    for (let e = 1; e < EXEC.TICKS; e++) {
      expect(hit(p, FORWARD | FIRE | KEY.BLADE)).toBe(STRIKE.NONE);
      expect([p.x, p.z, p.swing, p.wield, p.shots]).toEqual([0, 0, 0, false, 0]);
    }
    expect([p.lock, p.blade]).toEqual([1, true]);
  });

  it('is no saber lock', () => {
    expect([sabering(locked(EXEC.KILLER)), sabering(locked(0)), sabering(armed(0, 0))]).toEqual([
      false,
      true,
      false,
    ]);
  });
});
