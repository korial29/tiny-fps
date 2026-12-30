import { describe, expect, it } from 'vitest';
import { LEVELS } from '../audio';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { marineSamples } from './bank';
import { fallAt, renderBeam, renderShot } from './beam';
import { SHOT_DB, TAKES } from './data/levels';
import { PISTOL, RIFLE } from './data/shots';
import { renderGun, takeSeed } from './render';

const GUNS = [
  ['pistol', PISTOL, 500, SOUND.PISTOL_SHOT],
  ['rifle', RIFLE, 1500, SOUND.RIFLE_SHOT],
] as const;
const TAKE = Array.from({ length: TAKES }, (_, i) => i);
const db = (power: number) => 10 * Math.log10(power);
const energy = (s: Float32Array) => s.reduce((e, x) => e + x * x, 0);
const part = (s: Float32Array, from: number, to: number) =>
  energy(s.subarray(Math.round(from * RATE), Math.round(to * RATE))) / (to - from);
/** The strength of `s` from `from` to `to` seconds, at `hz`. */
const at = (s: Float32Array, from: number, to: number, hz: number) => {
  let [c, d] = [0, 0];
  const w = (2 * Math.PI * hz) / RATE;
  s.subarray(from * RATE, to * RATE).forEach((x, i) => {
    c += x * Math.cos(w * i);
    d += x * Math.sin(w * i);
  });
  return c * c + d * d;
};

describe.each(GUNS)("the %s's laser (the user, 2026-12-30)", (gun, r, first, id) => {
  const beam = r.beam!;
  const guns = TAKE.map(i => renderGun(r, takeSeed(first, i)));
  const beams = TAKE.map(i => renderBeam(beam, r.secs, takeSeed(first, i), i));
  const shots = TAKE.map(i => renderShot(r, first, i));

  it('is in the shots the match plays, over the whole gun', () => {
    TAKE.forEach(take => {
      expect(marineSamples(id + take)).toEqual(shots[take]);
      for (let i = 0; i < shots[take].length; i += 97) {
        expect(shots[take][i]).toBeCloseTo(beam.gun * guns[take][i] + beams[take][i], 5);
      }
      expect(Math.abs(shots[take].at(-1)!)).toBe(0);
    });
  });

  it('is heard, and stays well under the gun', () => {
    TAKE.forEach(i => {
      const under = db(energy(beams[i]) / energy(guns[i]));
      expect(under).toBeGreaterThan(-18);
      expect(under).toBeLessThan(-7);
    });
  });

  it('falls, and stays out of the highs', () => {
    const hz = Array.from({ length: 100 }, (_, i) => fallAt(beam, i / 1000));
    expect(hz.every((f, i) => !i || f < hz[i - 1])).toBe(true);
    expect(Math.max(hz[0] * 2.02, beam.top)).toBeLessThan(4000);
    const [high, low] = [fallAt(beam, beam.fall * 0.2), fallAt(beam, beam.fall * 1.6)];
    const span = (k: number) => [beam.late + beam.fall * k, beam.late + beam.fall * (k + 0.4)];
    const lean = (k: number) => {
      const [from, to] = span(k);
      return db(at(beams[0], from, to, high) / at(beams[0], from, to, low));
    };
    expect(lean(0)).toBeGreaterThan(lean(1.4) + 6);
  });

  it('leaves the shot as loud as the gun alone, far from the limiter', () => {
    TAKE.forEach(i => {
      expect(Math.abs(db(energy(shots[i]) / energy(guns[i])))).toBeLessThan(1);
      const top = shots[i].reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      expect(20 * Math.log10(top) + LEVELS[2] + Math.max(...SHOT_DB[gun])).toBeLessThan(-9);
    });
  });
});

it('leaves a clear gap between the shots of a burst, 20 a second', () => {
  TAKE.forEach(i => {
    const [shot, laser] = [
      renderShot(RIFLE, 1500, i),
      renderBeam(RIFLE.beam!, RIFLE.secs, takeSeed(1500, i), i),
    ];
    expect(db(part(shot, 0, 0.005) / part(shot, 0.045, 0.05))).toBeGreaterThan(25);
    expect(db(part(laser, 0.005, 0.012) / part(laser, 0.045, 0.05))).toBeGreaterThan(20);
  });
});
