// The marine's sabre and shield heard (the user, 2026-12-31): heavy, dark and low, with no "poc", apart from the halberd's arc,
// on the clock of his moves, and one function an event.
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
/** Its front, from a tenth of its loudest to 0.7 of it, its body, until it is 12 dB under it, seconds; and its last 5 ms, a share of it. */
const shape = (s: Float32Array) => {
  const n = Math.round(0.002 * RATE);
  const sq = new Float64Array(s.length + 1);
  s.forEach((x, i) => (sq[i + 1] = sq[i] + x * x));
  const e = Array.from({ length: s.length - n }, (_, i) => Math.sqrt((sq[i + n] - sq[i]) / n));
  const most = e.reduce((a, b) => Math.max(a, b), 0);
  const on = e.findIndex(x => x > 0.1 * most);
  return {
    rise: (e.findIndex(x => x > 0.7 * most) - on) / RATE,
    body: (e.reduce((last, x, i) => (x > 0.25 * most ? i : last), 0) - on) / RATE,
    end: rms(s.subarray(-Math.round(0.005 * RATE))) / most,
  };
};
/** How far the grain of `s` (over 500 Hz) stands out in spikes: its kurtosis in its loud 20 ms, 3 for an even noise. */
const spiky = (s: Float32Array) => {
  let low = 0;
  const k = 1 - Math.exp((-2 * Math.PI * 500) / RATE);
  const high = s.map(x => x - (low += (x - low) * k));
  const n = Math.round(0.02 * RATE);
  const blocks = Array.from({ length: Math.floor(s.length / n) }, (_, i) =>
    high.subarray(i * n, (i + 1) * n),
  );
  const most = Math.max(...blocks.map(rms));
  const loud = blocks.filter(b => rms(b) > 0.3 * most);
  const own = loud.map(b => b.reduce((m, x) => m + x ** 4, 0) / b.length / rms(b) ** 4);
  return own.reduce((m, x) => m + x, 0) / own.length;
};
const level = (n: Name) => gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0));
const TAKES = ['A', 'B'] as const;
const LINES = [
  ['THRUST', CUT.THRUST],
  ['RETURN', CUT.LEFT],
  ['SLASH', CUT.RIGHT],
] as const;

describe("the sabre's sounds", () => {
  it('are each given to the bank, once, and each made in a frame or few', () => {
    const bank = vi.fn();
    sabreAhead({ bank }).forEach(step => step());
    expect(bank.mock.calls.map(([id]) => id as number).sort((a, b) => a - b)).toEqual(
      Object.values(SABRE_IDS),
    );
    // Room for CI's slower runner (96 ms there, 2026-12-31), as the chief's sounds have.
    SABRE_SOUNDS.forEach(id => expect(cpuOf(() => sabreSamples(id), 150)).toBeLessThan(150));
  });

  it('are dark and low, their body heard on small speakers too', () => {
    for (const id of SABRE_SOUNDS) {
      const s = sabreSamples(id);
      expect(under(s, 3000)).toBeGreaterThan(0.78);
      expect(under(s, 1000)).toBeGreaterThan(0.5);
      // Not a rumble that a small speaker drops.
      expect(under(s, 120)).toBeLessThan(0.45);
    }
  });

  it('have no poc: each comes in over some ms, has a body, and fades out', () => {
    for (const id of SABRE_SOUNDS.filter(x => x !== SOUND.SABRE_HUM)) {
      const { rise, body, end } = shape(sabreSamples(id));
      expect(rise, `${id}`).toBeGreaterThan(0.004);
      expect(body).toBeGreaterThan(0.06);
      expect(end).toBeLessThan(0.05);
    }
  });

  it('flow where the halberd arcs: far fewer spikes in their grain', () => {
    for (const n of ['SLASH_A', 'RETURN_A', 'THRUST_A', 'BLOCK_A', 'FLESH_A'] as const) {
      expect(spiky(sound(`SABRE_${n}`))).toBeLessThan(0.75 * spiky(sound('HALBERD_SWING_A')));
    }
  });

  it('are loudest as the blade strikes, and over by the time he is back on guard', () => {
    for (const [name, cut] of LINES) {
      const { ticks, strike } = CUTS[cut];
      for (const k of TAKES) {
        const s = sound(`SABRE_${name}_${k}`);
        expect(Math.abs(top(s) - CUT_LEAD[cut] / 60)).toBeLessThan(0.03);
        expect(s.length / RATE).toBeLessThan((ticks - strike + CUT_LEAD[cut]) / 60 + 0.03);
      }
      expect(sound(`SABRE_${name}_A`)).not.toEqual(sound(`SABRE_${name}_B`));
    }
  });

  it('raise the power as the draw shows the blade, and let it down as it goes in', () => {
    const [out, away] = [sound('SABRE_OUT'), sound('SABRE_AWAY')];
    expect(top(out)).toBeGreaterThan(DRAWN.out[0]);
    expect(top(out)).toBeLessThan(DRAWN.out[1] + 0.03);
    expect(top(away)).toBeLessThan(STOWED.in[1]);
    expect(crossings(part(away, 0.2, 0.35))).toBeLessThan(crossings(part(away, 0, 0.15)));
  });

  it('leave more after a parry than after a block, and more after a shot struck back than one stopped', () => {
    const late = (n: Name) => rms(part(sound(n), 0.2, 0.3)) * level(n);
    for (const k of TAKES) {
      expect(late('SABRE_PARRY')).toBeGreaterThan(2 * late(`SABRE_BLOCK_${k}`));
      expect(late(`SABRE_BACK_${k}`)).toBeGreaterThan(1.3 * late(`SABRE_STOP_${k}`));
    }
  });

  it('are never run hard into full scale, one by one nor all of a fight at once', () => {
    for (const id of SABRE_SOUNDS) {
      const s = sabreSamples(id);
      const most = peak(s);
      expect(most).toBeLessThan(0.91);
      // Not flattened: next to no sample sits at the top.
      expect(s.filter(x => Math.abs(x) > 0.97 * most).length / s.length).toBeLessThan(0.005);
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
