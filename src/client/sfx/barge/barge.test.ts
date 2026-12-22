// A landing barge heard (the user, 2026-12-22): a diesel's drone that loops at its level, low and
// throbbing, about the rover's loudness; the ramp's release, its chains, and the crash at SLAM,
// louder and lower than all before it, landing when the drawn ramp reaches the sand.
import { describe, expect, it } from 'vitest';
import { DROP } from '../../assault/barge/data';
import { back, span } from '../../shape/ease';
import { LOOPED, render } from '../render';
import { RATE } from '../synth';
import { SOUND } from '../sounds';
import { seam } from '../voices';
import { peak, rms } from '../../../../test/sfx';
import { SLAM } from './data';
import { BARGE_SOUNDS, bargeSamples } from './render';

/** The share of `s`'s energy under `hz` (a one-pole low-pass). */
const low = (s: Float32Array, hz: number) => {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE);
  let [y, lo, all] = [0, 0, 0];
  for (const x of s) {
    y += (x - y) * k;
    lo += y * y;
    all += x * x;
  }
  return lo / all;
};
const db = (x: number) => 20 * Math.log10(x);

describe('a landing barge heard', () => {
  const engine = bargeSamples(SOUND.BARGE_ENGINE);
  const ramp = bargeSamples(SOUND.BARGE_RAMP);

  it('has two banked sounds after the shells’, the engine a loop', () => {
    expect([SOUND.BARGE_ENGINE, SOUND.BARGE_RAMP]).toEqual([159, 160]);
    expect(BARGE_SOUNDS).toEqual([SOUND.BARGE_ENGINE, SOUND.BARGE_RAMP]);
    expect(LOOPED).toContain(SOUND.BARGE_ENGINE);
    expect(bargeSamples(SOUND.BARGE_RAMP)).toBe(ramp);
  });

  it('drones low for a 2 s loop that keeps its level through the join, near the rover’s level', () => {
    expect(engine.length / RATE).toBeCloseTo(2, 1);
    expect(peak(engine)).toBeLessThan(gain(-1));
    const rover = seam(render(SOUND.ENGINE));
    expect(Math.abs(db(rms(engine)) - db(rms(rover)))).toBeLessThan(4);
    // Lower than the rover's motor: most of it under 150 Hz.
    expect(low(engine, 150)).toBeGreaterThan(low(rover, 150) + 0.1);
    // The join: the 50 ms either side of it as loud as the loop's middle.
    const w = 0.05 * RATE;
    const ends = new Float32Array([...engine.subarray(-w), ...engine.subarray(0, w)]);
    const mid = engine.subarray(engine.length / 2 - w, engine.length / 2 + w);
    expect(Math.abs(db(rms(ends)) - db(rms(mid)))).toBeLessThan(2);
  });

  it('crashes at SLAM, the moment the drawn ramp first reaches the sand', () => {
    expect(SLAM).toBeGreaterThan(0.6);
    expect(back(span(SLAM, DROP[0], DROP[1]), 4)).toBeCloseTo(1, 2);
    expect(back(span(SLAM - 0.02, DROP[0], DROP[1]), 4)).toBeLessThan(1);
    const at = (t: number, d = 0.1) =>
      ramp.subarray(Math.round(t * RATE), Math.round((t + d) * RATE));
    // The crash over the release and the chains, and lower than them.
    expect(rms(at(SLAM))).toBeGreaterThan(2 * rms(at(0)));
    expect(rms(at(SLAM))).toBeGreaterThan(3 * rms(at(0.3, 0.4)));
    expect(low(at(SLAM, 0.3), 150)).toBeGreaterThan(low(at(0.3, 0.4), 150) + 0.3);
    // The release heard: a knock before the chains.
    expect(rms(at(0, 0.05))).toBeGreaterThan(gain(-30));
    expect(ramp.length / RATE).toBeLessThan(2);
  });
});

function gain(d: number) {
  return 10 ** (d / 20);
}
