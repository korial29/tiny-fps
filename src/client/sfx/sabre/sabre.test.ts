// The marine's sabre and shield heard (the user, 2026-12-31): thin and clean, apart from the katana's steel and the halberd's
// arc, on the clock of his moves, and one function an event.
import { describe, expect, it, vi } from 'vitest';
import { cpuOf, crossings, peak, rms, sound } from '../../../../test/sfx';
import { CUTS } from '../../../shared/constants/blade';
import { CUT } from '../../../shared/types';
import { CUT_LEAD } from '../../combat/constants';
import { DRAWN, STOWED } from '../../gladius/motion/data/passes';
import { LEVELS, gain } from '../audio';
import { GROUP, LOUD } from '../levels';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { createHum } from './hum';
import { SABRE_IDS } from './ids';
import { createSabre, sabreAhead } from './index';
import { SABRE_SOUNDS, sabreSamples } from './render';

type Name = keyof typeof SOUND;
const secs = (n: Name) => sound(n).length / RATE;
const part = (s: Float32Array, a: number, b: number) =>
  s.subarray(Math.round(a * RATE), Math.round(b * RATE));
/** When `s` is at its loudest, seconds, by its 4 ms. */
const top = (s: Float32Array) => {
  let [t, m] = [0, 0];
  for (let a = 0; a + 0.004 < s.length / RATE; a += 0.001) {
    const v = rms(part(s, a, a + 0.004));
    if (v > m) {
      [t, m] = [a, v];
    }
  }
  return t;
};
/** The share of the energy of `s` under `hz`. */
const under = (s: Float32Array, hz: number) => {
  let [low, a, b] = [0, 0, 0];
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE);
  for (const x of s) {
    a += (x - a) * k;
    b += (a - b) * k;
    low += b * b;
  }
  return low / (s.length * rms(s) ** 2);
};
const level = (n: Name) => gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));
const TAKES = ['A', 'B'] as const;
const LINES = [
  ['THRUST', CUT.THRUST],
  ['RETURN', CUT.LEFT],
  ['SLASH', CUT.RIGHT],
] as const;

describe("the sabre's sounds", () => {
  it('are each given to the bank, once, and made in under half a second in all', () => {
    const bank = vi.fn();
    sabreAhead({ bank }).forEach(step => step());
    expect(bank.mock.calls.map(([id]) => id as number).sort((a, b) => a - b)).toEqual(
      Object.values(SABRE_IDS),
    );
    expect(cpuOf(() => SABRE_SOUNDS.forEach(sabreSamples), 500)).toBeLessThan(500);
  });

  it('cut thin and high, with none of the halberd’s lows, loudest as the blade strikes', () => {
    const halberd = sound('HALBERD_SWING_A');
    for (const [name, cut] of LINES) {
      for (const k of TAKES) {
        const s = sound(`SABRE_${name}_${k}`);
        expect(crossings(s)).toBeGreaterThan(2 * crossings(halberd));
        expect(under(s, 1000)).toBeLessThan(0.05 * under(halberd, 1000));
        expect(Math.abs(top(s) - CUT_LEAD[cut] / 60)).toBeLessThan(0.02);
        // Over before he is back on guard.
        const { ticks, strike } = CUTS[cut];
        expect(s.length / RATE).toBeLessThan((ticks - strike + CUT_LEAD[cut]) / 60);
      }
      expect(sound(`SABRE_${name}_A`)).not.toEqual(sound(`SABRE_${name}_B`));
    }
  });

  it('tell the return from the slash: one goes out rising, the other falling', () => {
    const tail = (n: Name) => crossings(part(sound(n), 0.12, 0.2));
    const strike = (n: Name) => crossings(part(sound(n), 0.03, 0.06));
    expect(tail('SABRE_RETURN_A')).toBeGreaterThan(strike('SABRE_RETURN_A'));
    expect(tail('SABRE_SLASH_A')).toBeLessThan(strike('SABRE_SLASH_A'));
  });

  it('light the blade as the draw shows it, and put it out as it goes in', () => {
    const [out, away] = [sound('SABRE_OUT'), sound('SABRE_AWAY')];
    expect(rms(part(out, 0.18, DRAWN.out[0] - 0.01))).toBeLessThan(
      0.02 * rms(part(out, ...DRAWN.out)),
    );
    expect(secs('SABRE_OUT')).toBeLessThan(DRAWN.done + 0.02);
    expect(crossings(part(out, 0.38, 0.43))).toBeGreaterThan(crossings(part(out, 0.325, 0.36)));
    expect(top(away)).toBeLessThan(STOWED.in[1] + 0.01);
    expect(rms(part(away, 0.2, STOWED.left - 0.01))).toBeLessThan(0.02 * rms(part(away, 0, 0.15)));
    expect(peak(part(away, STOWED.left, STOWED.left + 0.03))).toBeGreaterThan(0.1);
  });

  it('choke a block, ring high and long for a parry', () => {
    const parry = sound('SABRE_PARRY');
    for (const k of TAKES) {
      const block = sound(`SABRE_BLOCK_${k}`);
      expect(block.length / RATE).toBeLessThan(0.25);
      expect(crossings(part(parry, 0, 0.1))).toBeGreaterThan(1.3 * crossings(part(block, 0, 0.1)));
      expect(rms(part(parry, 0.3, 0.4))).toBeGreaterThan(0.02);
      // A stopped shot is over before a rifle's next, one struck back goes on and up.
      expect(secs(`SABRE_STOP_${k}`)).toBeLessThan(0.12);
      expect(secs(`SABRE_BACK_${k}`)).toBeGreaterThan(2 * secs(`SABRE_STOP_${k}`));
    }
  });

  it('are never run hard into full scale, one by one nor all of a fight at once', () => {
    for (const id of SABRE_SOUNDS) {
      const s = sabreSamples(id);
      const most = peak(s);
      expect(most).toBeLessThan(0.91);
      // Not flattened: next to no sample sits at the top.
      expect(s.filter(x => Math.abs(x) > 0.97 * most).length / s.length).toBeLessThan(0.002);
    }
    const sum = new Float32Array(2 * RATE);
    const add = (n: Name, at: number) =>
      sound(n).forEach((x, i) => (sum[Math.round(at * RATE) + i] += level(n) * x));
    add('SABRE_SLASH_A', 0);
    add('SABRE_RETURN_A', 0);
    for (const n of [
      'SABRE_FLESH_A',
      'KATANA_KILL',
      'SABRE_WALL_A',
      'SABRE_PARRY',
      'SABRE_BLOCK_A',
      'SABRE_STOP_A',
      'SABRE_BACK_A',
    ] as const) {
      add(n, 0.045);
    }
    expect(peak(sum)).toBeLessThan(1);
    // What one fight brings together stays under the limiter's knee.
    const few = new Float32Array(RATE);
    for (const n of ['SABRE_SLASH_A', 'SABRE_FLESH_A', 'SABRE_STOP_A', 'SABRE_BLOCK_A'] as const) {
      sound(n).forEach((x, i) => (few[i] += level(n) * x));
    }
    expect(peak(few)).toBeLessThan(gain(-3));
  });

  it('hum far under the cuts, even, its loop closed', () => {
    const hum = sound('SABRE_HUM');
    expect(rms(hum) * level('SABRE_HUM')).toBeLessThan(
      0.2 * rms(sound('SABRE_SLASH_A')) * level('SABRE_SLASH_A'),
    );
    const parts = Array.from({ length: 5 }, (_, i) => rms(part(hum, i / 2, i / 2 + 0.5)));
    expect(Math.max(...parts)).toBeLessThan(1.5 * Math.min(...parts));
    expect(Math.abs(hum[0] - hum.at(-1)!)).toBeLessThan(0.15);
  });
});

describe('the sabre heard', () => {
  const made = () => {
    const play = vi.fn();
    return {
      play,
      sabre: createSabre({ play }, () => 0.5),
      ids: () => play.mock.calls.map(c => c[0]),
    };
  };

  it('has a sound for every cut there is, never the same take twice in a row', () => {
    const { sabre, ids, play } = made();
    for (const cut of Object.values(CUT)) {
      play.mockClear();
      sabre.cut(cut);
      sabre.cut(cut, true, [1, 2, 3]);
      const [a, b] = ids();
      expect(Math.abs(a - b)).toBe(1);
      const [[, , db, rate], [, at, louder, slower]] = play.mock.calls;
      expect(at).toEqual([1, 2, 3]);
      expect(louder).toBeGreaterThan(db);
      expect(slower).toBeLessThan(rate);
    }
  });

  it('plays each event’s own, centred without a place', () => {
    const { sabre, ids, play } = made();
    sabre.drawn();
    sabre.opened();
    sabre.met('block');
    sabre.met('block');
    sabre.met('parry');
    sabre.shot(false);
    sabre.shot(true);
    sabre.flesh();
    sabre.wall();
    sabre.folded();
    sabre.stowed();
    expect(ids()).toEqual([
      SOUND.SABRE_OUT,
      SOUND.SABRE_SHIELD_OPEN,
      SOUND.SABRE_BLOCK_A,
      SOUND.SABRE_BLOCK_B,
      SOUND.SABRE_PARRY,
      SOUND.SABRE_STOP_A,
      SOUND.SABRE_BACK_A,
      SOUND.SABRE_FLESH_A,
      SOUND.SABRE_WALL_A,
      SOUND.SABRE_SHIELD_FOLD,
      SOUND.SABRE_AWAY,
    ]);
    expect(play.mock.calls.every(([, at]) => at === undefined)).toBe(true);
  });

  it('hums only while the blade is out, told once a change', () => {
    const set = vi.fn();
    const loop = vi.fn(() => ({ set }));
    const hum = createHum({ loop });
    [false, true, true, false, false].forEach(hum);
    expect(loop).toHaveBeenCalledTimes(1);
    expect(set.mock.calls).toEqual([
      [1, 1],
      [0, 1],
    ]);
  });
});
