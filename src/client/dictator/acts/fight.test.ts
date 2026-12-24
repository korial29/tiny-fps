// The Dictator in the storm and with the blade told (docs/BOSS.md): played as pose-report plays them.
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { BROKEN_LAST, FLUNG, HEAVY_AT, HEAVY_WIND } from '../../../shared/boss/acts';
import { ACT, PHASE } from '../../../shared/boss/data';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { C, S, TIP } from '../../katana/constants';
import { load, play, replay } from '../../pose/report/run';
import type { Frame } from '../../pose/report/run';
import { JOINT as J, turn } from '../../rig';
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
/** The katana's way out of his right hand, in the world. */
const blade = (f: Frame) => turn(f.s.rot[J.HAND_R], [0, -S, -C]);

/** The first heavy blow of bossheavy: told at 30, struck from there on. */
const [TOLD, BLOW] = [30, 30 + HEAVY_WIND];

describe('the Dictator in the storm and with his blade', () => {
  for (const [move, weapon] of [
    ['bossstorm', 'none'],
    ['bossdrop', 'none'],
    ['bossheavy', 'katana'],
    ['bossheavy', 'none'],
    ['bosscharge', 'katana'],
  ]) {
    it(`keeps his joints in range and over the floor: ${move}, ${weapon}`, () => {
      expect(play({ role: 'dictator', move, weapon }).flatMap(c => c.out)).toEqual([]);
    });
  }

  it('hangs with his toes down, calls with his hands over his head, and slumps when spent', () => {
    const f = seen('bossstorm', 'none', q => ({
      head: up(q, J.HEAD),
      hands: Math.min(up(q, J.HAND_L), up(q, J.HAND_R)),
      toes: turn(q.s.rot[J.FOOT_L], [0, 0, -1])[1],
    }));
    expect(f[110].toes).toBeLessThan(-0.5);
    expect(f[170].hands).toBeGreaterThan(f[170].head);
    // A second into SINK (312): bowed, the hands under his belt.
    expect(f[372].head).toBeLessThan(f[110].head - 0.2);
    expect(f[372].hands).toBeLessThan(0.95);
  });

  it('jerks as a volley falls', () => {
    const chest = seen('bossstorm', 'none', q => turn(q.s.rot[J.CHEST], [0, 0, -1])[1]);
    // The volley at tick 247: thrown open past where he was as he gathered it.
    expect(Math.max(...chest.slice(247, 256)) - chest[245]).toBeGreaterThan(0.12);
  });

  it('falls out of the air, then lands on his right knee', () => {
    const f = seen('bossdrop', 'none', q => [q.p.y, up(q, J.SHIN_R)]);
    expect(f[60][0]).toBeGreaterThan(0.2);
    expect(f[60][1]).toBeGreaterThan(0.3);
    for (const [y, knee] of f.slice(100, 150)) {
      expect(y).toBe(0);
      expect(Math.abs(knee - 0.09)).toBeLessThan(0.02);
    }
  });

  it('has the blade high within 0.2 s of its wind-up, and on his mark as the host strikes', () => {
    const f = seen('bossheavy', 'katana', q => ({
      g: blade(q),
      tip: up(q, J.HAND_R) + TIP * blade(q)[1],
    }));
    expect(f[TOLD + 12].tip).toBeGreaterThan(2);
    expect(f[BLOW - 1].tip).toBeGreaterThan(1.9);
    const struck = f[BLOW + HEAVY_AT];
    expect(struck.g[2]).toBeLessThan(-0.95);
    expect(struck.tip).toBeGreaterThan(0.6);
    expect(struck.tip).toBeLessThan(1.4);
  });

  it('levels his point at the mark, and runs behind it', () => {
    const g = seen('bosscharge', 'katana', q => blade(q));
    // AIM from 30 to 78, CHARGE to 130, facing east.
    for (const v of [...g.slice(46, 76), ...g.slice(92, 128)]) {
      expect(v[0]).toBeGreaterThan(0.95);
    }
  });

  it('keeps the launcher on his shoulder in his bunker', () => {
    const p = { ...STILL, id: 2, ground: true } as PlayerState;
    for (const [phase, on] of [
      [PHASE.SABER, true],
      [PHASE.BUNKER, false],
    ] as const) {
      setPhase(phase);
      for (const act of [ACT.REST, ACT.WINDUP]) {
        setAct(act, 60);
        expect(!!deedOn(undefined, p, 1 / 60)?.on).toBe(on);
      }
    }
  });

  it('falls through the air when thrown out of his bunker, though his act is told before he is off its floor', () => {
    const p = { ...STILL, id: 2, ground: true } as PlayerState;
    setPhase(PHASE.BUNKER);
    setAct(ACT.BROKEN, BROKEN_LAST + FLUNG);
    let d = deedOn(undefined, p, 1 / 60);
    const on = (ground: boolean, n: number) => {
      for (let k = 0; k < n; k++) {
        d = deedOn(d, { ...p, ground }, 1 / 60);
      }
      return d!;
    };
    expect(on(true, 6).falls).toBe(false);
    expect(on(false, 72)).toMatchObject({ falls: true, scene: ACT.BROKEN });
    // Landed: down on his knees from there, and no fall again if he is nudged off the floor.
    const { fell } = on(true, 1);
    expect(fell).toBeGreaterThan(1);
    expect(on(false, 5)).toMatchObject({ falls: false, fell });
  });
});
