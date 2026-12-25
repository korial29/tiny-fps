// The Dictator's shell heard (docs/BOSS.md "Heard"; the user, 2026-12-25), from the shell as it is
// drawn: each thing once, on its moment; a few voices for the many balls; nothing after his empty bar.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GATHER,
  GATHER_WARN,
  ORB_TELL,
  RISE,
  RISE_SHOCK,
  SHOVE_WIND,
} from '../../../../../shared/boss/acts';
import { ACT, PHASE } from '../../../../../shared/boss/data';
import { BURST, burst, lifeOf, orbsOf } from '../../../../../shared/boss/orbs';
import { WHOLE } from '../../../../../shared/boss/stones';
import { SPOTS } from '../../../../../shared/palace/data';
import { PALACE } from '../../../../../shared/palace/level';
import type { BossState, Burst } from '../../../../../shared/types';
import { build } from '../../../../../shared/world';
import { crossings, peak, rms, sound } from '../../../../../../test/sfx';
import { hearShell } from '../../../../boss/shell/ear';
import { createShell } from '../../../../boss/shell/shell';
import { warmShell } from '../../../../boss/shell/stone';
import type { Vec3 } from '../../../../mesh';
import { Verts } from '../../../../verts';
import { gain, LEVELS } from '../../../audio';
import { GROUP, LOUD } from '../../../levels';
import { SOUND } from '../../../sounds';
import { RATE } from '../../../synth';
import { BREAKS, LATE, PASS } from './data';
import { createShellHearing } from './hear';

const NAMES = Object.fromEntries(Object.entries(SOUND).map(([k, v]) => [v, k]));
const world = build(PALACE);
Array.from(warmShell([1, 3, 5]));
const A = SPOTS.arena;
const FAR: Vec3 = [A[0], A[1] + 30, A[2]];

const setup = (eye: Vec3 = FAR) => {
  const heard: { n: string; at: number }[] = [];
  const cuts: string[] = [];
  let now = 0;
  const audio = {
    play: vi.fn((id: number, _at?: Vec3) => {
      heard.push({ n: NAMES[id], at: Math.round(now * 60) });
      return () => void cuts.push(NAMES[id]);
    }),
  };
  hearShell(
    createShellHearing(
      audio,
      () => 0.5,
      () => now,
    ),
  );
  const shell = createShell(world);
  /** Draws the frames `from` to `to` (ticks), a snapshot every other one. */
  const run = (from: number, to: number, at: (tick: number) => Partial<BossState>) => {
    for (let k = from; k < to; k++) {
      now = k / 60;
      const tick = k - (k % 2);
      const boss: BossState = {
        ...{ phase: PHASE.SHELL, wave: 3, left: 0, hp: 200, act: ACT.ORBS, t: 400, foe: -1 },
        ...{ strikes: [], stones: WHOLE, bursts: [] },
        ...at(tick),
      };
      shell.solids([], now, { tick, over: false, boss });
      // Drawn twice, heard once.
      shell.glows(new Verts(), eye);
      shell.glows(new Verts(), eye);
    }
  };
  return { audio, heard, cuts, run, names: () => heard.map(h => h.n) };
};
/** What a snapshot of `tick` has of the bursts told at `from`. */
const flying = (tick: number, all: { from: number; b: Burst }[]) =>
  all
    .filter(({ from, b }) => tick >= from && tick - from < lifeOf(b.kind))
    .map(({ from, b }) => ({ ...b, t: tick - from }));

afterEach(() => hearShell(undefined));

describe('the shell heard', () => {
  it('assembles once, and locks with the shock wave', () => {
    const { heard, run } = setup();
    run(98, 100, () => ({ phase: PHASE.STORM, act: ACT.KNEEL }));
    run(100, 100 + RISE, t => ({ act: ACT.RISE, t: 4 * Math.ceil((100 + RISE - t) / 4) }));
    run(100 + RISE, 300, () => ({}));
    expect(heard.map(h => h.n)).toEqual(['BOSS_ASSEMBLE', 'BOSS_LOCK']);
    expect(heard[0].at).toBeLessThanOrEqual(102);
    expect(Math.abs(heard[1].at - (100 + RISE - RISE_SHOCK))).toBeLessThanOrEqual(3);
  });

  it('tells each throw once, by its kind, where he is', () => {
    const { audio, heard, run } = setup();
    const kinds = [BURST.SPIRAL, BURST.RING, BURST.FAN, BURST.WAVE, BURST.PUSH];
    const all = kinds.map((k, i) => ({ from: 100 + 50 * i, b: burst(k, 1, 0, i) }));
    run(90, 900, t => ({ bursts: flying(t, all) }));
    const names = ['SPIRAL', 'RING', 'FAN', 'LOW', 'PUSH'].map(n => `BOSS_${n}`);
    expect(heard.map(h => h.n)).toEqual(names);
    heard.forEach((h, i) => expect(Math.abs(h.at - all[i].from)).toBeLessThanOrEqual(4));
    expect(audio.play.mock.calls.every(c => c[1]![0] === A[0] && c[1]![2] === A[2])).toBe(true);
  });

  it('swells once as he gathers, warns once of its end, on time', () => {
    const { heard, run } = setup();
    run(90, 100, () => ({}));
    run(100, 100 + GATHER, t => ({ act: ACT.GATHER, t: 4 * Math.ceil((100 + GATHER - t) / 4) }));
    run(100 + GATHER, 500, () => ({}));
    expect(heard.map(h => h.n)).toEqual(['BOSS_GATHER', 'BOSS_ALERT']);
    expect(heard[0].at).toBeLessThanOrEqual(102);
    expect(Math.abs(heard[1].at - (100 + GATHER - GATHER_WARN))).toBeLessThanOrEqual(3);
  });

  it('cracks once for a stone, never the same way twice running, few for many at once', () => {
    const { audio, names, run } = setup();
    let stones = WHOLE;
    run(90, 100, () => ({}));
    for (let i = 0; i < 6; i++) {
      stones &= ~(1 << (3 * i));
      const left = stones;
      run(100 + 60 * i, 160 + 60 * i, () => ({ stones: left }));
    }
    expect(names()).toHaveLength(6);
    expect(names().every(n => n.startsWith('BOSS_CRACK'))).toBe(true);
    expect(names().some((n, i) => n === names()[i - 1])).toBe(false);
    // Where the stone was, round him.
    const [x, , z] = audio.play.mock.calls[0][1]!;
    expect(Math.hypot(x - A[0], z - A[2])).toBeGreaterThan(0.8);
    const left = stones & ~0b110110110;
    run(460, 480, () => ({ stones: left }));
    expect(names()).toHaveLength(6 + BREAKS.near);
  });

  it('bursts whole once at his empty bar, and takes back the throw that will not come', () => {
    const { cuts, names, run } = setup();
    const all = [{ from: 100, b: burst(BURST.RING, 0, 0, 0) }];
    run(90, 110, t => ({ bursts: flying(t, all) }));
    run(110, 200, () => ({ act: ACT.BROKEN, t: 700, hp: 0, stones: 0 }));
    expect(names()).toEqual(['BOSS_RING', 'BOSS_BLOW']);
    expect(cuts).toEqual(['BOSS_RING']);
  });

  it('is silent for what a late joiner missed, and out of his last phase', () => {
    const { heard, run } = setup();
    run(90, 200, () => ({ phase: PHASE.STORM, act: ACT.RISE, t: RISE }));
    const all = [{ from: 200 - LATE - 10, b: burst(BURST.SPIRAL, 0, 0, 0) }];
    run(200, 260, t => ({ act: ACT.GATHER, t: 380 - t, stones: 7, bursts: flying(t, all) }));
    run(260, 270, () => ({ phase: PHASE.STORM }));
    run(270, 280, () => ({ act: ACT.BROKEN, stones: 0 }));
    expect(heard).toEqual([]);
  });
});

describe('the balls passing close', () => {
  const EYE: Vec3 = [A[0] + 1, A[1] + 1.7, A[2] + 7];

  it('are a few whooshes, near the eye, at the hall’s busiest', () => {
    const { audio, heard, run } = setup(EYE);
    // Sixteen bursts at once, all kinds, all round him.
    const all = Array.from({ length: 16 }, (_, i) => ({
      from: 100 + 6 * i,
      b: burst(i % 4, i, 0, i),
    }));
    let balls = 0;
    all.forEach(({ b }) => {
      const near = new Set<number>();
      for (let t = 0; t < lifeOf(b.kind); t += 2) {
        orbsOf(b, t, A).forEach((o, i) => {
          if (o.s >= 1 && Math.hypot(o.x - EYE[0], o.y - EYE[1], o.z - EYE[2]) < PASS.within) {
            near.add(i);
          }
        });
      }
      balls += near.size;
    });
    run(90, 700, t => ({ bursts: flying(t, all) }));
    const passes = heard.filter(h => h.n === 'BOSS_PASS');
    expect(passes.length).toBeGreaterThan(3);
    expect(passes.length).toBeLessThan(balls / 2);
    // PASS.most at once, whatever its speed.
    const long = (60 * sound('BOSS_PASS').length) / RATE / (1 + PASS.drift);
    for (const { at } of passes) {
      const on = passes.filter(q => q.at <= at && at < q.at + long);
      expect(on.length).toBeLessThanOrEqual(PASS.most);
    }
    for (const [id, at] of audio.play.mock.calls) {
      if (id === SOUND.BOSS_PASS) {
        expect(Math.hypot(...at!.map((v, i) => v - EYE[i]))).toBeLessThan(PASS.within);
      }
    }
  });

  it('are silent far from them', () => {
    const { names, run } = setup();
    run(90, 500, t => ({ bursts: flying(t, [{ from: 100, b: burst(BURST.WAVE, 0, 0, 0) }]) }));
    expect(names()).toEqual(['BOSS_LOW']);
  });
});

describe('the shell’s sounds themselves', () => {
  const part = (n: keyof typeof SOUND, a: number, b: number) =>
    sound(n).subarray(a * RATE, b * RATE);
  const loud = (n: keyof typeof SOUND, s = sound(n)) =>
    rms(s) * gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));

  it('release a throw as its balls leave, over its tell', () => {
    const go = ORB_TELL / 60;
    for (const n of ['BOSS_RING', 'BOSS_FAN', 'BOSS_SPIRAL'] as const) {
      expect(peak(part(n, go, go + 0.1))).toBeGreaterThan(1.8 * peak(part(n, 0, go - 0.02)));
    }
    const push = SHOVE_WIND / 60;
    expect(peak(part('BOSS_PUSH', push, push + 0.1))).toBeGreaterThan(0.8);
  });

  it('make the low wave leap up where the other throws fall', () => {
    const up = (n: keyof typeof SOUND) =>
      crossings(part(n, 0.8, 0.9)) / crossings(part(n, 0.5, 0.6));
    expect(up('BOSS_LOW')).toBeGreaterThan(1.5);
    expect(up('BOSS_RING')).toBeLessThan(1);
  });

  it('swell to the warning, which stands over it; a ball passing stays under a shot', () => {
    const swell = [1, 2, 3, 4].map(t => rms(part('BOSS_GATHER', t, t + 0.15)));
    expect(swell).toEqual([...swell].sort((a, b) => a - b));
    expect(loud('BOSS_ALERT')).toBeGreaterThan(1.5 * loud('BOSS_GATHER'));
    expect(loud('BOSS_PASS')).toBeLessThan(0.7 * loud('LASER'));
    expect(sound('BOSS_ALERT').length / RATE).toBeCloseTo(GATHER_WARN / 60, 1);
  });
});
